#!/usr/bin/env python3
"""Build or verify Alma's release candidate ZIPs from one committed revision.

    python3 tools/release.py build REVISION NEW_DIRECTORY
    python3 tools/release.py verify REVISION DIRECTORY

REVISION is HEAD, a commit, an exact tag such as v1.0.0 or refs/tags/v1.0.0
(which becomes the version), or any other expression (unversioned).

Every payload byte is read from the git object database at the resolved
commit, never from the working tree. Output is reproducible for the same
commit and Python/zlib build, whatever the file timestamps or timezone.
"""

import argparse
import datetime
import hashlib
import io
import os
import re
import stat
import subprocess
import sys
import zipfile

CORE = ("alma.css", "styleguide.html", "LICENSE", "skill/alma/SKILL.md")
ALLO = (
    "allo/allo.css",
    "allo/AlloVariableFriendly.woff2",
    "allo/Allo-Oblique.woff2",
    "allo/Allo-BoldOblique.woff2",
    "allo/OFL.txt",
)
PINNED = ALLO[1:]  # the fonts and OFL.txt, recorded in UPSTREAMS.yaml
SAFE_NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,63}")
PIN_LINE = re.compile(r'^\s*- "(allo/[^:]+): [^,]+, (\d+) bytes, sha256 ([0-9a-f]{64})"\s*$')


class ReleaseError(Exception):
    pass


def git(repo, *args):
    result = subprocess.run(
        ["git", "-C", repo, *args], capture_output=True, check=False
    )
    if result.returncode != 0:
        detail = result.stderr.decode(errors="replace").strip()
        raise ReleaseError(f"git {' '.join(args)} failed: {detail}")
    return result.stdout


def ref_exists(repo, ref):
    return subprocess.run(
        ["git", "-C", repo, "show-ref", "--verify", "--quiet", ref], capture_output=True
    ).returncode == 0


def commit_of(repo, revision):
    try:
        return git(
            repo, "rev-parse", "--verify", "--quiet", "--end-of-options",
            revision + "^{commit}",
        ).decode().strip()
    except ReleaseError:
        raise ReleaseError(f"revision does not name a commit: {revision}") from None


def resolve(repo, revision):
    """Return (commit, tag or None). Only an exact tag spelling sets a version.

    v1.0.0 or refs/tags/v1.0.0 is versioned; an expression such as v1.0.0~1
    or HEAD is an unversioned candidate named after its commit.
    """
    if not revision or revision.startswith("-"):
        raise ReleaseError(f"invalid revision: {revision!r}")
    name = revision.removeprefix("refs/tags/")
    tag_ref = "refs/tags/" + name
    if not ref_exists(repo, tag_ref):
        return commit_of(repo, revision), None
    if not SAFE_NAME.fullmatch(name) or ".." in name:
        raise ReleaseError(f"tag is not usable in a file name: {name}")
    commit = commit_of(repo, tag_ref)
    if name == revision and (
        ref_exists(repo, "refs/heads/" + name)
        or ref_exists(repo, "refs/remotes/" + name)
        or commit_of(repo, name) != commit
    ):
        raise ReleaseError(f"{name} is ambiguous; pass refs/tags/{name}")
    return commit, name


def blob(repo, commit, path):
    entry = git(repo, "ls-tree", "-z", "--full-tree", commit, "--", path)
    if not entry:
        raise ReleaseError(f"missing from {commit[:12]}: {path}")
    meta, _, name = entry.rstrip(b"\0").partition(b"\t")
    mode, kind, oid = meta.decode().split()
    if name.decode() != path or kind != "blob" or mode not in ("100644", "100755"):
        raise ReleaseError(f"not a regular file at {commit[:12]}: {path} (mode {mode})")
    return git(repo, "cat-file", "blob", oid)


def allo_upstream(repo, commit):
    """Read the Allo record and its pins from UPSTREAMS.yaml at the commit."""
    text = blob(repo, commit, "UPSTREAMS.yaml").decode()
    block = re.search(r"^  allo:\n((?:    .*\n|\s*\n)*)", text, re.M)
    if not block:
        raise ReleaseError("UPSTREAMS.yaml has no allo record")
    body = block.group(1)
    fields = {}
    for key in ("repository", "commit", "tag", "license"):
        found = re.search(rf"^    {key}: (\S+)", body, re.M)
        if not found:
            raise ReleaseError(f"UPSTREAMS.yaml allo record lacks {key}")
        fields[key] = found.group(1)
    pins = {}
    for line in body.splitlines():
        found = PIN_LINE.match(line)
        if found:
            pins[found.group(1)] = (int(found.group(2)), found.group(3))
    missing = [path for path in PINNED if path not in pins]
    if missing:
        raise ReleaseError(f"UPSTREAMS.yaml does not pin: {', '.join(missing)}")
    return fields, pins


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def version_text(package, commit, tag, extra=()):
    lines = [
        "project: Alma",
        f"package: {package}",
        f"version: {tag or 'none'}",
        f"commit: {commit}",
        *extra,
    ]
    return ("\n".join(lines) + "\n").encode()


def manifest(files):
    return "".join(f"{sha256(data)}  {name}\n" for name, data in sorted(files.items())).encode()


def zip_bytes(root, files, timestamp):
    """Deterministic ZIP: fixed order, UTC commit time, normalised modes."""
    names = sorted(files)
    dirs = sorted({root + "/"} | {
        f"{root}/{'/'.join(name.split('/')[:depth])}/"
        for name in names for depth in range(1, name.count("/") + 1)
    })
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for path in dirs + [f"{root}/{name}" for name in names]:
            info = zipfile.ZipInfo(path, date_time=timestamp)
            info.create_system = 3
            if path.endswith("/"):
                info.external_attr = (0o40755 << 16) | 0x10
                archive.writestr(info, b"")
            else:
                info.external_attr = 0o100644 << 16
                info.compress_type = zipfile.ZIP_DEFLATED
                archive.writestr(info, files[path[len(root) + 1:]], compresslevel=9)
    return buffer.getvalue()


def build(repo, revision):
    """Return {file name: archive bytes} for the two release ZIPs."""
    commit, tag = resolve(repo, revision)
    fields, pins = allo_upstream(repo, commit)
    payload = {path: blob(repo, commit, path) for path in CORE + ALLO}
    for path in PINNED:
        size, digest = pins[path]
        data = payload[path]
        if len(data) != size or sha256(data) != digest:
            raise ReleaseError(
                f"{path} at {commit[:12]} does not match its pin in UPSTREAMS.yaml"
            )

    seconds = int(git(repo, "show", "-s", "--format=%ct", commit).decode())
    moment = datetime.datetime.fromtimestamp(seconds, datetime.timezone.utc)
    timestamp = max(moment.timetuple()[:6], (1980, 1, 1, 0, 0, 0))

    core = {path: payload[path] for path in CORE}
    core["VERSION"] = version_text("alma", commit, tag)
    allo = {path: payload[path] for path in ALLO}
    allo["VERSION"] = version_text("alma-allo", commit, tag, (
        f"allo-version: {fields['tag']}",
        f"allo-commit: {fields['commit']}",
        f"allo-repository: {fields['repository']}",
        f"allo-license: {fields['license']}",
    ))

    label = tag or commit[:12]
    core["SHA256SUMS"] = manifest(core)
    allo["SHA256SUMS"] = manifest(allo)
    return commit, tag, {
        f"alma-{label}.zip": zip_bytes("alma", core, timestamp),
        f"alma-allo-{label}.zip": zip_bytes("alma-allo", allo, timestamp),
    }


def command_build(repo, revision, destination):
    if os.path.lexists(destination):
        raise ReleaseError(f"destination already exists: {destination}")
    commit, tag, archives = build(repo, revision)
    os.mkdir(destination)
    for name, data in archives.items():
        with open(os.path.join(destination, name), "xb") as handle:
            handle.write(data)
    report(revision, commit, tag, archives, destination)


def command_verify(repo, revision, directory):
    commit, tag, archives = build(repo, revision)
    present = sorted(os.listdir(directory))
    if present != sorted(archives):
        raise ReleaseError(
            f"expected exactly {', '.join(sorted(archives))} in {directory}, found {', '.join(present) or 'nothing'}"
        )
    for name, data in archives.items():
        path = os.path.join(directory, name)
        if not stat.S_ISREG(os.lstat(path).st_mode):
            raise ReleaseError(f"not a regular file: {path}")
        flags = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_BINARY", 0)
        with os.fdopen(os.open(path, flags), "rb") as handle:
            info = os.fstat(handle.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_size != len(data):
                raise ReleaseError(f"{name} differs in size from a fresh build of {revision}")
            if handle.read(len(data) + 1) != data:
                raise ReleaseError(f"{name} differs from a fresh build of {revision}")
    report(revision, commit, tag, archives, directory)
    print(f"verified: both archives match a fresh build of {revision}")


def report(revision, commit, tag, archives, directory):
    print(f"revision: {revision}")
    print(f"commit: {commit}")
    print(f"version: {tag or 'none'}")
    for name, data in sorted(archives.items()):
        print(f"{sha256(data)}  {os.path.join(directory, name)}")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("action", choices=("build", "verify"))
    parser.add_argument("revision", help="commit-ish such as HEAD or a release tag")
    parser.add_argument("directory", help="new directory for build, existing one for verify")
    parser.add_argument("--repo", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    args = parser.parse_args(argv)
    try:
        if args.action == "build":
            command_build(args.repo, args.revision, args.directory)
        else:
            command_verify(args.repo, args.revision, args.directory)
    except (ReleaseError, OSError) as error:
        print(f"release: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

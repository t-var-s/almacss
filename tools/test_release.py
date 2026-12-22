"""Checks for tools/release.py. Run: python3 -B -m unittest discover -s tools"""

import hashlib
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile

TOOL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "release.py")
REPO = os.path.dirname(os.path.dirname(TOOL))
SOURCES = (
    "alma.css", "styleguide.html", "LICENSE", "skill/alma/SKILL.md",
    "allo/allo.css", "allo/AlloVariableFriendly.woff2", "allo/Allo-Oblique.woff2",
    "allo/Allo-BoldOblique.woff2", "allo/OFL.txt",
)
CORE_ENTRIES = {
    "alma/", "alma/skill/", "alma/skill/alma/", "alma/alma.css", "alma/styleguide.html",
    "alma/LICENSE", "alma/skill/alma/SKILL.md", "alma/VERSION", "alma/SHA256SUMS",
}
ALLO_ENTRIES = {
    "alma-allo/", "alma-allo/allo/", "alma-allo/VERSION", "alma-allo/SHA256SUMS",
    *("alma-allo/" + path for path in SOURCES[4:]),
}
GIT_ENV = {
    **os.environ,
    "GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1",
    "GIT_AUTHOR_NAME": "Test", "GIT_AUTHOR_EMAIL": "test@example.invalid",
    "GIT_COMMITTER_NAME": "Test", "GIT_COMMITTER_EMAIL": "test@example.invalid",
    "GIT_AUTHOR_DATE": "2026-12-01T12:00:00Z", "GIT_COMMITTER_DATE": "2026-12-01T12:00:00Z",
}
MARKER = ".agent-task-temp"
TASK = None


def setUpModule():
    global TASK
    TASK = tempfile.mkdtemp(prefix="agent-release-test.")
    open(os.path.join(TASK, MARKER), "w").close()


def tearDownModule():
    path = os.path.realpath(TASK)
    if (os.path.dirname(path) != os.path.realpath(tempfile.gettempdir())
            or not os.path.basename(path).startswith("agent-release-test.")
            or not os.path.isfile(os.path.join(path, MARKER))):
        print(f"left in place, failed validation: {path}", file=sys.stderr)
    elif os.path.exists("/usr/bin/trash"):
        subprocess.run(["/usr/bin/trash", "--stopOnError", path], check=True)
    else:
        shutil.rmtree(path)


def git(repo, *args, data=None):
    return subprocess.run(
        ["git", "-C", repo, *args], check=True, capture_output=True, env=GIT_ENV, input=data
    ).stdout


def run(*args, env=None):
    return subprocess.run(
        [sys.executable, "-I", "-B", TOOL, *args], capture_output=True, text=True,
        env={**os.environ, **(env or {})},
    )


def read_zip(path):
    with zipfile.ZipFile(path) as archive:
        return archive.infolist(), {i.filename: archive.read(i) for i in archive.infolist()}


def symlink_or_skip(test, target, path):
    try:
        os.symlink(target, path)
    except (OSError, NotImplementedError):
        test.skipTest("symbolic links unavailable")


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(dir=TASK)

    def fixture(self, edit=None, links=()):
        """A repository committing the sources and UPSTREAMS.yaml, after edit(files).

        links adds (path, target) symbolic link entries straight to the index.
        """
        files = {path: git(REPO, "show", "HEAD:" + path) for path in SOURCES + ("UPSTREAMS.yaml",)}
        if edit:
            edit(files)
        repo = tempfile.mkdtemp(dir=self.tmp)
        git(repo, "init", "-q")
        for path, data in files.items():
            os.makedirs(os.path.dirname(os.path.join(repo, path)), exist_ok=True)
            with open(os.path.join(repo, path), "wb") as handle:
                handle.write(data)
        git(repo, "add", "-A")
        for path, target in links:
            oid = git(repo, "hash-object", "-w", "--stdin", data=target).decode().strip()
            git(repo, "update-index", "--add", "--cacheinfo", f"120000,{oid},{path}")
        git(repo, "commit", "-q", "-m", "fixture")
        return repo

    def build(self, revision, repo=REPO, name="out", env=None):
        out = os.path.join(self.tmp, name)
        return run("build", "--repo", repo, "--", revision, out, env=env), out

    def built(self, revision, repo=REPO, name="out", env=None):
        result, out = self.build(revision, repo, name, env)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result, out

    def assertRefused(self, repo, revision, message):
        result, out = self.build(revision, repo)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(message, result.stderr)
        self.assertFalse(os.path.lexists(out))

    def assertVerifyFails(self, out, message):
        result = run("verify", "HEAD", out, "--repo", REPO)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(message, result.stderr)

    def test_archives_hold_exactly_the_committed_bytes(self):
        commit = git(REPO, "rev-parse", "HEAD").decode().strip()
        _, out = self.built("HEAD")
        label = commit[:12]
        self.assertEqual(set(os.listdir(out)), {f"alma-{label}.zip", f"alma-allo-{label}.zip"})
        for name, root, expected in (
            (f"alma-{label}.zip", "alma", CORE_ENTRIES),
            (f"alma-allo-{label}.zip", "alma-allo", ALLO_ENTRIES),
        ):
            infos, files = read_zip(os.path.join(out, name))
            self.assertEqual(set(files), expected)
            self.assertEqual(len(infos), len(expected))
            for entry, data in files.items():
                path = entry[len(root) + 1:]
                if path in SOURCES:
                    self.assertEqual(data, git(REPO, "show", f"{commit}:{path}"), path)
            version = files[f"{root}/VERSION"].decode()
            for line in ("project: Alma", f"commit: {commit}", "version: none"):
                self.assertIn(line + "\n", version)
            delivered = sorted(e[len(root) + 1:] for e in files if not e.endswith("/"))
            self.assertEqual(
                files[f"{root}/SHA256SUMS"].decode().splitlines(),
                [f"{hashlib.sha256(files[root + '/' + p]).hexdigest()}  {p}"
                 for p in delivered if p != "SHA256SUMS"],
            )
        _, allo = read_zip(os.path.join(out, f"alma-allo-{label}.zip"))
        for line in ("allo-version: v1.2.5", "allo-commit: 966975b4ea954dcdbb8eabd15e4fbfa313433775",
                     "allo-repository: https://github.com/joshpuckett/allo", "allo-license: OFL-1.1"):
            self.assertIn(line + "\n", allo["alma-allo/VERSION"].decode())
        self.assertIn(b"Copyright 2026 Josh Puckett", allo["alma-allo/allo/OFL.txt"])
        self.assertEqual(run("verify", "HEAD", out, "--repo", REPO).returncode, 0)

    def test_output_is_reproducible_across_timezones_and_timestamps(self):
        repo = self.fixture()
        _, out1 = self.built("HEAD", repo, "one", env={"TZ": "UTC"})
        os.utime(os.path.join(repo, "alma.css"), (0, 0))
        _, out2 = self.built("HEAD", repo, "two", env={"TZ": "Pacific/Kiritimati"})
        for name in os.listdir(out1):
            with open(os.path.join(out1, name), "rb") as a, open(os.path.join(out2, name), "rb") as b:
                self.assertEqual(a.read(), b.read(), name)
            infos, _ = read_zip(os.path.join(out1, name))
            self.assertTrue(all(i.date_time == (2026, 12, 1, 12, 0, 0) for i in infos))

    def test_uncommitted_changes_are_ignored(self):
        repo = self.fixture()
        with open(os.path.join(repo, "alma.css"), "ab") as handle:
            handle.write(b"/* dirty */\n")
        _, out = self.built("HEAD", repo)
        (core,) = [n for n in os.listdir(out) if not n.startswith("alma-allo-")]
        _, files = read_zip(os.path.join(out, core))
        self.assertEqual(files["alma/alma.css"], git(repo, "show", "HEAD:alma.css"))

    def test_exact_tag_spellings_set_the_version(self):
        repo = self.fixture()
        git(repo, "tag", "-a", "-m", "test", "v9.9.9")
        for spelling in ("v9.9.9", "refs/tags/v9.9.9"):
            with self.subTest(spelling=spelling):
                _, out = self.built(spelling, repo, spelling.replace("/", "_"))
                self.assertEqual(sorted(os.listdir(out)), ["alma-allo-v9.9.9.zip", "alma-v9.9.9.zip"])
                _, files = read_zip(os.path.join(out, "alma-v9.9.9.zip"))
                self.assertIn("version: v9.9.9\n", files["alma/VERSION"].decode())

    def test_expressions_stay_unversioned(self):
        repo = self.fixture()
        git(repo, "tag", "v9.9.9")
        label = git(repo, "rev-parse", "HEAD").decode()[:12]
        for expression in ("HEAD", "v9.9.9~0", "v9.9.9^{commit}", "refs/tags/v9.9.9~0"):
            with self.subTest(expression=expression):
                result, out = self.built(expression, repo, f"e{len(os.listdir(self.tmp))}")
                self.assertIn("version: none", result.stdout)
                self.assertIn(f"alma-{label}.zip", os.listdir(out))

    def test_ambiguous_or_unsafe_tags_are_refused(self):
        repo = self.fixture()
        git(repo, "tag", "same")
        git(repo, "branch", "same")
        git(repo, "tag", "rel+1")
        self.assertRefused(repo, "same", "ambiguous")
        self.assertRefused(repo, "rel+1", "not usable in a file name")
        self.assertRefused(repo, "refs/tags/missing", "does not name a commit")
        self.built("refs/tags/same", repo)

    def test_invalid_revision(self):
        self.assertRefused(REPO, "no-such-revision", "does not name a commit")
        self.assertRefused(REPO, "--output=x", "invalid revision")
        self.assertRefused(REPO, "HEAD:alma.css", "does not name a commit")

    def test_missing_payload(self):
        repo = self.fixture(lambda files: files.pop("styleguide.html"))
        self.assertRefused(repo, "HEAD", "missing from")

    def test_symbolic_link_payload(self):
        repo = self.fixture(lambda files: files.pop("skill/alma/SKILL.md"),
                            links=[("skill/alma/SKILL.md", b"../../alma.css")])
        self.assertRefused(repo, "HEAD", "not a regular file")

    def test_directory_payload(self):
        repo = self.fixture(lambda files: files.update({"LICENSE/MIT": files.pop("LICENSE")}))
        self.assertRefused(repo, "HEAD", "not a regular file")

    def test_pinned_bytes_must_match(self):
        for path in ("allo/OFL.txt", "allo/Allo-Oblique.woff2"):
            with self.subTest(path=path):
                self.setUp()
                repo = self.fixture(lambda files: files.update({path: files[path] + b"\n"}))
                self.assertRefused(repo, "HEAD", "does not match its pin")

    def test_existing_destination_is_left_alone(self):
        for kind in ("dir", "file", "link"):
            with self.subTest(kind=kind):
                self.setUp()
                out = os.path.join(self.tmp, "out")
                if kind == "dir":
                    os.mkdir(out)
                elif kind == "file":
                    with open(out, "w") as handle:
                        handle.write("keep")
                else:
                    symlink_or_skip(self, self.tmp, out)
                before = sorted(os.listdir(self.tmp))
                result = run("build", "HEAD", out, "--repo", REPO)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("already exists", result.stderr)
                self.assertEqual(sorted(os.listdir(self.tmp)), before)
                if kind == "file":
                    with open(out) as handle:
                        self.assertEqual(handle.read(), "keep")

    def test_verify_rejects_altered_or_extra_files(self):
        _, out = self.built("HEAD")
        name = sorted(os.listdir(out))[0]
        path = os.path.join(out, name)
        with open(path, "rb") as handle:
            original = handle.read()
        with open(path, "wb") as handle:
            handle.write(original[:-1] + bytes([original[-1] ^ 1]))
        self.assertVerifyFails(out, f"{name} differs from")
        with open(path, "wb") as handle:
            handle.write(original + b"\0")
        self.assertVerifyFails(out, "differs in size")
        with open(path, "wb") as handle:
            handle.write(original)
        open(os.path.join(out, "extra"), "w").close()
        self.assertVerifyFails(out, "expected exactly")

    def test_verify_requires_regular_files(self):
        _, real = self.built("HEAD")
        names = sorted(os.listdir(real))
        links = os.path.join(self.tmp, "links")
        os.mkdir(links)
        for name in names:
            symlink_or_skip(self, os.path.join(real, name), os.path.join(links, name))
        self.assertVerifyFails(links, "not a regular file")
        dirs = os.path.join(self.tmp, "dirs")
        os.mkdir(dirs)
        for name in names:
            os.mkdir(os.path.join(dirs, name))
        self.assertVerifyFails(dirs, "not a regular file")
        self.assertEqual(run("verify", "HEAD", real, "--repo", REPO).returncode, 0)


if __name__ == "__main__":
    unittest.main()

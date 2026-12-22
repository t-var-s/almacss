#!/bin/sh
# Subset and instance trials for the optional Allo package. See allo-package.md.
# Usage: sh research/typography/allo-subsets.sh WEBFONTS OUTPUT
# WEBFONTS holds the Allo v1.2.5 WOFF2 files named below. OUTPUT must be an existing, empty directory outside
# the repository. Uses the fonttools command-line tools (pyftsubset, fonttools varLib.instancer, ttx).
# Every output keeps the full name table, including the copyright (ID 0) and licence (ID 13) records.
set -eu
webfonts=$1
output=$2
repo=$(cd "$(dirname "$0")/../.." && pwd -P)
output=$(cd "$output" && pwd -P)
case "$output/" in "$repo"/*) echo "OUTPUT must be outside the repository" >&2; exit 1 ;; esac
[ -z "$(ls -A "$output")" ] || { echo "OUTPUT must be empty" >&2; exit 1; }

# Keep the licence with the outputs even if a later command fails.
cp "$repo/dist/Allo-OFL.txt" "$output/OFL.txt"

# The latin, latin-ext and cyrillic ranges Google Fonts serves for Latin and Cyrillic families.
latin='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
latinext='U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
cyrillic='U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116,U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F'
set -f
keep="--layout-features=* --name-IDs=* --name-languages=* --name-legacy --flavor=woff2"

subset() { # input name unicodes
  pyftsubset "$webfonts/$1.woff2" --unicodes="$3" $keep --output-file="$output/$1.$2.woff2"
}
for font in AlloVariableFriendly Allo-Oblique Allo-MediumOblique Allo-BoldOblique Allo-BlackOblique; do
  subset "$font" latin "$latin"
  subset "$font" latin-ext "$latin,$latinext"
  subset "$font" cyrillic "$cyrillic"
done

instance() { # name axis-limits...
  name=$1; shift
  # Keep the source timestamp so recompression gives repeatable byte counts.
  fonttools varLib.instancer "$webfonts/AlloVariableFriendly.woff2" "$@" --no-recalc-timestamp -q -o "$output/AlloVariableFriendly.$name.woff2"
}
instance wght400-700 wght=400:700
instance opsz14 opsz=14
instance wght400-700-opsz14 wght=400:700 opsz=14

set +f
for file in "$output"/*.woff2; do
  names=$(ttx -q -t name -o - "$file")
  case "$names" in *'nameID="0"'*'nameID="13"'*) ;; *) echo "Missing copyright or licence record in $file" >&2; exit 1 ;; esac
  printf '%s\t%s\n' "$(wc -c < "$file" | tr -d ' ')" "$(basename "$file")"
done

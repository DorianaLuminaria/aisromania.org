#!/bin/sh
# Copies only the finished pages of website-pixel into this folder, ready to push to the public GitHub repo.
# Source files (build.py, content.py) stay out: they hold the email address in plain text.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; site="$here/../website-pixel"
(cd "$site" && python3 build.py)
find "$here" -mindepth 1 -maxdepth 1 ! -name .git ! -name prepare.sh ! -name README.md -exec rm -rf {} +
rsync -a --exclude '*.py' --exclude '__pycache__' --exclude '.DS_Store' "$site/" "$here/"
touch "$here/.nojekyll"
if grep -rIl "$(printf 'contact@aisromania')" "$here" --exclude=prepare.sh --exclude=README.md --exclude-dir=.git >/dev/null; then echo "STOP: the email address is in a page"; exit 1; fi
echo "Ready: $(find "$here" -type f ! -path '*/.git/*' | wc -l | tr -d ' ') files. Nothing has been pushed."

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
die(){ printf 'Error: %s\n' "$*" >&2; exit 1; }
[ "$#" -eq 1 ] || die 'Usage: ./deploy.sh /path/to/constil8t0R_v6_191.html'
source_file=$(python3 -c 'import os,sys; print(os.path.abspath(sys.argv[1]))' "$1")
[ -f "$source_file" ] || die 'Versioned HTML file not found.'
name=$(basename "$source_file")
[[ "$name" =~ ^constil8t0[Rr]_v([0-9]+)_([0-9]+)\.html$ ]] || die 'Use a name like constil8t0R_v6_191.html.'
version="${BASH_REMATCH[1]}.${BASH_REMATCH[2]}"
command -v node >/dev/null || die 'Node.js is required.'
[ -z "$(git status --porcelain --untracked-files=all)" ] || die 'Working tree must be clean, including untracked files.'
[ "$(git branch --show-current)" = main ] || die 'Checkout main first.'
remote=$(git remote get-url origin)
case "$remote" in https://github.com/sudgra/constil8t0r.git|https://github.com/sudgra/constil8t0r|git@github.com:sudgra/constil8t0r.git|git@github.com:sudgra/constil8t0r) ;; *) die 'origin is not sudgra/constil8t0r on GitHub.';; esac
# Stage once, so the file that passes the checks is the file copied for release.
staging=$(mktemp -d)
trap 'rm -f "$staging/index.html"; rmdir "$staging"' EXIT
cp "$source_file" "$staging/index.html"
node tests/check.cjs "$staging/index.html"
git fetch origin main
[ "$(git rev-parse HEAD)" = "$(git rev-parse refs/remotes/origin/main)" ] || die 'Local main differs from origin/main; reconcile it first.'
backup="versions/$name"
[ ! -e "$backup" ] || die 'This version backup already exists; choose a new version.'
mkdir -p versions
cp "$staging/index.html" "$backup"
cp "$backup" index.html
git add -- index.html "$backup"
if git diff --cached --quiet; then die 'Nothing to commit.'; fi
git commit -m "Deploy constil8t0R v$version"
commit=$(git rev-parse HEAD)
git push origin main
remote_commit=$(git ls-remote origin refs/heads/main | awk '{print $1}')
[ "$commit" = "$remote_commit" ] || die "Push completed but remote head is $remote_commit, not $commit."
printf 'Verified GitHub main commit: %s\n' "$commit"
if command -v gh >/dev/null && gh auth status >/dev/null 2>&1; then
  printf 'GitHub Pages status (latest reported build):\n'
  gh api repos/sudgra/constil8t0r/pages/builds/latest --jq '"status=\(.status) commit=\(.commit) error=\(.error.message // "none")"' || printf 'Pages build status unavailable.\n'
else
  printf 'Pages build status unavailable: install and authenticate gh to query it. Push verification does not confirm publication.\n'
fi
printf 'Site: https://sudgra.github.io/constil8t0r/\n'

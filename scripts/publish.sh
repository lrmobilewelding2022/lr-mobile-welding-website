#!/usr/bin/env bash
# Publish helper for the LR Mobile Welding website.
#
# What it does:
#   1. Refuses to publish if a US-style street address appears in tracked
#      HTML / JSON / JSON-LD content. The business address is intentionally
#      kept off the public site.
#   2. Shows the changed files vs. origin/main.
#   3. Stages everything, commits with the message you pass (or a default
#      timestamp message), and pushes to origin main.
#
# Usage:
#   scripts/publish.sh                       # default timestamp message
#   scripts/publish.sh "Update hero copy"    # custom commit message
#   scripts/publish.sh --check               # run the address guard only
#
# Netlify must already be connected to this GitHub repo. Once that is set
# up, every push to main triggers an automatic deploy.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# Files we scan for an accidental street address. Limit to public site
# content so README/handoff notes can mention "address" freely.
SCAN_GLOBS=(
  "*.html"
  "*.json"
  "*.webmanifest"
  "sitemap.xml"
)

# Match patterns like "1234 Some Street", "12 Oak Rd", "500 Farm-To-Market 2673".
# Word-boundary on a common street suffix keeps the false-positive rate low.
ADDRESS_REGEX='\b[0-9]{1,6}[[:space:]]+([A-Z][A-Za-z0-9.''-]*[[:space:]]+){1,5}(Street|St\.?|Avenue|Ave\.?|Road|Rd\.?|Drive|Dr\.?|Lane|Ln\.?|Boulevard|Blvd\.?|Highway|Hwy\.?|Parkway|Pkwy\.?|Court|Ct\.?|Circle|Cir\.?|Place|Pl\.?|Trail|Trl\.?|Way|Loop|FM|Farm-to-Market|County[[:space:]]+Road|CR)\b'

check_address() {
  local hits
  hits="$(git ls-files -- "${SCAN_GLOBS[@]}" 2>/dev/null \
    | xargs -r grep -nEH "$ADDRESS_REGEX" 2>/dev/null || true)"
  if [[ -n "$hits" ]]; then
    echo "ERROR: possible street address found in tracked site content:" >&2
    echo "$hits" >&2
    echo >&2
    echo "The business address must stay off the public site." >&2
    echo "Remove the address (or adjust scripts/publish.sh if this is a false positive) and re-run." >&2
    return 1
  fi
  echo "Address guard: clean."
}

if [[ "${1:-}" == "--check" ]]; then
  check_address
  exit 0
fi

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'
  exit 0
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "ERROR: not inside a git repository." >&2
  exit 1
fi

current_branch="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$current_branch" != "main" ]]; then
  echo "ERROR: publish must run from main (current: $current_branch)." >&2
  exit 1
fi

check_address

git fetch origin main --quiet || true

echo
echo "Changed files (working tree vs. origin/main):"
if ! git diff --name-status origin/main 2>/dev/null; then
  git status --short
fi
git status --short

if git diff --quiet && git diff --cached --quiet && [[ -z "$(git status --porcelain)" ]]; then
  echo
  echo "Nothing to commit. Working tree matches HEAD."
  echo "If you still want to push existing local commits, running git push origin main."
  git push origin main
  exit 0
fi

commit_msg="${1:-Site update $(date -u +%Y-%m-%dT%H:%M:%SZ)}"

git add -A
git commit -m "$commit_msg"
git push origin main

echo
echo "Pushed to origin/main. Netlify will pick up the change and deploy."

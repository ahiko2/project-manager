#!/bin/sh
# Sets up the hub on a Mac or Linux PC. Safe to run again: it only adds what is missing.
# --check reports without changing anything.
check=
if [ "$1" = --check ]; then check=1; fi
hub=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd) || exit 1
os=$(uname -s)
# Homebrew is not always on the path of a double-clicked script.
for d in /opt/homebrew/bin /usr/local/bin; do
  case ":$PATH:" in *":$d:"*) ;; *) if [ -d "$d" ]; then PATH="$PATH:$d"; fi ;; esac
done
export PATH

problems=
if [ -t 1 ]; then green=$(printf '\033[32m'); amber=$(printf '\033[33m'); plain=$(printf '\033[0m'); else green=; amber=; plain=; fi
ok() { printf '  %sOK    %s%s\n' "$green" "$1" "$plain"; }
todo() {
  printf '  %sTODO  %s%s\n' "$amber" "$1" "$plain"
  problems="$problems  - $1
"
}
# Runs the tool instead of looking for it: a new Mac has a git that only asks to be installed.
works() { "$1" --version >/dev/null 2>&1; }
has() { command -v "$1" >/dev/null 2>&1; }
yes_to() { printf '  %s (y/n) ' "$1"; read -r a && { [ "$a" = y ] || [ "$a" = Y ]; }; }
admin() { if [ "$(id -u)" = 0 ]; then "$@"; else sudo "$@"; fi; }

printf '\nProject manager setup\n%s\n\n' "$hub"

echo '1. Tools'
if ! works git && [ -z "$check" ]; then
  if has brew; then yes_to 'Git is missing. Install it with Homebrew?' && brew install git
  elif has apt-get; then yes_to 'Git is missing. Install it with apt?' && admin apt-get install -y git
  elif has dnf; then yes_to 'Git is missing. Install it with dnf?' && admin dnf install -y git
  elif has pacman; then yes_to 'Git is missing. Install it with pacman?' && admin pacman -S --needed git
  fi
fi
if works git; then ok Git
elif [ "$os" = Darwin ]; then todo 'Install Git with: xcode-select --install  Then run setup again'
else todo 'Install Git, then run setup again'; fi

# apt is left out: its Node.js is often too old.
if ! works node && [ -z "$check" ]; then
  if has brew; then yes_to 'Node.js is missing. Install it with Homebrew?' && brew install node
  elif has dnf; then yes_to 'Node.js is missing. Install it with dnf?' && admin dnf install -y nodejs npm
  elif has pacman; then yes_to 'Node.js is missing. Install it with pacman?' && admin pacman -S --needed nodejs npm
  fi
fi
if ! works node; then todo 'Install Node.js 22 or newer from https://nodejs.org/en/download, then run setup again'
elif [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then todo 'Update Node.js to version 22 or newer: https://nodejs.org/en/download'
elif ! works npm; then todo 'Install npm, then run setup again'
else ok Node.js; fi
if ! works git || ! works node || ! works npm; then printf '\nInstall the tools above first.\n'; exit 1; fi

echo '2. Git name for commits'
name=$(git -C "$hub" config user.name)
mail=$(git -C "$hub" config user.email)
if { [ -z "$name" ] || [ -z "$mail" ]; } && [ -z "$check" ] && [ -e "$hub/.git" ]; then
  printf '  Name to show on commits: '; read -r name
  printf '  Email to show on commits (your GitHub no-reply address keeps it private): '; read -r mail
  if [ -n "$name" ] && [ -n "$mail" ]; then git -C "$hub" config user.name "$name"; git -C "$hub" config user.email "$mail"; fi
fi
if [ -n "$name" ] && [ -n "$mail" ]; then ok "$name"; else todo 'Set a git name and email'; fi

echo '3. Apps'
# One line per app: id, online copy, folder. Node reads the list, since a shell cannot read JSON.
list=$(cd "$hub" && node --input-type=module -e '
import { load, fromStored } from "./scripts/lib.mjs";
for (const p of load().projects) console.log([p.id, p.remote ?? "", fromStored(p.path)].join("\x1f"));') || { echo '  Could not read local.json.'; exit 1; }
sep=$(printf '\037')
web=
if [ -z "$list" ]; then ok 'none on this PC yet'
else
  # The list comes in on 3, so git and npm can still ask the user something.
  while IFS=$sep read -r id remote dir <&3; do
    if [ ! -d "$dir" ]; then
      if [ -z "$remote" ]; then todo "$id: not on this PC and has no online copy. Push it from the old PC first"; continue; fi
      if [ -n "$check" ]; then todo "$id: will be downloaded from $remote"; continue; fi
      if ! git clone -- "$remote" "$dir" 3<&-; then todo "$id: download failed. Check your GitHub sign-in"; continue; fi
      if [ -n "$name" ] && [ -n "$mail" ]; then git -C "$dir" config user.name "$name"; git -C "$dir" config user.email "$mail"; fi
    fi
    if [ -f "$dir/package-lock.json" ]; then
      if [ ! -f "$dir/node_modules/.package-lock.json" ]; then
        if [ -n "$check" ]; then todo "$id: packages need installing"; continue; fi
        if ! (cd "$dir" && npm ci --no-fund --no-audit 3<&-); then todo "$id: package install failed"; continue; fi
      fi
      if [ -d "$dir/node_modules/@playwright/test" ]; then web=$dir; fi
    fi
    ok "$id"
  done 3<<LIST
$list
LIST
fi

echo '4. Test browser'
if [ -z "$web" ]; then ok 'not needed yet'
elif [ -n "$check" ]; then ok 'skipped in check mode'
else
  deps=
  if [ "$os" = Linux ] && has apt-get && yes_to 'Also install the system packages the test browser needs? This uses sudo.'; then deps=--with-deps; fi
  if (cd "$web" && npx playwright install $deps chromium); then ok 'Chromium for Playwright'; else todo 'The test browser did not install'; fi
fi

echo '5. Board'
board=$(cd "$hub" && node --input-type=module -e 'import { load } from "./scripts/lib.mjs"; console.log(load().board?.url ?? "");')
ok "${board:-Claude finds your board, or makes you one, the first time you type /work}"

if [ -n "$problems" ]; then
  printf '\n%sAlmost there. Still to do:%s\n%s' "$amber" "$plain" "$problems"
  exit 1
fi
printf '\n%sReady.%s\n' "$green" "$plain"
echo 'Open this folder in Claude Code, signed in to your Claude account, and type /work'

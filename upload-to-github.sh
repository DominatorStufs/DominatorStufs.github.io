#!/usr/bin/env bash
# Upload this extracted portfolio to an existing GitHub repository.
# The token is requested privately at runtime; never write it into this file.
set -euo pipefail

if [[ ! -t 0 ]]; then
  echo 'Please run this script in an interactive terminal.' >&2
  exit 1
fi
command -v git >/dev/null || { echo 'Git is required. Install Git first.' >&2; exit 1; }
command -v tar >/dev/null || { echo 'tar is required.' >&2; exit 1; }
SOURCE_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$SOURCE_DIR"
[[ -f index.html && -f package.json ]] || { echo 'Run this script from the extracted portfolio folder.' >&2; exit 1; }

echo 'GitHub portfolio uploader (existing repository only)'
read -r -p 'GitHub username [DominatorStufs]: ' GITHUB_USER
GITHUB_USER="${GITHUB_USER:-DominatorStufs}"
read -r -p 'Repository name [DominatorStufs.github.io]: ' REPO_NAME
REPO_NAME="${REPO_NAME:-DominatorStufs.github.io}"
if [[ ! "$GITHUB_USER" =~ ^[A-Za-z0-9-]+$ || ! "$REPO_NAME" =~ ^[A-Za-z0-9._-]+$ || "$REPO_NAME" == '.' || "$REPO_NAME" == '..' ]]; then
  echo 'Invalid username or repository name.' >&2; exit 1
fi
printf 'GitHub personal access token (input hidden; never saved): '
IFS= read -r -s GITHUB_TOKEN
printf '\n'
[[ -n "$GITHUB_TOKEN" ]] || { echo 'Token cannot be empty.' >&2; exit 1; }
export GITHUB_USER GITHUB_TOKEN

echo "This will copy the portfolio into https://github.com/$GITHUB_USER/$REPO_NAME and push to its default branch."
echo 'Files with matching names will be replaced; unrelated remote files will be kept.'
read -r -p 'Continue? [y/N] ' confirm
[[ "$confirm" == 'y' || "$confirm" == 'Y' ]] || { echo 'Cancelled.'; exit 0; }

TEMP_DIR="$(mktemp -d)"
cleanup() { rm -rf -- "$TEMP_DIR"; unset GITHUB_TOKEN; }
trap cleanup EXIT
cat > "$TEMP_DIR/askpass" <<'ASKPASS'
#!/usr/bin/env bash
case "$1" in
  *Username*) printf '%s\n' "$GITHUB_USER" ;;
  *) printf '%s\n' "$GITHUB_TOKEN" ;;
esac
ASKPASS
chmod 700 "$TEMP_DIR/askpass"
export GIT_ASKPASS="$TEMP_DIR/askpass" GIT_TERMINAL_PROMPT=0
REMOTE_URL="https://github.com/$GITHUB_USER/$REPO_NAME.git"
git clone -- "$REMOTE_URL" "$TEMP_DIR/repo"
# Copy the source tree, excluding local state, generated builds, and any zip files.
tar -C "$SOURCE_DIR" --exclude='./.git' --exclude='./node_modules' --exclude='./target' --exclude='./public' --exclude='./deliverables' --exclude='*.zip' -cf - . | tar -C "$TEMP_DIR/repo" -xf -
cd "$TEMP_DIR/repo"
git add -A
if git diff --cached --quiet; then
  echo 'No changes to upload.'; exit 0
fi
read -r -p 'Name for the Git commit [DominatorStufs]: ' GIT_NAME
GIT_NAME="${GIT_NAME:-DominatorStufs}"
read -r -p 'Email for the Git commit (GitHub noreply email is OK): ' GIT_EMAIL
[[ -n "$GIT_EMAIL" ]] || { echo 'A commit email is required.' >&2; exit 1; }
git -c user.name="$GIT_NAME" -c user.email="$GIT_EMAIL" commit -m 'Update portfolio website'
git push origin HEAD
printf '\nUpload complete. In GitHub repository Settings > Pages, select GitHub Actions as the source.\n'

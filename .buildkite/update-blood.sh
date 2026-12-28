#!/usr/bin/env bash
# Opens a pull request when there is a new Blood release. Dependabot cannot read package.blood.
# A daily Buildkite schedule runs this script through .buildkite/update-blood.yml.
# The GH_TOKEN Buildkite secret must be able to write contents and pull requests in this repository.
set -euo pipefail
cd "$(dirname "$0")/.."

# The pull request goes to main, so it must start from main.
if [ "${BUILDKITE_BRANCH:-}" != main ]; then
  echo "Run the Blood update on main, not ${BUILDKITE_BRANCH:-an unknown branch}."
  exit 1
fi

repo=$(printf '%s' "$BUILDKITE_REPO" | sed -E 's#^(git@github\.com:|https://github\.com/)##; s#\.git$##')
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

echo "--- Install the latest Blood"
curl -fsSL https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh -o "$tmp/install.sh"
sh "$tmp/install.sh"
export PATH="$HOME/.blood/bin:$PATH"

# `local` ignores the pin so `--version`, `pkg update` and `rewrite` use the newly installed release even across a minimum-pin bump.
export BLOOD_TOOLCHAIN=local
new=$(blood --version | awk '{print $2}')
old=$(sed -n 's/^ *toolchain: "\([0-9.]*\)".*/\1/p' package.blood)
branch="blood-$new"
if [ "$new" = "$old" ]; then
  echo "There is no new Blood release to propose."
  exit 0
fi
if lookup=$(gh api "repos/$repo/branches/$branch" --silent 2>&1); then
  echo "The $branch branch already exists, so there is nothing to propose."
  exit 0
elif ! grep -q "HTTP 404" <<< "$lookup"; then
  echo "$lookup"
  exit 1
fi

echo "--- Update Blood $old to $new"
sed -i "s/${old//./\\.}/$new/g" package.blood runner/package.blood site/package.blood site/main.blood README.md
blood pkg update
(cd site && blood pkg update)
rewrite_notes=""
for dir in runner site; do
  if output=$(cd "$dir" && blood rewrite --no-color --to "$new" --from "$old" --apply --allow-dirty 2>&1); then
    echo "=== blood rewrite ($dir/) ==="
    echo "$output"
    if [ -n "$output" ] && [ "$output" != "0 files changed." ]; then
      rewrite_notes="${rewrite_notes}"$'\n\n'"### \`$dir/\`"$'\n\n'"\`\`\`text"$'\n'"${output}"$'\n'"\`\`\`"
    fi
  else
    status=$?
    buildkite-agent annotate --style warning --context "rewrite-$dir" "\`blood rewrite\` in \`$dir/\` exited with status $status. Read the pull request's migration notes." || true
    echo "$output"
    rewrite_notes="${rewrite_notes}"$'\n\n'"### \`$dir/\` (exit $status)"$'\n\n'"\`\`\`text"$'\n'"${output}"$'\n'"\`\`\`"
  fi
done

echo "--- Open a pull request"
# The branch rules require signed commits. GitHub signs a commit only when its API makes it, so commit through the API instead of git push.
# Commit files that rewrite adds as well as the ones it changes.
head=$(git rev-parse HEAD)
{
  git ls-files -z --modified --others --exclude-standard | sort -zu | while IFS= read -r -d '' path; do
    if [ -e "$path" ]; then
      base64 -w0 -- "$path" > "$tmp/contents.b64"
      jq -n --arg path "$path" --rawfile contents "$tmp/contents.b64" '{addition: {path: $path, contents: $contents}}'
    fi
  done
  git ls-files -z --deleted | while IFS= read -r -d '' path; do
    jq -n --arg path "$path" '{deletion: {path: $path}}'
  done
} | jq -s '{additions: map(.addition | select(.)), deletions: map(.deletion | select(.))}' > "$tmp/changes.json"
jq -n --slurpfile changes "$tmp/changes.json" --arg repo "$repo" --arg branch "$branch" --arg head "$head" --arg message "Update Blood to $new" '{
  query: "mutation($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid } } }",
  variables: {input: {
    branch: {repositoryNameWithOwner: $repo, branchName: $branch},
    expectedHeadOid: $head,
    message: {headline: $message},
    fileChanges: $changes[0]
  }}
}' > "$tmp/commit.json"
# A leftover branch would make later runs skip this release, so remove it when the commit fails.
gh api "repos/$repo/git/refs" -f ref="refs/heads/$branch" -f sha="$head" > /dev/null
if ! gh api graphql --input "$tmp/commit.json" --jq '.data.createCommitOnBranch.commit.oid'; then
  gh api -X DELETE "repos/$repo/git/refs/heads/$branch"
  exit 1
fi
body="Blood $new is available. CI checks the exercises on it. Read the [release notes](https://github.com/anomalyco/blood/releases/tag/v$new), [UPGRADE.md](https://github.com/anomalyco/blood/releases/download/v$new/UPGRADE.md) and [api-diff.txt](https://github.com/anomalyco/blood/releases/download/v$new/api-diff.txt)."
if [ -n "$rewrite_notes" ]; then
  body="${body}"$'\n\n'"## Migration notes${rewrite_notes}"
fi
# Buildkite builds the new branch from GitHub's webhook, so there is no need to start CI here.
gh pr create --repo "$repo" --base main --head "$branch" --title "Update Blood to $new" --body "$body"

#!/usr/bin/env bash
# Builds the CI image if the registry does not have it, then uploads pipeline.yml.
# The Buildkite pipeline's first step runs this script on a hosted agent.
set -euo pipefail
cd "$(dirname "$0")/.."

# The tag changes only when an input of the image changes, so most builds reuse the image.
tag=$(cat .buildkite/Dockerfile package.blood | sha256sum | cut -c1-16)
export CI_IMAGE="$BUILDKITE_HOSTED_REGISTRY_URL/bloodlings-ci:$tag"

if docker buildx imagetools inspect "$CI_IMAGE" >/dev/null 2>&1; then
    echo "The registry has $CI_IMAGE"
else
    echo "--- Build $CI_IMAGE"
    docker buildx build --file .buildkite/Dockerfile --platform linux/amd64 --tag "$CI_IMAGE" --progress plain --push .
fi

buildkite-agent pipeline upload .buildkite/pipeline.yml

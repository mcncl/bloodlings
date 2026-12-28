#!/usr/bin/env bash
# Builds the CI and deploy images if the registry does not have them, then uploads a pipeline.
# The Buildkite pipeline's first step runs this script on a hosted agent.
set -euo pipefail
cd "$(dirname "$0")/.."

# Builds an image from a Dockerfile and pushes it, unless the registry already has it.
# The tag changes only when an input of the image changes, so most builds reuse the image.
ensure_image() {
    local image=$1
    if docker buildx imagetools inspect "$image" >/dev/null 2>&1; then
        echo "The registry has $image"
    else
        echo "--- Build $image"
        docker buildx build --file "$2" --platform linux/amd64 --tag "$image" --progress plain --push .
    fi
}

tag=$(cat .buildkite/Dockerfile package.blood | sha256sum | cut -c1-16)
export CI_IMAGE="$BUILDKITE_HOSTED_REGISTRY_URL/bloodlings-ci:$tag"
ensure_image "$CI_IMAGE" .buildkite/Dockerfile

# A copy in the cluster registry avoids Docker Hub's pull limits. Dependabot updates the Node.js version.
tag=$(sha256sum < .buildkite/Dockerfile.deploy | cut -c1-16)
export DEPLOY_IMAGE="$BUILDKITE_HOSTED_REGISTRY_URL/bloodlings-deploy:$tag"
ensure_image "$DEPLOY_IMAGE" .buildkite/Dockerfile.deploy

# The daily schedule sets UPDATE_BLOOD=1 to look for a new Blood release. Set it on a manual build to do the same.
# Every other build tests the code.
if [ "${UPDATE_BLOOD:-}" = 1 ]; then
    buildkite-agent pipeline upload .buildkite/update-blood.yml
else
    buildkite-agent pipeline upload .buildkite/pipeline.yml
fi

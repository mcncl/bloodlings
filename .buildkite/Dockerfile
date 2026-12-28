# The image that CI jobs run in on Buildkite hosted agents. .buildkite/upload.sh builds it.
FROM ubuntu:26.04@sha256:a8417def3fc37c2d8cf513fe69ef871d415a45a27847779fae461c5047710edd

# The agent needs bash, ca-certificates and git.
# The site's WebAssembly build needs Clang 19 or later. Ubuntu 24.04 defaults to Clang 18.
# update-blood.sh needs gh and jq.
RUN apt-get update \
    && apt-get install -y --no-install-recommends bash ca-certificates clang-19 curl gh git jq lld-19 \
    && rm -rf /var/lib/apt/lists/*

# The LLVM 19 folder also holds ld.lld and wasm-ld.
ENV PATH="/root/.blood/bin:/usr/lib/llvm-19/bin:${PATH}"

# Install the Blood version that package.blood pins.
COPY package.blood /tmp/package.blood
RUN version=$(sed -n 's/^ *toolchain: "\([0-9.]*\)".*/\1/p' /tmp/package.blood) \
    && curl -fsSL https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh -o /tmp/install.sh \
    && sh /tmp/install.sh --version "$version" \
    && rm /tmp/install.sh /tmp/package.blood

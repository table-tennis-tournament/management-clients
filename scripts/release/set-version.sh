#!/usr/bin/env bash
# Sets the project version in the three clients (package.json, package-lock.json) and the backend (pom.xml).
#
#   scripts/release/set-version.sh 8.1.0            # a release
#   scripts/release/set-version.sh 8.1.1-SNAPSHOT   # the next development version
#
# With --deploy, deploy/docker-compose.yml and deploy/README.md are also pointed at the release tag v<version>.
set -euo pipefail

usage() { echo "usage: $0 <version> [--deploy]" >&2; exit 2; }
[[ $# -ge 1 ]] || usage
version="${1#v}"
deploy=false
[[ "${2:-}" == "--deploy" ]] && deploy=true

semver='^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$'
[[ "$version" =~ $semver ]] || { echo "not a semantic version: $version" >&2; exit 2; }

root="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$root"

for client in admin-view result-view tablemanager-view; do
  (cd "$client" && npm version "$version" --no-git-tag-version --allow-same-version > /dev/null)
done

# the project's own <version>, the line after its artifactId (the parent's version comes before)
sed -i -E "/<artifactId>management-backend<\/artifactId>/{n;s|<version>[^<]*</version>|<version>${version}</version>|}" \
  management-backend/pom.xml
grep -q "<version>${version}</version>" management-backend/pom.xml || { echo "pom.xml version not set" >&2; exit 1; }

if $deploy; then
  tag="v${version}"
  # the release the deployment currently runs, read from the clients image
  current="$(sed -n -E 's|.*image: holzleube/ttt-clients:(v[^[:space:]]+).*|\1|p' deploy/docker-compose.yml | head -n1)"
  [[ -n "$current" ]] || { echo "no clients image tag in deploy/docker-compose.yml" >&2; exit 1; }
  if [[ "$current" != "$tag" ]]; then
    escaped="${current//./\\.}"
    sed -i "s|${escaped}|${tag}|g" deploy/docker-compose.yml deploy/README.md
  fi
  echo "deploy: ${current} -> ${tag}"
fi

echo "version: ${version}"

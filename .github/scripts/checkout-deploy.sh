#!/usr/bin/env bash
set -euo pipefail

target="$1"
commit="$2"

case "$target" in
  main) source_branch=main ;;
  develop|stage) source_branch=develop ;;
  *) echo "::error::Unsupported deployment target"; exit 1 ;;
esac

if [[ ! "$commit" =~ ^[0-9a-f]{40}$ ]] ||
  ! git merge-base --is-ancestor "$commit" "refs/remotes/origin/$source_branch"; then
  echo "::error::Deployment commit is outside the trusted $source_branch history"
  exit 1
fi

git switch --detach "$commit"

#!/usr/bin/env python3
"""Select and record Stage releases and enforce the Production version limit."""

import json
import os
import re
import subprocess
import sys

VERSION = re.compile(r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)")
REMOTE_RELEASE = "refs/remotes/origin/release/"
TASK = "stage-release"


def git(*args, check=True):
    return subprocess.run(("git", *args), text=True, capture_output=True, check=check)


def github(endpoint, data=None, paginate=False):
    command = ["gh", "api", f"repos/{os.environ['GITHUB_REPOSITORY']}/{endpoint}"]
    if paginate:
        command.extend(("--paginate", "--slurp"))
    if data is not None:
        command.extend(("--method", "POST", "--input", "-"))
    return json.loads(subprocess.run(
        command, input=json.dumps(data) if data is not None else None,
        text=True, capture_output=True, check=True
    ).stdout)


def history():
    records = {}
    pages = github(f"deployments?environment=stage&task={TASK}&per_page=100", paginate=True)
    for page in pages:
        for deployment in page:
            payload = deployment["payload"]
            if isinstance(payload, str):
                payload = json.loads(payload)
            version = parse_version(payload["version"])
            if version is None:
                raise ValueError("Invalid version in stage deployment history")
            if version in records and records[version]["sha"] != deployment["sha"]:
                raise ValueError("Conflicting commits in stage deployment history")
            records.setdefault(version, deployment)
    return records


def is_success(deployment):
    statuses = github(f"deployments/{deployment['id']}/statuses?per_page=1")
    return bool(statuses) and statuses[0]["state"] == "success"


def parse_version(value):
    match = VERSION.fullmatch(value)
    return tuple(map(int, match.groups())) if match else None


def is_on_develop(revision):
    result = git("merge-base", "--is-ancestor", revision, "refs/remotes/origin/develop", check=False)
    if result.returncode not in (0, 1):
        result.check_returncode()
    return result.returncode == 0


def select(branch, commit):
    refs = {}
    lines = git(
        "for-each-ref", "--format=%(refname) %(objectname)", REMOTE_RELEASE
    ).stdout.splitlines()
    for line in lines:
        ref, sha = line.split()
        refs[ref] = sha

    tracking_ref = REMOTE_RELEASE + branch.removeprefix("release/")
    if refs.get(tracking_ref) == commit and not is_on_develop(commit):
        raise ValueError(f"{branch} must point to a commit on origin/develop")

    recorded = history()
    candidates = {
        version: (name, sha)
        for ref, sha in refs.items()
        if ref.startswith(REMOTE_RELEASE)
        if (name := ref.removeprefix(REMOTE_RELEASE))
        if (version := parse_version(name)) is not None and is_on_develop(sha)
    }
    if not candidates:
        print("No eligible release branches found on origin")
        return {"decision": "skip"}

    latest = max(candidates)
    name, sha = candidates[latest]
    if recorded and max(recorded) > latest:
        print("Stage already deployed a newer version than any current release branch")
        return {"decision": "skip"}

    decision = "deploy"
    if latest in recorded:
        recorded_commit = recorded[latest]["sha"]
        if recorded_commit != sha:
            raise ValueError(f"Stage version {name} already belongs to {recorded_commit}")
        if is_success(recorded[latest]):
            print(f"Stage already verified release/{name} at {sha}")
            return {"decision": "skip"}
        decision = "record"

    print(f"Stage will {decision} release/{name} at {sha}")
    return {"decision": decision, "branch": f"release/{name}", "commit": sha}


def record(branch, commit, version):
    deployment = history().get(parse_version(version))
    if deployment is not None and deployment["sha"] != commit:
        raise ValueError(f"Stage version {version} already points to a different commit")
    if deployment is None:
        deployment = github("deployments", {
            "ref": commit,
            "environment": "stage",
            "task": TASK,
            "description": f"Verified stage release {version}",
            "payload": {"version": version, "branch": branch},
            "auto_merge": False,
            "required_contexts": [],
            "production_environment": False,
        })
    if not is_success(deployment):
        status = {"state": "success", "auto_inactive": False}
        if os.environ.get("GITHUB_RUN_ID"):
            status["log_url"] = (
                f"{os.environ['GITHUB_SERVER_URL']}/{os.environ['GITHUB_REPOSITORY']}"
                f"/actions/runs/{os.environ['GITHUB_RUN_ID']}"
            )
        github(f"deployments/{deployment['id']}/statuses", status)
    print(f"Verified stage version {version} at {commit}, deployment {deployment['id']}")


def verify_production(tag):
    version = parse_version(tag.removeprefix("prod-"))
    if not tag.startswith("prod-") or version is None:
        raise ValueError("Expected prod-X.Y.Z")

    recorded = history()
    for stage in sorted(recorded, reverse=True):
        if is_success(recorded[stage]):
            if version >= stage:
                stage_name = ".".join(map(str, stage))
                raise ValueError(f"{tag} must be lower than verified Stage version {stage_name}")
            return
    raise ValueError("Verify a Stage release before deploying to Production")


def main():
    if sys.argv[1:2] == ["verify-production"]:
        _, tag = sys.argv[1:]
        verify_production(tag)
        return

    operation, branch, commit = sys.argv[1:]
    version = branch.removeprefix("release/")
    requested = parse_version(version)
    if not branch.startswith("release/") or requested is None or not re.fullmatch(r"[a-f0-9]{40}", commit):
        raise ValueError("Expected release/X.Y.Z and its full commit SHA")

    if operation == "select":
        selection = select(branch, commit)
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
            for key, value in selection.items():
                print(f"{key}={value}", file=output)
    elif operation == "record":
        record(branch, commit, version)
    else:
        raise ValueError(f"Unknown operation: {operation}")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, subprocess.CalledProcessError) as error:
        print(getattr(error, "stderr", None) or error, file=sys.stderr)
        sys.exit(1)

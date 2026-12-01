#!/usr/bin/env python3
"""Deploy only published main-branch images through a restricted SSH key (Anatalk flow)."""
import argparse
import json
import os
import re
import subprocess
import tempfile
import urllib.request
from pathlib import Path

REPOSITORY = "muhammadgufindo/warta"
BRANCH = "main"
HOST = "root@100.65.65.65"
SERVICES = ("backend", "frontend")


def request_json(url, headers):
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("service", choices=SERVICES)
    parser.add_argument("--probe", action="store_true")
    args = parser.parse_args()

    revision = os.environ.get("CI_COMMIT_SHA", "")
    if not args.probe and not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("a full commit SHA is required")
    credentials = json.loads(os.environ["DEPLOY_REGISTRY"])

    if not args.probe:
        if os.environ.get("CI_COMMIT_BRANCH") != BRANCH or os.environ.get("CI_PIPELINE_EVENT") not in {"push", "manual"}:
            raise ValueError("only main-branch push/manual deployments are allowed")
        head = request_json(
            "https://api.github.com/repos/" + REPOSITORY + "/commits/" + BRANCH,
            {"Authorization": "Bearer " + credentials["source_token"], "User-Agent": "Woodpecker-deploy",
             "Accept": "application/vnd.github+json"},
        )
        if head["sha"] != revision:
            print("Skipped superseded main build.", flush=True)
            return

    command = "probe" if args.probe else "deploy " + revision + " " + args.service
    with tempfile.TemporaryDirectory(prefix="woodpecker-deploy-") as directory:
        key, known_hosts = Path(directory) / "key", Path(directory) / "known_hosts"
        for path, value in [(key, os.environ["DEPLOY_SSH_KEY"]), (known_hosts, os.environ["DEPLOY_KNOWN_HOSTS"])]:
            path.write_text(value.rstrip() + "\n")
            path.chmod(0o600)
        ssh = ["ssh", "-T", "-i", str(key), "-o", "IdentitiesOnly=yes", "-o", "BatchMode=yes",
               "-o", "StrictHostKeyChecking=yes", "-o", "UserKnownHostsFile=" + str(known_hosts),
               "-o", "ConnectTimeout=20", "-o", "ServerAliveInterval=15", "-o", "ServerAliveCountMax=4",
               HOST, command]
        # Registry credentials go over stdin, never on the command line.
        payload = b"" if args.probe else json.dumps(credentials).encode()
        result = subprocess.run(ssh, input=payload, timeout=1800)
        if result.returncode:
            raise RuntimeError("restricted deployment failed with exit code " + str(result.returncode))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Never print request objects, credential values, or server runtime configuration.
        print("Deployment failed: " + type(error).__name__, flush=True)
        raise SystemExit(1)

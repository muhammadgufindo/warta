#!/usr/bin/env python3
"""Restricted Warta deployment: immutable GHCR images, health checks, automatic rollback.

Installed outside the checkout as /opt/warta/ci-entrypoint.py and used as the forced command
of the CI key:  restrict,command="/usr/bin/python3 /opt/warta/ci-entrypoint.py" ssh-ed25519 ...
Accepted commands: "probe" and "deploy <40-hex SHA> <backend|frontend>". Registry credentials
arrive as JSON on stdin.
"""
import base64
import hashlib
import fcntl
import json
import os
import re
import shlex
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

ROOT = Path("/opt/warta")
REPO = ROOT / "repo"
STATE = ROOT / "state"
REPOSITORY = "muhammadgufindo/warta"
IMAGE = "ghcr.io/muhammadgufindo/warta-{}"
SERVICES = ("backend", "frontend")


def parse_command(command):
    parts = shlex.split(command)
    if len(parts) != 3 or parts[0] != "deploy" or not re.fullmatch(r"[0-9a-f]{40}", parts[1]) or parts[2] not in SERVICES:
        raise ValueError("invalid deployment command")
    return parts[1], parts[2]


def run(command, timeout=120, env=None):
    result = subprocess.run(command, capture_output=True, timeout=timeout, env=env)
    if result.returncode:
        # Show only the tail of stderr; it never contains the registry credentials.
        sys.stderr.write(result.stderr.decode(errors="replace")[-2000:])
        raise RuntimeError("deployment command failed")
    return result.stdout.decode().strip()


def compose_command():
    return ["docker", "compose", "-p", "warta", "--project-directory", str(REPO),
            "-f", str(REPO / "compose.yaml"), "-f", str(REPO / "compose.production.yaml"),
            "--env-file", str(ROOT / ".env")]


def running_image(service):
    container = run(compose_command() + ["ps", "-q", service], env=dict(os.environ, BACKEND_IMAGE="x", FRONTEND_IMAGE="x"))
    if not container:
        return None
    return run(["docker", "inspect", "--format", "{{.Config.Image}}", container])


def pull(reference, revision, environment):
    run(["docker", "pull", reference], timeout=900, env=environment)
    labels = json.loads(run(["docker", "image", "inspect", "--format", "{{json .Config.Labels}}", reference]))
    if (labels or {}).get("org.opencontainers.image.revision") != revision:
        raise RuntimeError("image revision mismatch")
    if run(["docker", "image", "inspect", "--format", "{{.Os}}/{{.Architecture}}", reference]) != "linux/amd64":
        raise RuntimeError("image platform mismatch")
    digests = json.loads(run(["docker", "image", "inspect", "--format", "{{json .RepoDigests}}", reference]))
    digest = next((d for d in digests if re.fullmatch(re.escape(reference.split(":")[0]) + r"@sha256:[0-9a-f]{64}", d)), None)
    if not digest:
        raise RuntimeError("immutable image reference required")
    return digest


def perform(revision, service, environment):
    run(["git", "-C", str(REPO), "fetch", "--quiet", "origin", "main"], timeout=120)
    run(["git", "-C", str(REPO), "checkout", "--quiet", "--force", "--detach", revision])

    requested = pull(IMAGE.format(service) + ":" + revision, revision, environment)
    current = {name: running_image(name) for name in SERVICES}
    other = next(name for name in SERVICES if name != service)
    # The first deployment also needs the other image of the same commit.
    selected = dict(current, **{service: requested})
    if not selected[other]:
        selected[other] = pull(IMAGE.format(other) + ":" + revision, revision, environment)

    def update(images):
        env = dict(environment, BACKEND_IMAGE=images["backend"], FRONTEND_IMAGE=images["frontend"])
        compose = compose_command()
        run(compose + ["config", "--quiet"], env=env)
        run(compose + ["up", "-d", "--no-build", "--wait", "--wait-timeout", "180", "mariadb", "redis"], timeout=240, env=env)
        run(compose + ["up", "-d", "--no-build", "--no-deps", "--wait", "--wait-timeout", "240", service], timeout=300, env=env)
        if not current[other]:
            run(compose + ["up", "-d", "--no-build", "--no-deps", "--wait", "--wait-timeout", "240", other], timeout=300, env=env)
        run(compose + ["up", "-d", "--no-build", "--no-deps", "--wait", "--wait-timeout", "120", "caddy"], timeout=180, env=env)
        # Caddy resolves upstreams per connection, so a new container needs no reload. The Caddyfile
        # is a bind mount, so a changed file needs a restart (the admin API is off).
        caddyfile = hashlib.sha256((REPO / "docker" / "Caddyfile").read_bytes()).hexdigest()
        marker = STATE / "caddyfile.sha256"
        if not marker.exists() or marker.read_text().strip() != caddyfile:
            run(compose + ["restart", "caddy"], env=env)
            marker.write_text(caddyfile + "\n")

    try:
        update(selected)
    except Exception:
        if current[service]:
            update(dict(selected, **{service: current[service]}))
            print("Deployment failed; previous Warta " + service + " image restored.", flush=True)
        raise

    STATE.mkdir(parents=True, exist_ok=True, mode=0o700)
    path = STATE / (service + ".json")
    path.write_text(json.dumps({"revision": revision, "image": requested, "previous_image": current[service], "deployed_at": int(time.time())}) + "\n")
    path.chmod(0o600)
    run(["docker", "image", "prune", "-f"], timeout=120)
    print("DEPLOYED Warta " + service + " " + revision + " (healthy)", flush=True)


def main():
    command = os.environ.get("SSH_ORIGINAL_COMMAND", "")
    if command == "probe":
        print("CI SSH access ready: Warta on anaverse-1", flush=True)
        return
    revision, service = parse_command(command)
    credentials = json.loads(sys.stdin.buffer.read(16385))
    if set(credentials) != {"username", "token", "source_token"} or not all(isinstance(v, str) and v for v in credentials.values()):
        raise ValueError("deployment credentials required")

    STATE.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (STATE / "deploy.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        request = urllib.request.Request("https://api.github.com/repos/" + REPOSITORY + "/commits/main", headers={
            "Authorization": "Bearer " + credentials["source_token"], "User-Agent": "Woodpecker-deploy",
        })
        with urllib.request.urlopen(request, timeout=30) as response:
            if json.load(response)["sha"] != revision:
                print("Skipped outdated main build.", flush=True)
                return
        with tempfile.TemporaryDirectory(prefix="registry-", dir=STATE) as directory:
            auth = base64.b64encode((credentials["username"] + ":" + credentials["token"]).encode()).decode()
            config = Path(directory) / "config.json"
            config.write_text(json.dumps({"auths": {"ghcr.io": {"auth": auth}}}))
            config.chmod(0o600)
            perform(revision, service, dict(os.environ, DOCKER_CONFIG=directory))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("Deployment rejected: " + type(error).__name__, flush=True)
        raise SystemExit(1)

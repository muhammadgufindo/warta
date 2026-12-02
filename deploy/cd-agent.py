#!/usr/bin/env python3
"""Pull-based deploy agent for Warta on anaverse-1 (run by warta-cd.timer every minute).

GitHub Actions publishes ghcr.io/muhammadgufindo/warta/{backend,frontend}:<sha>. This agent:
  1. reads the HEAD of main from the GitHub API,
  2. waits until both images for that commit exist in GHCR,
  3. checks out the commit (compose files, Caddyfile), pulls the images, verifies their revision
     label and platform, and runs `docker compose up --wait`,
  4. rolls back to the previous images when a health check fails, and does not retry a failed
     commit until a newer one arrives.

Installed outside the checkout as /opt/warta/cd-agent.py. Credentials (GHCR read + GitHub API)
live in /opt/warta/registry.json: {"username": ..., "token": ...}.
"""
import base64
import fcntl
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path("/opt/warta")
REPO = ROOT / "repo"
STATE = ROOT / "state"
REPOSITORY = "muhammadgufindo/warta"
IMAGE = "ghcr.io/muhammadgufindo/warta/{}"
SERVICES = ("backend", "frontend")


def log(message):
    print(message, flush=True)


def run(command, timeout=120, env=None):
    result = subprocess.run(command, capture_output=True, timeout=timeout, env=env)
    if result.returncode:
        sys.stderr.write(result.stderr.decode(errors="replace")[-2000:])
        raise RuntimeError("command failed: " + " ".join(command[:4]))
    return result.stdout.decode().strip()


def github_head(token):
    request = urllib.request.Request(
        "https://api.github.com/repos/" + REPOSITORY + "/commits/main",
        headers={"Authorization": "Bearer " + token, "User-Agent": "warta-cd", "Accept": "application/vnd.github+json"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        sha = json.load(response)["sha"]
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise ValueError("unexpected commit SHA")
    return sha


def image_published(service, revision, credentials):
    repository = "muhammadgufindo/warta/" + service
    basic = base64.b64encode((credentials["username"] + ":" + credentials["token"]).encode()).decode()
    token_request = urllib.request.Request(
        "https://ghcr.io/token?service=ghcr.io&scope=repository:" + repository + ":pull",
        headers={"Authorization": "Basic " + basic},
    )
    with urllib.request.urlopen(token_request, timeout=30) as response:
        bearer = json.load(response)["token"]
    manifest = urllib.request.Request(
        "https://ghcr.io/v2/" + repository + "/manifests/" + revision,
        method="HEAD",
        headers={"Authorization": "Bearer " + bearer,
                 "Accept": "application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json"},
    )
    try:
        with urllib.request.urlopen(manifest, timeout=30):
            return True
    except urllib.error.HTTPError as error:
        if error.code in (401, 403, 404):
            # Not published yet (GHCR answers 401/403 for a package that does not exist yet).
            return False
        raise


def compose_command():
    return ["docker", "compose", "-p", "warta", "--project-directory", str(REPO),
            "-f", str(REPO / "compose.yaml"), "-f", str(REPO / "compose.production.yaml"),
            "--env-file", str(ROOT / ".env")]


def running_image(service):
    env = dict(os.environ, BACKEND_IMAGE="x", FRONTEND_IMAGE="x")
    container = run(compose_command() + ["ps", "-q", service], env=env)
    return run(["docker", "inspect", "--format", "{{.Config.Image}}", container]) if container else None


def pull(service, revision, environment):
    reference = IMAGE.format(service) + ":" + revision
    run(["docker", "pull", reference], timeout=900, env=environment)
    labels = json.loads(run(["docker", "image", "inspect", "--format", "{{json .Config.Labels}}", reference])) or {}
    if labels.get("org.opencontainers.image.revision") != revision:
        raise RuntimeError("image revision mismatch")
    if run(["docker", "image", "inspect", "--format", "{{.Os}}/{{.Architecture}}", reference]) != "linux/amd64":
        raise RuntimeError("image platform mismatch")
    digests = json.loads(run(["docker", "image", "inspect", "--format", "{{json .RepoDigests}}", reference]))
    digest = next((d for d in digests if re.fullmatch(re.escape(IMAGE.format(service)) + r"@sha256:[0-9a-f]{64}", d)), None)
    if not digest:
        raise RuntimeError("immutable image reference required")
    return digest


def roll_out(images):
    env = dict(os.environ, BACKEND_IMAGE=images["backend"], FRONTEND_IMAGE=images["frontend"])
    compose = compose_command()
    run(compose + ["config", "--quiet"], env=env)
    run(compose + ["up", "-d", "--no-build", "--wait", "--wait-timeout", "180", "postgres", "redis"], timeout=240, env=env)
    for service in SERVICES:
        run(compose + ["up", "-d", "--no-build", "--no-deps", "--wait", "--wait-timeout", "240", service], timeout=300, env=env)
    run(compose + ["up", "-d", "--no-build", "--no-deps", "--wait", "--wait-timeout", "120", "caddy"], timeout=180, env=env)
    # Caddy resolves upstreams per connection, so new containers need no reload. The Caddyfile is
    # a bind mount, so a changed file needs a restart (the admin API is off).
    caddyfile = hashlib.sha256((REPO / "docker" / "Caddyfile").read_bytes()).hexdigest()
    marker = STATE / "caddyfile.sha256"
    if not marker.exists() or marker.read_text().strip() != caddyfile:
        run(compose + ["restart", "caddy"], env=env)
        marker.write_text(caddyfile + "\n")


def deploy(revision, credentials):
    run(["git", "-C", str(REPO), "fetch", "--quiet", "origin", "main"], timeout=120)
    run(["git", "-C", str(REPO), "checkout", "--quiet", "--force", "--detach", revision])

    with tempfile.TemporaryDirectory(prefix="registry-", dir=STATE) as directory:
        auth = base64.b64encode((credentials["username"] + ":" + credentials["token"]).encode()).decode()
        config = Path(directory) / "config.json"
        config.write_text(json.dumps({"auths": {"ghcr.io": {"auth": auth}}}))
        config.chmod(0o600)
        environment = dict(os.environ, DOCKER_CONFIG=directory)
        requested = {service: pull(service, revision, environment) for service in SERVICES}

    previous = {service: running_image(service) for service in SERVICES}
    try:
        roll_out(requested)
    except Exception:
        if all(previous.values()):
            roll_out(previous)
            log("Deployment failed; previous images restored.")
        raise

    run(["docker", "image", "prune", "-f"], timeout=120)
    return requested, previous


def main():
    STATE.mkdir(parents=True, exist_ok=True, mode=0o700)
    with (STATE / "deploy.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return  # A deployment is already running.

        credentials = json.loads((ROOT / "registry.json").read_text())
        revision = github_head(credentials["token"])
        state_file = STATE / "deployed.json"
        state = json.loads(state_file.read_text()) if state_file.exists() else {}
        if revision in (state.get("revision"), state.get("failed_revision")):
            return
        if not all(image_published(service, revision, credentials) for service in SERVICES):
            log("Waiting for GitHub Actions to publish images for " + revision[:12])
            return

        log("Deploying " + revision)
        try:
            images, previous = deploy(revision, credentials)
        except Exception:
            state["failed_revision"] = revision
            state_file.write_text(json.dumps(state) + "\n")
            raise
        state = {"revision": revision, "images": images, "previous_images": previous, "deployed_at": int(time.time())}
        state_file.write_text(json.dumps(state) + "\n")
        state_file.chmod(0o600)
        log("DEPLOYED Warta " + revision + " (healthy)")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Never print credentials or registry responses.
        print("Deployment rejected: " + type(error).__name__ + ": " + str(error)[:200], flush=True)
        raise SystemExit(1)

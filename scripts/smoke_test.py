#!/usr/bin/env python3
"""End-to-end checks against a running Warta stack: real PostgreSQL, Redis, Mailpit; no mocks.

Usage (local stack from compose.yaml with COMPOSE_PROFILES=local):
    python3 scripts/smoke_test.py http://127.0.0.1:8080 warta .env http://127.0.0.1:8025

It registers, verifies (which signs in), and deletes a throwaway account, creates and deletes posts,
counts SQL queries through the PostgreSQL statement log, and inspects the Sanctum token table. Takes ~2 minutes
because it waits for the login rate-limit window once.
"""
import json, os, re, urllib.parse, subprocess, sys, time, uuid, zlib, struct, urllib.request, urllib.error

BASE = sys.argv[1]
PROJECT = sys.argv[2]
ENVFILE = sys.argv[3]
results = []

def req(method, path, body=None, token=None, files=None, headers=None, raw=False):
    h = {"Accept": "application/json"}
    if headers: h.update(headers)
    data = None
    if token: h["Authorization"] = "Bearer " + token
    if files is not None:
        boundary = "----warta" + uuid.uuid4().hex
        parts = []
        # Lists of pairs allow repeated fields such as images[].
        for k, v in (body.items() if isinstance(body, dict) else body or []):
            parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
        for k, (name, content, ctype) in (files.items() if isinstance(files, dict) else files):
            parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{name}"\r\nContent-Type: {ctype}\r\n\r\n'.encode() + content + b"\r\n")
        parts.append(f"--{boundary}--\r\n".encode())
        data = b"".join(parts)
        h["Content-Type"] = "multipart/form-data; boundary=" + boundary
    elif body is not None:
        data = json.dumps(body).encode(); h["Content-Type"] = "application/json"
    r = urllib.request.Request(BASE + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(r, timeout=30) as resp:
            content = resp.read(); status = resp.status; rh = resp.headers
    except urllib.error.HTTPError as e:
        content = e.read(); status = e.code; rh = e.headers
    if raw: return status, content, rh
    try: js = json.loads(content or b"null")
    except Exception: js = {"_raw": content[:200].decode(errors="replace")}
    return status, js

def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"), flush=True)

def compose(*args):
    return subprocess.run(["docker", "compose", "-p", PROJECT, "--env-file", ENVFILE, *args], capture_output=True, text=True).stdout

def sql(query):
    # Unaligned, tuples only, tab-separated: one row per line.
    return compose("exec", "-T", "postgres", "psql", "-U", "warta", "-d", "warta", "-qAt", "-F", "\t", "-c", query)

def executed_queries():
    # Statements the API ran, from the PostgreSQL log; the per-connection "set ..." setup is not a query.
    logs = subprocess.run(["docker", "compose", "-p", PROJECT, "--env-file", ENVFILE, "logs", "--no-log-prefix", "postgres"], capture_output=True, text=True).stdout
    return sum(1 for line in logs.splitlines() if re.search(r"LOG:\s+(execute \S+|statement): (?!set )", line, re.I) and "pg_reload_conf" not in line and "log_statement" not in line)

def png(w, h):
    # Photo-like noise so the PNG does not compress trivially.
    raw = b"".join(b"\x00" + bytes(v for x in range(w) for v in ((x * 7 + y * 3 + (x * y) % 13) % 256, (x * 3 + (y * 31) % 17) % 256, (y * 5 + (x * 11) % 7) % 256)) for y in range(h))
    def chunk(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")

env = dict(l.strip().split("=", 1) for l in open(ENVFILE) if "=" in l and not l.startswith("#"))

s, _ = req("GET", "/up"); check("health /up 200", s == 200, s)
s, j = req("GET", "/api/posts"); check("posts without token -> 401 JSON", s == 401 and "message" in j, (s, j))
s, j = req("GET", "/api/posts", token="x" * 43); check("invalid token -> 401", s == 401, s)
s, j = req("GET", "/api/posts", token="1|warta_" + "x" * 40); check("forged id|token -> 401", s == 401, s)

email = f"tester{int(time.time())}@warta.local"
s, j = req("POST", "/api/register", {"name": "", "email": "bukan-email", "password": "abc", "password_confirmation": "xyz"})
check("register invalid -> 422 with field errors", s == 422 and {"name", "email", "password"} <= set(j.get("errors", {})), (s, j))
check("validation messages in Indonesian", "wajib" in json.dumps(j.get("errors", {})), j.get("errors"))
s, j = req("POST", "/api/register", {"name": "Tester", "email": email, "password": "lowercase1", "password_confirmation": "lowercase1"})
check("weak password (no uppercase) -> 422", s == 422 and "password" in j.get("errors", {}), (s, j))
s, j = req("POST", "/api/register", {"name": "Tester", "email": email.upper(), "password": "Rahasia123", "password_confirmation": "Rahasia123", "role": "admin"})
check("register -> 201 unverified, no token", s == 201 and j["data"]["status"] == "unverified" and "token" not in json.dumps(j), (s, j))
new_id = j.get("data", {}).get("id", "")
check("user id is UUID", re.fullmatch(r"[0-9a-f-]{36}", new_id or ""), new_id)
check("email normalized to lowercase", j.get("data", {}).get("email") == email, j)
check("role from request ignored (member)", sql(f"select r.code from users u join roles r on r.id=u.role_id where u.id='{new_id}'").strip() == "member")
s, j = req("POST", "/api/register", {"name": "Tester", "email": email, "password": "Rahasia123", "password_confirmation": "Rahasia123"})
check("duplicate email -> 422", s == 422 and "email" in j.get("errors", {}), (s, j))

s, j = req("POST", "/api/login", {"email": email, "password": "Salah12345"})
check("wrong password -> 422 generic", s == 422 and "salah" in json.dumps(j).lower(), (s, j))
s, j = req("POST", "/api/login", {"email": email, "password": "Rahasia123"})
check("unverified login -> 403 EMAIL_NOT_VERIFIED", s == 403 and j.get("code") == "EMAIL_NOT_VERIFIED", (s, j))

MAILPIT = sys.argv[4]
def inbox_tokens(address):
    for _ in range(20):
        with urllib.request.urlopen(MAILPIT + "/api/v1/search?query=" + urllib.parse.quote("to:" + address), timeout=10) as r:
            msgs = json.load(r)["messages"]
        if msgs:
            with urllib.request.urlopen(MAILPIT + "/api/v1/message/" + msgs[0]["ID"], timeout=10) as r:
                m = json.load(r)
            return m, re.findall(r"verify-email\?token=([A-Za-z0-9_-]{43})", m["Text"] + m["HTML"])
        time.sleep(0.5)
    return None, []
msg, tokens = inbox_tokens(email)
check("verification email delivered (Mailpit)", tokens, "no email")
check("email sent from noreply@anaverse.biz.id", msg and msg["From"]["Address"] == "noreply@anaverse.biz.id", msg and msg["From"])
verify_token = tokens[-1] if tokens else "x"
s, j = req("POST", "/api/email/verify", {"token": verify_token})
check("verify email signs in -> 200 with Sanctum token", s == 200 and re.fullmatch(r"\d+\|warta_\w{40,}", j.get("data", {}).get("token", "")), (s, j))
tester = j.get("data", {}).get("token", "x")
s, j = req("POST", "/api/email/verify", {"token": verify_token}); check("verify token single-use -> 422", s == 422, (s, j))
print("... waiting 61s for the per-email login rate limit window", flush=True); time.sleep(61)
s, j = req("POST", "/api/login", {"email": email, "password": "Rahasia123"})
check("verified user signs in with password (no admin approval)", s == 200, (s, j))

s, j = req("POST", "/api/login", {"email": env["ADMIN_EMAIL"], "password": env["ADMIN_PASSWORD"]})
check("admin login -> 200 Sanctum token", s == 200 and re.fullmatch(r"\d+\|warta_\w{40,}", j["data"]["token"]), (s, j))
admin = j["data"]["token"]
s, j = req("POST", "/api/login", {"email": env["DEMO_EMAIL"], "password": env["DEMO_PASSWORD"]})
check("demo login -> 200", s == 200, (s, j)); demo = j["data"]["token"]; demo_id = j["data"]["user"]["id"]

s, j = req("GET", "/api/admin/users", token=demo); check("member -> admin users 403", s == 403, s)
s, j = req("GET", "/api/admin/users?status=active", token=admin)
check("admin lists the new active user", s == 200 and any(u["id"] == new_id and u["status"] == "active" for u in j["data"]), (s, j))
s, j = req("POST", f"/api/admin/users/{new_id}/approve", token=admin); check("approval endpoint is gone -> 404/405", s in (404, 405), s)

s, j = req("GET", "/api/me", token=tester); check("/api/me returns member + permissions", s == 200 and j["data"]["role"] == "member" and "posts.create" in j["data"]["permissions"], (s, j))

s, j = req("GET", "/api/posts", token=demo)
check("list page 1 -> 10 items, total 12", s == 200 and len(j["data"]) == 10 and j["meta"]["total"] == 12 and j["meta"]["per_page"] == 10, (s, j.get("meta")))
check("list items have excerpt, no body", "excerpt" in j["data"][0] and "body" not in j["data"][0], j["data"][0].keys())
check("list newest first", j["data"][0]["created_at"] >= j["data"][-1]["created_at"])
s, j2 = req("GET", "/api/posts?page=2", token=demo); check("list page 2 -> 2 items", s == 200 and len(j2["data"]) == 2, (s, j2.get("meta")))
s, j3 = req("GET", "/api/posts?page=abc", token=demo); check("page=abc -> 422", s == 422, s)
first = j["data"][0]["id"]
s, j = req("GET", f"/api/posts/{first}", token=demo); check("detail -> 200 with body", s == 200 and "body" in j["data"], (s, j))
s, j = req("GET", f"/api/posts/{uuid.uuid4()}", token=demo); check("unknown uuid -> 404 JSON", s == 404 and j.get("message") == "Resource not found.", (s, j))
s, j = req("GET", "/api/posts/123", token=demo); check("non-uuid id -> 404", s == 404, s)

s, j = req("POST", "/api/posts", {"title": "", "body": ""}, token=tester); check("create invalid -> 422", s == 422 and {"title", "body"} <= set(j.get("errors", {})), (s, j))
s, j = req("POST", "/api/posts", {"title": "x" * 151, "body": "ok"}, token=tester); check("title too long -> 422", s == 422 and "title" in j.get("errors", {}), (s, j))
s, j = req("POST", "/api/posts", {"title": "Post tester", "body": "Isi <script>alert(1)</script>", "user_id": demo_id}, token=tester)
check("create -> 201, owner from token", s == 201 and j["data"]["author"]["id"] != demo_id and j["data"]["can"]["update"], (s, j))
post_id = j["data"]["id"]
s, j = req("GET", f"/api/posts/{post_id}", token=tester)
body = j["data"]["body"]
check("body sanitized: script removed, text kept", "<script" not in body and "alert(1)" not in body and "Isi" in body, body)
rich = '<h1>Judul</h1><p onclick="x()">Tebal <b>ini</b></p><a href="javascript:alert(1)">jahat</a><a href="https://contoh.com">baik</a><img src=x onerror=alert(1)><ul><li>satu</li></ul>'
s, j = req("POST", "/api/posts", {"title": "Rich text", "body": rich}, token=tester)
rb = j.get("data", {}).get("body", "")
check("rich text kept, unsafe parts removed", s == 201 and "<h2>Judul</h2>" in rb and "<strong>ini</strong>" in rb and "<ul><li>satu</li></ul>" in rb
      and "javascript:" not in rb and "onclick" not in rb and "onerror" not in rb and "<img" not in rb and 'href="https://contoh.com"' in rb, rb)
rich_id = j.get("data", {}).get("id")
s, j = req("POST", "/api/posts", {"title": "Kosong", "body": "<p><br></p><script>x</script>"}, token=tester)
check("body with no readable text -> 422", s == 422 and "body" in j.get("errors", {}), (s, j))
s, j = req("GET", "/api/posts", token=tester)
first = j["data"][0]
check("list excerpt is plain text", first["id"] == rich_id and "<" not in first["excerpt"] and "Judul" in first["excerpt"], first.get("excerpt"))
s, j = req("GET", "/api/posts?q=Rich", token=tester)
check("search filter finds the rich-text post", s == 200 and j["meta"]["total"] == 1 and j["data"][0]["id"] == rich_id, j.get("meta"))
s, j = req("GET", "/api/posts?q=%25", token=tester)
check("search treats % literally", s == 200 and j["meta"]["total"] == 0, j.get("meta"))
s, j = req("GET", "/api/posts?mine=1", token=tester)
check("mine=1 lists only own posts", s == 200 and j["meta"]["total"] >= 2 and all(p["can"]["update"] for p in j["data"]), j.get("meta"))
s, j = req("GET", "/api/posts?has_image=0&sort=title", token=tester)
titles = [p["title"] for p in j.get("data", [])]
check("has_image=0 and sort=title", s == 200 and all(p["image"] is None for p in j["data"]) and titles == sorted(titles, key=str.lower), titles)
s, j = req("GET", "/api/posts?sort=bad", token=tester); check("invalid sort -> 422", s == 422, s)
s, j = req("GET", "/api/users?q=Demo", token=tester)
check("user directory for members, without emails", s == 200 and j["meta"]["total"] >= 1 and all("email" not in u for u in j["data"]), j)
s, j = req("GET", "/api/admin/users?q=demo%40", token=admin)
check("admin search by email", s == 200 and j["meta"]["total"] == 1 and j["data"][0]["email"].startswith("demo@"), j.get("meta"))

# Role & izin: grants per role and role changes apply to live sessions without a new login.
s, j = req("GET", "/api/admin/roles", token=demo); check("member -> roles 403", s == 403, s)
s, j = req("GET", "/api/admin/roles", token=admin)
roles = {r["code"]: r for r in j.get("data", {}).get("roles", [])}
check("admin lists roles with grants and locks", s == 200 and "roles.manage" in roles["admin"]["permissions"] and roles["admin"]["locked"] == ["roles.manage"]
      and "roles.manage" not in roles["member"]["permissions"] and roles["member"]["users_count"] >= 2, (s, j))
member_role, admin_role = roles["member"], roles["admin"]
s, j = req("PUT", f"/api/admin/roles/{admin_role['id']}", {"permissions": [p for p in admin_role["permissions"] if p != "roles.manage"]}, token=admin)
check("admin role cannot lose roles.manage -> 422", s == 422 and "permissions" in j.get("errors", {}), (s, j))
s, j = req("PUT", f"/api/admin/roles/{member_role['id']}", {"permissions": member_role["permissions"] + ["nope.code"]}, token=admin)
check("unknown permission -> 422", s == 422, s)
s, j = req("PUT", f"/api/admin/roles/{member_role['id']}", {"permissions": [p for p in member_role["permissions"] if p != "posts.create"]}, token=admin)
check("admin removes posts.create from member -> 200", s == 200 and "posts.create" not in j["data"]["permissions"], (s, j))
s, j = req("POST", "/api/posts", {"title": "Tanpa izin", "body": "x"}, token=tester)
check("live member session loses posts.create -> 403", s == 403, (s, j))
s, j = req("PUT", f"/api/admin/roles/{member_role['id']}", {"permissions": member_role["permissions"]}, token=admin)
check("member grant restored", s == 200 and "posts.create" in j["data"]["permissions"], (s, j))
s, j = req("PUT", f"/api/admin/users/{new_id}/role", {"role": "admin"}, token=demo); check("member cannot change roles -> 403", s == 403, s)
s, j = req("PUT", f"/api/admin/users/{new_id}/role", {"role": "owner"}, token=admin); check("unknown role -> 422", s == 422, s)
s, j = req("PUT", f"/api/admin/users/{new_id}/role", {"role": "admin"}, token=admin)
check("admin promotes a user -> 200", s == 200 and j["data"]["role"] == "admin", (s, j))
s, j = req("GET", "/api/me", token=tester)
check("promoted session is admin without a new login", s == 200 and j["data"]["role"] == "admin" and "users.view" in j["data"]["permissions"], j)
s, j = req("PUT", f"/api/admin/users/{new_id}/role", {"role": "member"}, token=admin); check("admin demotes the user back", s == 200, (s, j))
s, j = req("GET", "/api/admin/users", token=tester); check("demoted session loses users.view -> 403", s == 403, s)
self_id = req("GET", "/api/me", token=admin)[1]["data"]["id"]
s, j = req("PUT", f"/api/admin/users/{self_id}/role", {"role": "member"}, token=admin)
check("admin cannot change own role -> 403", s == 403 and j.get("code") == "OWN_ROLE", (s, j))

# Custom roles: create, assign, rename, block deletes while in use, then delete.
s, j = req("POST", "/api/admin/roles", {"name": "Editor", "code": "Bad Code!"}, token=admin); check("role code format -> 422", s == 422 and "code" in j.get("errors", {}), (s, j))
s, j = req("POST", "/api/admin/roles", {"name": "Dup", "code": "member"}, token=admin); check("duplicate role code -> 422", s == 422 and "code" in j.get("errors", {}), (s, j))
s, j = req("POST", "/api/admin/roles", {"name": "Editor", "code": "editor"}, token=demo); check("member cannot create roles -> 403", s == 403, s)
s, j = req("POST", "/api/admin/roles", {"name": "Editor", "code": "editor", "permissions": ["posts.view"]}, token=admin)
check("admin creates a custom role -> 201", s == 201 and j["data"]["code"] == "editor" and j["data"]["permissions"] == ["posts.view"] and not j["data"]["system"], (s, j))
editor_id = j.get("data", {}).get("id", str(uuid.uuid4()))
s, j = req("PUT", f"/api/admin/users/{new_id}/role", {"role": "editor"}, token=admin); check("assign custom role -> 200", s == 200, (s, j))
s, j = req("GET", "/api/me", token=tester)
check("custom role session: role name + its grants only", s == 200 and j["data"]["role"] == "editor" and j["data"]["role_name"] == "Editor" and j["data"]["permissions"] == ["posts.view"], j)
s, j = req("PUT", f"/api/admin/roles/{editor_id}", {"name": "Editor Senior", "permissions": ["posts.view", "posts.create"]}, token=admin)
check("rename + regrant custom role", s == 200 and j["data"]["name"] == "Editor Senior", (s, j))
s, j = req("GET", "/api/me", token=tester)
check("live session sees new role name and grant", j["data"]["role_name"] == "Editor Senior" and "posts.create" in j["data"]["permissions"], j)
s, j = req("DELETE", f"/api/admin/roles/{editor_id}", token=admin); check("role in use cannot be deleted -> 409", s == 409 and j.get("code") == "ROLE_IN_USE", (s, j))
s, j = req("DELETE", f"/api/admin/roles/{member_role['id']}", token=admin); check("system role cannot be deleted -> 403", s == 403 and j.get("code") == "SYSTEM_ROLE", (s, j))
req("PUT", f"/api/admin/users/{new_id}/role", {"role": "member"}, token=admin)
s, j = req("DELETE", f"/api/admin/roles/{editor_id}", token=admin); check("unused custom role deleted -> 200", s == 200, (s, j))
s, j = req("GET", "/api/admin/roles", token=admin); check("deleted role gone from list", s == 200 and all(r["id"] != editor_id for r in j["data"]["roles"]), j)
s, j = req("GET", "/api/admin/users?q=Tester", token=admin)
check("user lists carry role_name", s == 200 and j["data"] and j["data"][0]["role_name"] == "Member", j)

s, j = req("GET", "/api/stats", token=admin)
check("stats include totals and 14 daily buckets", s == 200 and j["data"]["posts_total"] >= 14 and j["data"]["users_total"] >= 3 and len(j["data"]["posts_daily"]) == 14 and sum(d["count"] for d in j["data"]["posts_daily"]) >= 2, j)
s, j = req("GET", "/api/stats", token=tester)
check("stats for a member", s == 200 and j["data"]["my_posts"] >= 2, j)
req("DELETE", f"/api/posts/{rich_id}", token=tester)

s, j = req("PUT", f"/api/posts/{post_id}", {"title": "Hijack", "body": "x"}, token=demo); check("other user update -> 403", s == 403, (s, j))
s, j = req("DELETE", f"/api/posts/{post_id}", token=demo); check("other user delete -> 403", s == 403, (s, j))
s, j = req("PUT", f"/api/posts/{post_id}", {"title": "Hijack", "body": "x"}, token=admin); check("admin cannot edit others -> 403", s == 403, (s, j))
s, j = req("PUT", f"/api/posts/{uuid.uuid4()}", {"title": "", "body": ""}, token=tester); check("update unknown -> 404 before 422", s == 404, s)
s, j = req("PUT", f"/api/posts/{post_id}", {"title": "Judul baru", "body": "Isi baru"}, token=tester); check("owner update (JSON PUT) -> 200", s == 200 and j["data"]["title"] == "Judul baru", (s, j))
s, j = req("GET", "/api/posts", token=demo); check("cache invalidated after write (13 total)", j["meta"]["total"] == 13 and j["data"][0]["id"] == post_id, j.get("meta"))

s, j = req("POST", "/api/posts", {"title": "Besar", "body": "x"}, token=tester, files={"image": ("big.png", png(2400, 1600), "image/png")})
check("image over the 4 MB limit -> 422", s == 422 and "image" in j.get("errors", {}), (s, j))
# curl, because Caddy answers before the upload ends and urllib then fails with a broken pipe.
with open("/tmp/warta-huge.bin", "wb") as f: f.write(os.urandom(31 * 1024 * 1024))
out = subprocess.run(["curl", "-s", "-w", "\\n%{http_code}", "-H", "Accept: application/json", "-H", "Authorization: Bearer " + tester,
                      "-F", "title=Besar", "-F", "body=x", "-F", "images[]=@/tmp/warta-huge.bin;type=image/png", BASE + "/api/posts"], capture_output=True, text=True).stdout
os.remove("/tmp/warta-huge.bin")
check("request body over 30 MB -> 413 JSON", out.endswith("413") and '"message"' in out, out[-200:])
image = png(1400, 850)
print(f"... test image {len(image)//1024} KB", flush=True)
s, j = req("POST", "/api/posts", {"title": "Dengan gambar", "body": "Ada gambar"}, token=tester, files={"image": ("foto.png", image, "image/png")})
check("create with image -> 201", s == 201 and j["data"]["image"], (s, j))
img = j["data"].get("image") or {}
img_post = j["data"].get("id")
s, content, h = req("GET", img.get("url", "/x"), raw=True)
check("image served as webp", s == 200 and h.get("Content-Type") == "image/webp" and content[:4] == b"RIFF", (s, h.get("Content-Type")))
check(f"image compressed ({len(image)//1024} KB png -> {len(content)//1024} KB webp)", len(content) < len(image) / 3, len(content))
s, thumb, h = req("GET", img.get("thumb_url", "/x"), raw=True); check("thumbnail served and smaller", s == 200 and len(thumb) < len(content), (s, len(thumb)))
s, j = req("POST", "/api/posts", {"title": "Bukan gambar", "body": "x"}, token=tester, files={"image": ("x.png", b"<?php echo 1; ?>", "image/png")})
check("fake image -> 422", s == 422 and "image" in j.get("errors", {}), (s, j))
s, j = req("POST", "/api/posts", {"title": "SVG", "body": "x"}, token=tester, files={"image": ("x.svg", b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', "image/svg+xml")})
check("svg upload -> 422", s == 422, (s, j))
s, j = req("POST", f"/api/posts/{img_post}", {"_method": "PUT", "title": "Tanpa gambar", "body": "x", "remove_image": "1"}, token=tester, files={})
check("multipart update remove_image -> image null", s == 200 and j["data"]["image"] is None, (s, j))
s, _, _ = req("GET", img.get("url", "/x"), raw=True); check("old image file deleted", s == 404, s)
# Gallery: several images per post, the first is the cover.
shots = [png(640 + i * 40, 420) for i in range(3)]
s, j = req("POST", "/api/posts", {"title": "Galeri", "body": "Tiga gambar"}, token=tester, files=[("images[]", (f"g{i}.png", b, "image/png")) for i, b in enumerate(shots)])
gal = j.get("data", {})
gal_ids = [i["id"] for i in gal.get("images", [])]
check("create with 3 images -> 201, cover = first", s == 201 and len(gal_ids) == 3 and gal["image"]["url"] == gal["images"][0]["url"], (s, j))
check("gallery rows ordered 0..2", sql(f"select string_agg(position::text, ',' order by position) from post_images where post_id='{gal.get('id')}'").strip() == "0,1,2")
s, j = req("GET", f"/api/posts/{gal.get('id')}", token=demo)
check("detail returns all images in order", s == 200 and [i["id"] for i in j["data"].get("images", [])] == gal_ids, j)
s, j = req("POST", f"/api/posts/{gal.get('id')}", [("_method", "PUT"), ("title", "Galeri"), ("body", "Tiga gambar"), ("remove_images[]", gal_ids[0])], token=tester, files=[("images[]", ("baru.png", png(500, 300), "image/png"))])
new_ids = [i["id"] for i in j.get("data", {}).get("images", [])]
check("update removes one, appends one, cover moves", s == 200 and new_ids[:2] == gal_ids[1:] and len(new_ids) == 3 and new_ids[2] not in gal_ids and j["data"]["image"]["url"] == j["data"]["images"][0]["url"], (s, j))
s, _, _ = req("GET", gal["images"][0]["url"], raw=True); check("removed gallery file deleted", s == 404, s)
s, j = req("POST", f"/api/posts/{gal.get('id')}", {"_method": "PUT", "title": "Galeri", "body": "x"}, token=tester, files=[("images[]", (f"m{i}.png", png(80, 60), "image/png")) for i in range(4)])
check("more than 6 images in total -> 422", s == 422 and "images" in j.get("errors", {}), (s, j))
s, j = req("POST", "/api/posts", {"title": "Tujuh", "body": "x"}, token=tester, files=[("images[]", (f"s{i}.png", png(80, 60), "image/png")) for i in range(7)])
check("7 images on create -> 422", s == 422 and "images" in j.get("errors", {}), (s, j))
s, j = req("POST", f"/api/posts/{gal.get('id')}", [("_method", "PUT"), ("title", "x"), ("body", "x"), ("remove_images[]", "bukan-uuid")], token=tester, files=[])
check("invalid remove_images id -> 422", s == 422, (s, j))
gal_urls = [i["url"] for i in req("GET", f"/api/posts/{gal.get('id')}", token=tester)[1]["data"]["images"]]
s, j = req("DELETE", f"/api/posts/{gal.get('id')}", token=tester)
check("delete gallery post -> files gone", s == 200 and all(req("GET", u, raw=True)[0] == 404 for u in gal_urls), s)

# Drafts: private to the author, may be empty, published later.
total_before = req("GET", "/api/posts", token=demo)[1]["meta"]["total"]
s, j = req("POST", "/api/posts", {"title": "Draf rahasia", "body": "", "status": "draft"}, token=tester)
draft_id = j.get("data", {}).get("id")
check("draft with empty body -> 201 status draft", s == 201 and j["data"]["status"] == "draft", (s, j))
s, j = req("POST", "/api/posts", {"title": "x", "body": "x", "status": "arsip"}, token=tester); check("unknown status -> 422", s == 422 and "status" in j.get("errors", {}), (s, j))
s, j = req("GET", f"/api/posts/{draft_id}", token=demo); check("others cannot see a draft -> 404", s == 404, s)
s, j = req("GET", f"/api/posts/{draft_id}", token=admin); check("admin cannot see a draft either -> 404", s == 404, s)
s, j = req("GET", f"/api/posts/{draft_id}", token=tester); check("author sees own draft", s == 200 and j["data"]["status"] == "draft", (s, j))
s, j = req("PUT", f"/api/posts/{draft_id}", {"title": "Hijack", "body": "x"}, token=demo); check("others cannot edit a draft -> 403/404", s in (403, 404), s)
s, j = req("GET", "/api/posts", token=demo); check("draft not in the public list", j["meta"]["total"] == total_before and all(p["id"] != draft_id for p in j["data"]), j.get("meta"))
s, j = req("GET", "/api/posts?drafts=1", token=tester); check("drafts=1 lists own drafts", s == 200 and [p["id"] for p in j["data"]] == [draft_id], j)
s, j = req("GET", "/api/posts?drafts=1", token=demo); check("drafts=1 never shows others' drafts", s == 200 and all(p["id"] != draft_id for p in j["data"]), j.get("meta"))
s, j = req("GET", "/api/stats", token=tester); check("stats count my drafts", s == 200 and j["data"]["my_drafts"] == 1, j)
s, j = req("PUT", f"/api/posts/{draft_id}", {"title": "Draf rahasia", "body": "", "status": "published"}, token=tester); check("publishing an empty draft -> 422 body", s == 422 and "body" in j.get("errors", {}), (s, j))
s, j = req("PUT", f"/api/posts/{draft_id}", {"title": "Kini terbit", "body": "Sudah siap", "status": "published"}, token=tester); check("publish draft -> 200 published", s == 200 and j["data"]["status"] == "published", (s, j))
s, j = req("GET", f"/api/posts/{draft_id}", token=demo); check("published draft visible to others", s == 200, s)
req("DELETE", f"/api/posts/{draft_id}", token=tester)

s, body, _ = req("GET", "/media/posts/..%2f..%2fetc%2fpasswd", raw=True); check("media path traversal blocked", s in (400, 404) and b"root:" not in body, s)

# PDO uses server-side prepared statements, which PostgreSQL logs as "execute <name>: ...".
sql("ALTER SYSTEM SET log_statement = 'all'"); sql("SELECT pg_reload_conf()")
compose("exec", "-T", "redis", "sh", "-c", 'redis-cli -a "$REDIS_PASSWORD" --no-auth-warning -n 1 INCR warta:cache:posts:ver >/dev/null')
time.sleep(0.3)
time.sleep(0.5)
before = executed_queries()
req("GET", "/api/posts", token=demo); time.sleep(0.3)
mid = executed_queries()
req("GET", "/api/posts", token=demo); req("GET", "/api/me", token=demo); time.sleep(0.3)
after = executed_queries()
sql("ALTER SYSTEM RESET log_statement"); sql("SELECT pg_reload_conf()")
miss, hit = mid - before, after - mid
# Sanctum: 2 queries per authenticated request (token by id, then the user); grants come from the
# Redis role cache, and last_used_at is not written.
check(f"list cache miss = 2 auth + 2 list queries (got {miss})", miss == 4, miss)
check(f"cache hit + /me = 2 auth queries each (got {hit})", hit == 4, hit)

rows = sql("select token, (expires_at is not null)::int, (last_used_at is null)::int from personal_access_tokens").split("\n")
rows = [r.split("\t") for r in rows if r.strip()]
check("Sanctum stores only sha256 token hashes", rows and all(re.fullmatch(r"[0-9a-f]{64}", r[0]) for r in rows), rows[:2])
check("raw token not in the token table", demo.split("|", 1)[1] not in "".join(r[0] for r in rows))
check("every token has expires_at, no last_used_at writes", all(r[1] == "1" and r[2] == "1" for r in rows), rows[:2])

def inbox_link(address, subject_part, path):
    for _ in range(20):
        with urllib.request.urlopen(MAILPIT + "/api/v1/search?query=" + urllib.parse.quote("to:" + address), timeout=10) as r:
            msgs = [m for m in json.load(r)["messages"] if subject_part in m["Subject"]]
        if msgs:
            with urllib.request.urlopen(MAILPIT + "/api/v1/message/" + msgs[0]["ID"], timeout=10) as r:
                m = json.load(r)
            found = re.findall(path + r"\?token=([A-Za-z0-9_-]{43})", m["Text"] + m["HTML"])
            return found[-1] if found else None
        time.sleep(0.5)
    return None

s1, j1 = req("POST", "/api/password/forgot", {"email": "nobody-reset@warta.local"})
s2, j2 = req("POST", "/api/password/forgot", {"email": email})
check("forgot password: same answer for unknown and known email", s1 == s2 == 200 and j1 == j2, (s1, j1, s2, j2))
reset_token = inbox_link(email, "Atur ulang", "reset-password")
check("reset email delivered with a link", reset_token, "no reset email")
reset_token = reset_token or "x" * 43
s, j = req("POST", "/api/password/reset", {"token": reset_token, "password": "lemah", "password_confirmation": "lemah"})
check("weak new password -> 422 (token not consumed)", s == 422 and "password" in j.get("errors", {}), (s, j))
s, j = req("POST", "/api/password/reset", {"token": reset_token, "password": "BaruSekali123", "password_confirmation": "BaruSekali123"})
check("reset password -> 200", s == 200, (s, j))
s, j = req("GET", "/api/me", token=tester); check("old sessions revoked after reset -> 401", s == 401, s)
s, j = req("POST", "/api/password/reset", {"token": reset_token, "password": "BaruSekali123", "password_confirmation": "BaruSekali123"})
check("reset token single-use -> 422", s == 422 and "token" in j.get("errors", {}), (s, j))
s, j = req("POST", "/api/login", {"email": email, "password": "Rahasia123"}); check("old password rejected", s == 422, (s, j))
s, j = req("POST", "/api/login", {"email": email, "password": "BaruSekali123"}); check("new password signs in", s == 200, (s, j))
tester = j.get("data", {}).get("token", tester)
def has_subject(address, subject_part):
    for _ in range(20):
        with urllib.request.urlopen(MAILPIT + "/api/v1/search?query=" + urllib.parse.quote("to:" + address), timeout=10) as r:
            if any(subject_part in m["Subject"] for m in json.load(r)["messages"]):
                return True
        time.sleep(0.5)
    return False
check("password-changed notice emailed", has_subject(email, "telah diubah"))

s, j = req("DELETE", f"/api/posts/{post_id}", token=admin); check("admin cannot delete others' posts -> 403", s == 403, (s, j))
s, j = req("DELETE", f"/api/posts/{post_id}", token=tester); check("owner deletes own post -> 200", s == 200, (s, j))
s, j = req("GET", f"/api/posts/{post_id}", token=demo); check("deleted post -> 404", s == 404, s)
s, j = req("DELETE", f"/api/admin/users/{demo_id}", token=tester); check("member cannot delete users -> 403", s == 403, s)
admin_id = req("GET", "/api/me", token=admin)[1]["data"]["id"]
s, j = req("DELETE", f"/api/admin/users/{admin_id}", token=admin); check("admin cannot delete self -> 403", s == 403, s)
s, j = req("DELETE", f"/api/admin/users/{new_id}", token=admin); check("admin deletes user -> 200", s == 200, (s, j))
s, j = req("GET", "/api/me", token=tester); check("deleted user's token revoked -> 401", s == 401, s)
check("deleted user's posts removed", sql(f"select count(*) from posts where user_id='{new_id}'").strip() == "0")

s, j = req("POST", "/api/logout", token=demo); check("logout -> 200", s == 200, s)
s, j = req("GET", "/api/me", token=demo); check("token after logout -> 401", s == 401, s)

codes = [req("POST", "/api/login", {"email": "ratelimit@warta.local", "password": "Salah12345"})[0] for _ in range(7)]
check(f"login rate limit -> 429 ({codes})", 429 in codes, codes)
s, j = req("POST", "/api/email/resend", {"email": "nobody@warta.local"}); check("resend is generic 200", s == 200, (s, j))

# Audit trail and other Gazpro-style events, read back through the public CSV export.
time.sleep(1)
s, csv_api, h = req("GET", "/logs/export?source=api", raw=True)
csv_api = csv_api.decode(errors="replace")
check("log CSV export 200 text/csv", s == 200 and h.get("Content-Type", "").startswith("text/csv") and csv_api.startswith("timestamp,level,category"), (s, h.get("Content-Type")))
for event in ["audit.authentication.user_registered", "audit.authentication.login_succeeded", "audit.authentication.login_failed",
              "audit.authentication.login_throttled", "audit.authentication.email_verified", "audit.authentication.logout",
              "audit.authentication.password_reset_requested", "audit.authentication.password_reset_succeeded",
              "audit.authorization.permission_denied", "audit.post.created", "audit.post.updated", "audit.post.deleted",
              "audit.user.deleted", "audit.user.role_changed", "audit.role.updated", "audit.role.created", "audit.role.deleted", "email.delivery.succeeded", "media.image.stored", "startup.dependency.connected"]:
    check(f"log has {event}", event in csv_api, "missing")
check("logs never contain the raw test email", email not in csv_api and email.split("@")[0] not in csv_api)
check("failed login logged with accountRef only", re.search(r"login_failed.*accountRef", csv_api) is not None)
s, csv_f, _ = req("GET", "/logs/export?source=api&category=audit&level=warn", raw=True)
rows = csv_f.decode(errors="replace").splitlines()[1:]
check("export honours category + level filters", rows and all('"audit"' in r and '"warning"' in r for r in rows), rows[:2])

s, body, h = req("GET", "/login", raw=True); check("frontend /login 200", s == 200 and b"Selamat datang kembali" in body, s)
check("CSP header present", "Content-Security-Policy" in h, list(h.keys()))
s, body, h = req("GET", "/logs?source=api", raw=True); check("public /logs 200 with entries", s == 200 and b"http.request" in body, s)
check("logs page never shows tokens", demo.encode() not in body and admin.encode() not in body and verify_token.encode() not in body)
s, body, h = req("GET", "/forgot-password", raw=True); check("frontend /forgot-password 200", s == 200 and b"Lupa kata sandi" in body, s)
s, body, h = req("GET", "/reset-password?token=bad", raw=True); check("reset page handles bad token", s == 200 and b"Tautan tidak valid" in body, s)
s, body, h = req("GET", "/verify-email?token=bad", raw=True); check("verify page handles bad token", s == 200 and b"Verifikasi gagal" in body, s)
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None
try:
    urllib.request.build_opener(NoRedirect).open(BASE + "/posts", timeout=10); red = 200
except urllib.error.HTTPError as e: red = e.code; loc = e.headers.get("Location")
check("/posts without cookie redirects to /login", red in (302, 307) and "/login" in (loc or ""), red)

failed = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)

import urllib.request
import urllib.error
import json
import http.cookiejar

cookie_jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cookie_jar))

BASE_URL = "http://localhost:4001/api"

print("=" * 60)
print("STEP 1: Login")
print("=" * 60)

access_token = None
try:
    login_data = json.dumps({"email": "shahhemal500@gmail.com", "password": "123456"}).encode()
    req = urllib.request.Request(
        f"{BASE_URL}/auth/login",
        data=login_data,
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    resp = opener.open(req)
    body = resp.read()
    data = json.loads(body.decode())
    access_token = data.get("access_token")
    print(f"Login OK: {resp.status}")
    print(f"Access token (first 40 chars): {access_token[:40]}...")
    print(f"Cookies in jar after login:")
    for c in cookie_jar:
        print(f"  - {c.name} = {c.value[:30]}... domain={c.domain} path={c.path} secure={c.secure}")
except urllib.error.HTTPError as e:
    print(f"HTTP Error {e.code}: {e.read().decode()}")

print("\n" + "=" * 60)
print("STEP 2: GET /auth/me with cookie only")
print("=" * 60)

try:
    req2 = urllib.request.Request(f"{BASE_URL}/auth/me", method="GET")
    resp2 = opener.open(req2)
    print(f"Status: {resp2.status} - SUCCESS with cookie")
    print(json.loads(resp2.read().decode()).get("email"))
except urllib.error.HTTPError as e:
    print(f"HTTP Error {e.code}: {e.read().decode()} — cookie NOT working")

print("\n" + "=" * 60)
print("STEP 3: GET /auth/me with Bearer token in header")
print("=" * 60)

if access_token:
    try:
        req3 = urllib.request.Request(
            f"{BASE_URL}/auth/me",
            method="GET",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        resp3 = opener.open(req3)
        body3 = json.loads(resp3.read().decode())
        print(f"Status: {resp3.status} - SUCCESS with Bearer token")
        print(f"User: {body3.get('email')} | Role: {body3.get('role')}")
    except urllib.error.HTTPError as e:
        print(f"HTTP Error {e.code}: {e.read().decode()} — Bearer token also NOT working")

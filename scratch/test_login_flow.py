import urllib.request
import urllib.error
import json
import http.cookiejar

# Create a cookie jar to handle cookies like a browser
cookie_jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cookie_jar))

BASE_URL = "http://localhost:4001/api"

print("=" * 60)
print("STEP 1: POST /auth/login")
print("=" * 60)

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
    print(f"Status: {resp.status}")
    print(f"Body: {body.decode()}")
    print(f"Cookies set: {[c.name for c in cookie_jar]}")
except urllib.error.HTTPError as e:
    print(f"HTTP Error {e.code}: {e.read().decode()}")
except Exception as e:
    print(f"Error: {e}")

print("\n" + "=" * 60)
print("STEP 2: GET /auth/me (with cookies)")
print("=" * 60)

try:
    req2 = urllib.request.Request(
        f"{BASE_URL}/auth/me",
        headers={"Content-Type": "application/json"},
        method="GET"
    )
    resp2 = opener.open(req2)
    body2 = resp2.read()
    print(f"Status: {resp2.status}")
    user_data = json.loads(body2.decode())
    print(f"User ID: {user_data.get('id')}")
    print(f"User Email: {user_data.get('email')}")
    print(f"User Role: {user_data.get('role')}")
    print(f"Profile: {json.dumps(user_data.get('profile', {}), indent=2)}")
except urllib.error.HTTPError as e:
    print(f"HTTP Error {e.code}: {e.read().decode()}")
except Exception as e:
    print(f"Error: {e}")

print("\n" + "=" * 60)
print("STEP 3: GET /jobs (public endpoint)")
print("=" * 60)

try:
    req3 = urllib.request.Request(
        f"{BASE_URL}/jobs",
        method="GET"
    )
    resp3 = opener.open(req3)
    body3 = resp3.read()
    data3 = json.loads(body3.decode())
    print(f"Status: {resp3.status}")
    print(f"Jobs count: {len(data3) if isinstance(data3, list) else 'N/A'}")
except urllib.error.HTTPError as e:
    print(f"HTTP Error {e.code}: {e.read().decode()[:300]}")
except Exception as e:
    print(f"Error: {e}")

import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backend")))

from app.main import app

print("Registered FastAPI Routes:")
for route in app.routes:
    # Print route path and methods
    methods = getattr(route, 'methods', None)
    method_str = ",".join(methods) if methods else "WS"
    print(f"  {method_str:10} {route.path}")

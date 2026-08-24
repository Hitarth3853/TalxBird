from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from fastapi import HTTPException
from app.rate_limiter import RateLimiter
from app.security.rate_limit_policy import RateLimitPolicyRegistry

class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Global traffic governance middleware ensuring all incoming HTTP requests
    are securely governed by the central API Rate Limiting Platform.
    """
    
    # Endpoints that are explicitly excluded from global rate limiting
    # to prevent overhead on extremely high-throughput internal endpoints.
    EXCLUDED_PATHS = {
        "/",             # Health check
        "/metrics",      # Prometheus metrics
        "/health",       # Additional health routes
        "/favicon.ico"
    }

    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        
        # 1. Skip explicitly excluded paths and OPTIONS requests
        if path in self.EXCLUDED_PATHS or request.method == "OPTIONS":
            return await call_next(request)
            
        # 2. Resolve the rate limit policy for this specific path
        policy_name = RateLimitPolicyRegistry.resolve_policy_for_path(request.method, path)
        
        # 3. Execute the check using the static engine
        try:
            await RateLimiter.check_rate_limit(request, policy_name)
        except HTTPException as e:
            # When raised from middleware, we need to return a JSONResponse
            # Add CORS headers manually since it might bypass CORSMiddleware
            origin = request.headers.get("origin")
            headers = {}
            if origin:
                headers["Access-Control-Allow-Origin"] = origin
                headers["Access-Control-Allow-Credentials"] = "true"
                
            return JSONResponse(
                status_code=e.status_code,
                content={"detail": e.detail},
                headers=headers
            )
        except Exception as e:
            origin = request.headers.get("origin")
            headers = {}
            if origin:
                headers["Access-Control-Allow-Origin"] = origin
                headers["Access-Control-Allow-Credentials"] = "true"
                
            # Unhandled errors outside of expected fallback handling
            return JSONResponse(
                status_code=500,
                content={"detail": "Internal server error during rate limit check."},
                headers=headers
            )
            
        # 4. Continue pipeline
        return await call_next(request)

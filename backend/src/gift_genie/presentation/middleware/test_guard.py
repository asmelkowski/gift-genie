"""Defense-in-depth guard for test-administration endpoints.

Requests are allowed only when test endpoints are explicitly enabled in an allowlisted
local or test environment. All other configurations return 404.
"""

from typing import Any, Awaitable, Callable

from fastapi import Request, Response
from loguru import logger
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from gift_genie.infrastructure.config.settings import get_settings


class TestGuardMiddleware(BaseHTTPMiddleware):
    """Prevent access to test-only paths unless the route opt-in is effective."""

    async def dispatch(
        self, request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        """Return 404 for test paths unless the explicit opt-in is effective."""
        if request.url.path.startswith("/api/v1/test/"):
            settings = get_settings()

            if not settings.test_endpoints_enabled:
                logger.warning(
                    "Blocked test endpoint access",
                    extra={
                        "environment": settings.ENV,
                        "path": request.url.path,
                        "method": request.method,
                        "client_ip": request.client.host if request.client else "",
                    },
                )
                return JSONResponse(status_code=404, content={"detail": "Not Found"})

            logger.warning(
                "Test endpoint accessed with explicit opt-in",
                extra={
                    "environment": settings.ENV,
                    "path": request.url.path,
                    "method": request.method,
                },
            )

        return await call_next(request)


def setup_test_guard_middleware(app: Any) -> None:
    """Add test guard middleware to the FastAPI application.

    This middleware should be added early in the middleware chain to ensure
    test endpoints are protected before any other processing.

    Args:
        app: The FastAPI application instance
    """
    app.add_middleware(TestGuardMiddleware)

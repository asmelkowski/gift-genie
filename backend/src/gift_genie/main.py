from contextlib import asynccontextmanager
import sys
from collections.abc import AsyncGenerator
from typing import Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from pydantic import BaseModel
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from gift_genie.infrastructure.config.settings import Settings, get_settings
from gift_genie.infrastructure.database.session import close_db, get_async_session
from gift_genie.infrastructure.database.repositories.permissions import (
    PermissionRepositorySqlAlchemy,
)
from gift_genie.infrastructure.database.seeds.permissions_seed import seed_permissions
from gift_genie.infrastructure.logging import get_request_context
from gift_genie.infrastructure.rate_limiting import limiter
from gift_genie.presentation.api.v1 import (
    admin,
    auth,
    draws,
    exclusions,
    groups,
    members,
    test_endpoints,
)
from gift_genie.presentation.api.exception_handlers import setup_exception_handlers
from gift_genie.presentation.middleware import (
    setup_exception_logging_middleware,
    setup_test_guard_middleware,
)

settings = get_settings()


def setup_logging() -> None:
    """Configure loguru logging with structured output and request context."""
    # Remove default handler
    logger.remove()

    # Determine log level
    log_level = settings.LOG_LEVEL.upper()

    # Configure handler based on environment
    if settings.ENV == "dev":
        # Development: human-readable format with colors
        logger.add(
            sys.stdout,
            level=log_level,
            format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> | <level>{message}</level>",
            colorize=True,
        )
    else:
        # Production: JSON format for structured logging
        logger.add(
            sys.stdout,
            level=log_level,
            format="{time} | {level} | {name}:{function}:{line} | {message} | {extra}",
            serialize=True,
        )

    # Configure context integration to include request context in all logs
    logger.configure(patcher=lambda record: record["extra"].update(get_request_context()))


# Setup logging early
setup_logging()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    # Startup
    logger.info("Application starting up")
    logger.info("Rate limiting initialized with in-memory storage")

    # Seed permissions on startup (idempotent - safe to run multiple times)
    try:
        logger.info("Seeding permissions...")
        async for session in get_async_session():
            permission_repo = PermissionRepositorySqlAlchemy(session)
            await seed_permissions(permission_repo)
            await session.commit()
            logger.info("Permissions seeding completed successfully")
            break  # Only need one session
    except Exception as e:
        logger.error(f"Failed to seed permissions: {e}")
        # Don't fail startup - permissions might already exist or will be handled later

    yield

    # Shutdown
    logger.info("Application shutting down")
    await close_db()


app = FastAPI(
    title="Gift Genie API",
    description="API for organizing gift exchanges within groups",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    debug=settings.DEBUG,
    lifespan=lifespan,
)

# Add SlowAPI to app state and register exception handler
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore[arg-type]

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Setup test guard middleware (must be before exception logging)
setup_test_guard_middleware(app)

# Setup exception logging middleware
setup_exception_logging_middleware(app)

# Setup exception handlers
setup_exception_handlers(app)


def setup_test_endpoint_routes(application: FastAPI, app_settings: Settings) -> None:
    """Mount test-administration routes only for an explicitly enabled safe environment."""
    if not app_settings.test_endpoints_enabled:
        if app_settings.ENABLE_TEST_ENDPOINTS:
            logger.error(
                "Ignoring test endpoint opt-in for unsafe environment",
                extra={"env": app_settings.ENV},
            )
        return

    application.include_router(test_endpoints.router, prefix="/api/v1")
    logger.warning("Test endpoints explicitly enabled", extra={"env": app_settings.ENV})


# Include routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(groups.router, prefix="/api/v1")
app.include_router(members.router, prefix="/api/v1")
app.include_router(exclusions.router, prefix="/api/v1")
app.include_router(draws.router, prefix="/api/v1")
setup_test_endpoint_routes(app, settings)


class HealthResponse(BaseModel):
    status: Literal["healthy"]


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(status="healthy")

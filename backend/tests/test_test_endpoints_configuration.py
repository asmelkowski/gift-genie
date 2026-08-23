"""Regression tests for fail-closed test-administration route configuration."""

import os
from unittest import mock

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from gift_genie.infrastructure.config.settings import Settings
from gift_genie.main import setup_test_endpoint_routes
from gift_genie.presentation.middleware import test_guard as test_guard_module
from gift_genie.presentation.middleware.test_guard import TestGuardMiddleware as GuardMiddleware

_TEST_USERS_PATH = "/api/v1/test/users"


def _route_is_mounted(app: FastAPI) -> bool:
    return any(getattr(route, "path", None) == _TEST_USERS_PATH for route in app.routes)


@pytest.fixture
def guarded_test_app() -> FastAPI:
    app = FastAPI()
    app.add_api_route(_TEST_USERS_PATH, lambda: {"reachable": True}, methods=["POST"])
    app.add_middleware(GuardMiddleware)
    return app


def test_test_endpoints_are_not_mounted_by_default() -> None:
    with mock.patch.dict(os.environ, {}, clear=True):
        settings = Settings()

    test_app = FastAPI()
    setup_test_endpoint_routes(test_app, settings)

    assert settings.ENABLE_TEST_ENDPOINTS is False
    assert settings.test_endpoints_enabled is False
    assert _route_is_mounted(test_app) is False


def test_test_endpoint_opt_in_requires_explicit_environment() -> None:
    with mock.patch.dict(os.environ, {"ENABLE_TEST_ENDPOINTS": "true"}, clear=True):
        settings = Settings()

    test_app = FastAPI()
    setup_test_endpoint_routes(test_app, settings)

    assert settings.ENV == "dev"
    assert settings.ENABLE_TEST_ENDPOINTS is True
    assert "ENV" not in settings.model_fields_set
    assert settings.test_endpoints_enabled is False
    assert _route_is_mounted(test_app) is False


@pytest.mark.parametrize("environment", ["prod", "production"])
def test_production_environments_ignore_test_endpoint_opt_in(environment: str) -> None:
    settings = Settings(ENV=environment, ENABLE_TEST_ENDPOINTS=True)
    test_app = FastAPI()

    setup_test_endpoint_routes(test_app, settings)

    assert settings.test_endpoints_enabled is False
    assert _route_is_mounted(test_app) is False


@pytest.mark.parametrize("environment", ["", "Production", "ci", "staging", "unknown"])
def test_ambiguous_environments_ignore_test_endpoint_opt_in(environment: str) -> None:
    settings = Settings(ENV=environment, ENABLE_TEST_ENDPOINTS=True)
    test_app = FastAPI()

    setup_test_endpoint_routes(test_app, settings)

    assert settings.test_endpoints_enabled is False
    assert _route_is_mounted(test_app) is False


@pytest.mark.parametrize("environment", ["dev", "e2e", "local", "test"])
def test_explicit_opt_in_mounts_routes_only_in_allowlisted_environments(environment: str) -> None:
    settings = Settings(ENV=environment, ENABLE_TEST_ENDPOINTS=True)
    test_app = FastAPI()

    setup_test_endpoint_routes(test_app, settings)

    assert settings.test_endpoints_enabled is True
    assert _route_is_mounted(test_app) is True


def test_guard_returns_not_found_with_default_settings(
    guarded_test_app: FastAPI, monkeypatch: pytest.MonkeyPatch
) -> None:
    with mock.patch.dict(os.environ, {}, clear=True):
        settings = Settings()

    monkeypatch.setattr(test_guard_module, "get_settings", lambda: settings)

    with TestClient(guarded_test_app) as client:
        response = client.post(_TEST_USERS_PATH)

    assert _route_is_mounted(guarded_test_app) is True
    assert response.status_code == 404
    assert response.json() == {"detail": "Not Found"}


def test_guard_returns_not_found_for_unsafe_environment(
    guarded_test_app: FastAPI, monkeypatch: pytest.MonkeyPatch
) -> None:
    settings = Settings(ENV="production", ENABLE_TEST_ENDPOINTS=True)
    monkeypatch.setattr(test_guard_module, "get_settings", lambda: settings)

    with TestClient(guarded_test_app) as client:
        response = client.post(_TEST_USERS_PATH)

    assert _route_is_mounted(guarded_test_app) is True
    assert response.status_code == 404
    assert response.json() == {"detail": "Not Found"}

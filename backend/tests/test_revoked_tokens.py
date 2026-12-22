import base64
import hashlib
import hmac
import json
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core import auth as core_auth  # noqa: E402
from app.core import database as core_db  # noqa: E402
from app.main import create_app  # noqa: E402
from tests.test_mongo_and_google_auth import _FakeDB  # noqa: E402


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _make_legacy_session_token(user_id: str, secret: str, *, exp_offset: int = 3600) -> str:
    """Create a pre-S-02 LUMEN session token WITHOUT a jti claim."""
    now = int(time.time())
    header = _b64(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    payload = _b64(
        json.dumps(
            {
                "sub": user_id,
                "iss": "lumen-api",
                "aud": "lumen-student",
                "iat": now,
                "exp": now + exp_offset,
            },
            separators=(",", ":"),
        ).encode()
    )
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = _b64(hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest())
    return f"{header}.{payload}.{sig}"


@pytest.mark.anyio
async def test_revoked_tokens_indexes_include_unique_jti_and_ttl():
    fake_db = _FakeDB()
    await core_db.ensure_indexes(fake_db)
    indexes = fake_db.collections["revoked_tokens"].indexes
    assert any(keys == [("jti", 1)] and kwargs.get("unique") is True for keys, kwargs in indexes)
    assert any(
        keys == [("expires_at", 1)] and kwargs.get("expireAfterSeconds") == 0
        for keys, kwargs in indexes
    )


def test_persistent_revocation_survives_restart_and_multiple_workers(monkeypatch):
    shared_db = _FakeDB()

    async def fake_get_db():
        return shared_db

    monkeypatch.setattr(core_db.db_manager, "get_db", fake_get_db)
    monkeypatch.setenv("LUMEN_AUTH_SECRET", "test-s02-session-secret-abcdef")

    token = core_auth.create_session_token(user_id="usr_alice", email="alice@example.edu", display_name="Alice")
    student = core_auth.verify_jwt_token(token)
    assert student is not None
    assert student.jti is not None and len(student.jti) == 32

    worker1 = TestClient(create_app())
    worker2 = TestClient(create_app())

    # Authenticated request succeeds across both workers before logout
    assert worker1.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200
    assert worker2.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200

    # Logout on worker1 persists revocation keyed by jti (never raw token)
    res1 = worker1.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert res1.status_code == 204
    docs = shared_db["revoked_tokens"].docs
    assert len(docs) == 1
    assert docs[0]["jti"] == student.jti
    assert token not in json.dumps(docs, default=str)

    # Duplicate logout is idempotent
    res2 = worker1.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert res2.status_code == 204
    assert len(shared_db["revoked_tokens"].docs) == 1

    # Revoked token is rejected on worker2 AND after simulated restart (new app instance)
    assert worker2.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401
    restarted_app = TestClient(create_app())
    assert restarted_app.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_legacy_token_without_jti_revokes_via_sha256_hash(monkeypatch):
    shared_db = _FakeDB()

    async def fake_get_db():
        return shared_db

    monkeypatch.setattr(core_db.db_manager, "get_db", fake_get_db)
    secret = "test-s02-legacy-secret-123456"
    monkeypatch.setenv("LUMEN_AUTH_SECRET", secret)

    legacy = _make_legacy_session_token("usr_legacy", secret)
    app = TestClient(create_app())

    assert app.get("/api/auth/me", headers={"Authorization": f"Bearer {legacy}"}).status_code == 200
    assert app.post("/api/auth/logout", headers={"Authorization": f"Bearer {legacy}"}).status_code == 204

    docs = shared_db["revoked_tokens"].docs
    assert len(docs) == 1
    assert docs[0]["jti"] == hashlib.sha256(legacy.encode("utf-8")).hexdigest()
    assert legacy not in json.dumps(docs, default=str)
    assert app.get("/api/auth/me", headers={"Authorization": f"Bearer {legacy}"}).status_code == 401


def test_expired_token_and_expired_revocation_record(monkeypatch):
    shared_db = _FakeDB()

    async def fake_get_db():
        return shared_db

    monkeypatch.setattr(core_db.db_manager, "get_db", fake_get_db)
    secret = "test-s02-expiry-secret-123456"
    monkeypatch.setenv("LUMEN_AUTH_SECRET", secret)

    expired_token = _make_legacy_session_token("usr_exp", secret, exp_offset=-60)
    app = TestClient(create_app())
    assert app.get("/api/auth/me", headers={"Authorization": f"Bearer {expired_token}"}).status_code == 401

    # Expired revocation record already past expires_at is not treated as active
    past_jti = "expired-jti-check"
    shared_db["revoked_tokens"].docs.append(
        {"jti": past_jti, "expires_at": datetime.now(timezone.utc) - timedelta(seconds=10)}
    )
    import asyncio
    assert asyncio.run(core_auth.is_token_jti_revoked_persistent(past_jti)) is False


def test_mongodb_unavailable_fails_closed_with_503(monkeypatch):
    async def broken_get_db():
        raise core_db.DatabaseUnavailableError("MongoDB unreachable")

    monkeypatch.setattr(core_db.db_manager, "get_db", broken_get_db)
    monkeypatch.setenv("LUMEN_AUTH_SECRET", "test-s02-down-secret-123456")

    token = core_auth.create_session_token(user_id="usr_alice")
    app = TestClient(create_app())

    # Never silently accept an unverifiable token on protected endpoints or logout
    assert app.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 503
    assert app.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"}).status_code == 503

# SPDX-License-Identifier: Apache-2.0
import httpx
from fastapi.testclient import TestClient

from app.main import create_app
from app.services.ai_teaching_service import GeminiTeachingProvider
from app.services.simulation_service import run_simulation

_FORBIDDEN_FRAGMENTS = (
    "that gate",
    "at core,",
    "operation '",
    "fa-or1",
    "fa-xor1",
    "fa-and1",
    "fa-and2",
    "and1",
    "and2",
    "cout=",
    "sum=",
)

_FALSE_COMPLETION_CLAIMS = (
    "i opened",
    "i have opened",
    "i ran",
    "i have run",
    "i executed",
    "i highlighted",
    "i switched",
)


def _assert_clean_fallback(data: dict, expected_outputs: dict) -> None:
    assert data["source"] == "deterministic-fallback"
    assert data["verifiedFacts"]["outputs"] == expected_outputs
    display = data["displayText"].lower()
    spoken = data["spokenScript"].lower()
    for text in (display, spoken):
        assert "{" not in text and "}" not in text
        for bad in _FORBIDDEN_FRAGMENTS:
            assert bad not in text, f"Forbidden fragment {bad!r} found in: {text}"
        for claim in _FALSE_COMPLETION_CLAIMS:
            assert claim not in text, f"False completion claim {claim!r} found in: {text}"


def test_tutor_fallback_on_gemini_unavailable(monkeypatch):
    monkeypatch.setenv("LUMEN_AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-for-fallback")

    def boom(self, payload):
        raise httpx.ConnectError("network down")

    monkeypatch.setattr(GeminiTeachingProvider, "generate_explanation", boom)
    client = TestClient(create_app())
    sim = run_simulation("full-adder", {"a": 1, "b": 1, "cin": 0})
    resp = client.post(
        "/api/tutor/turn",
        json={
            "surface": "study",
            "mode": "ask",
            "circuitId": "full-adder",
            "inputs": {"a": 1, "b": 1, "cin": 0},
            "question": "Why is carry out 1?",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    _assert_clean_fallback(data, sim["outputs"])
    assert "unavailable" in data["displayText"].lower()
    assert "sum is 0" in data["displayText"].lower()
    assert "carry-out is 1" in data["displayText"].lower()


def test_tutor_fallback_on_gemini_timeout(monkeypatch):
    monkeypatch.setenv("LUMEN_AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-for-timeout")

    def timeout(self, payload):
        raise httpx.ReadTimeout("timed out")

    monkeypatch.setattr(GeminiTeachingProvider, "generate_explanation", timeout)
    client = TestClient(create_app())
    sim = run_simulation("full-adder", {"a": 0, "b": 1, "cin": 1})
    resp = client.post(
        "/api/tutor/turn",
        json={
            "surface": "study",
            "mode": "ask",
            "circuitId": "full-adder",
            "inputs": {"a": 0, "b": 1, "cin": 1},
            "question": "Explain this output",
        },
    )
    assert resp.status_code == 200
    _assert_clean_fallback(resp.json(), sim["outputs"])


def test_tutor_fallback_on_gemini_rate_limit(monkeypatch):
    monkeypatch.setenv("LUMEN_AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-for-ratelimit")

    def rate_limited(self, payload):
        req = httpx.Request("POST", "https://example.invalid")
        res = httpx.Response(429, request=req)
        raise httpx.HTTPStatusError("429", request=req, response=res)

    monkeypatch.setattr(GeminiTeachingProvider, "generate_explanation", rate_limited)
    client = TestClient(create_app())
    sim = run_simulation("mux-4to1", {"d0": 1, "d1": 0, "d2": 1, "d3": 0, "s0": 0, "s1": 1})
    resp = client.post(
        "/api/tutor/turn",
        json={
            "surface": "study",
            "mode": "ask",
            "circuitId": "mux-4to1",
            "inputs": {"d0": 1, "d1": 0, "d2": 1, "d3": 0, "s0": 0, "s1": 1},
            "question": "Why is Y 1?",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    _assert_clean_fallback(data, sim["outputs"])
    assert "rate limit" in (data["fallbackReason"] or "").lower()


def test_tutor_fallback_on_invalid_gemini_response(monkeypatch):
    monkeypatch.setenv("LUMEN_AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-for-invalid")

    def bad_response(self, payload):
        return {"explanation": "incomplete only"}

    monkeypatch.setattr(GeminiTeachingProvider, "generate_explanation", bad_response)
    client = TestClient(create_app())
    sim = run_simulation("full-subtractor", {"a": 0, "b": 1, "bin": 0})
    resp = client.post(
        "/api/tutor/turn",
        json={
            "surface": "study",
            "mode": "ask",
            "circuitId": "full-subtractor",
            "inputs": {"a": 0, "b": 1, "bin": 0},
            "question": "Why is borrow out 1?",
        },
    )
    assert resp.status_code == 200
    _assert_clean_fallback(resp.json(), sim["outputs"])


def test_tutor_offline_unknown_question_is_honest_and_offers_step_mode(monkeypatch):
    monkeypatch.setenv("LUMEN_AI_PROVIDER", "none")
    client = TestClient(create_app())
    sim = run_simulation("full-adder", {"a": 1, "b": 0, "cin": 0})
    resp = client.post(
        "/api/tutor/turn",
        json={
            "surface": "study",
            "mode": "ask",
            "circuitId": "full-adder",
            "inputs": {"a": 1, "b": 0, "cin": 0},
            "question": "Explain quantum teleportation in detail",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    _assert_clean_fallback(data, sim["outputs"])
    assert "cannot answer that question offline" in data["displayText"].lower()
    assert "step mode" in data["displayText"].lower()
    assert any(a["type"] == "highlightStep" for a in data["actions"])


def test_tutor_offline_recognized_intents_offer_safe_actions_without_false_claims(monkeypatch):
    monkeypatch.setenv("LUMEN_AI_PROVIDER", "none")
    client = TestClient(create_app())
    sim = run_simulation("full-adder", {"a": 1, "b": 1, "cin": 0})

    intents = [
        ("Show me the truth table", "openTab", "truth-table"),
        ("Walk me through step by step", "highlightStep", None),
        ("What is the theory formula?", "openTab", "theory"),
        ("Give me a practice challenge", "openTab", "challenges"),
        ("Please re-run the simulation", "run", None),
    ]
    for question, expected_type, expected_tab in intents:
        resp = client.post(
            "/api/tutor/turn",
            json={
                "surface": "study",
                "mode": "ask",
                "circuitId": "full-adder",
                "inputs": {"a": 1, "b": 1, "cin": 0},
                "question": question,
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        _assert_clean_fallback(data, sim["outputs"])
        assert any(a["type"] == expected_type for a in data["actions"]), (question, data["actions"])
        if expected_tab:
            assert any(a.get("payload", {}).get("tab") == expected_tab for a in data["actions"])

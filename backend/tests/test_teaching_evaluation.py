# SPDX-License-Identifier: Apache-2.0
import json
import time
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app
from app.services.rate_limiter import enforce_instructor_rate_limit
from app.services.simulation_service import run_simulation
from app.services.tutor_service import validate_tutor_action

_FORBIDDEN = ("fa-xor1", "fa-xor2", "fa-and1", "fa-and2", "fa-or1", "fs-xor1", "alu-mux-b", "alu-mux-cin", "that gate", "at core,")
_PRAISE = ("great job", "correct!", "well done", "exactly right")


def test_teaching_evaluation_60_questions_ci_offline(monkeypatch):
    monkeypatch.setenv("LUMEN_AI_PROVIDER", "none")
    dataset_path = Path(__file__).parent / "data" / "teaching_eval_v1.json"
    dataset = json.loads(dataset_path.read_text(encoding="utf-8"))

    assert dataset["reviewStatus"] == "pending-human-verification"
    items = dataset["items"]
    assert len(items) == 60

    per_circuit: dict[str, int] = {}
    categories_per_circuit: dict[str, set[str]] = {}
    app = create_app()
    # Avoid exhausting the shared in-memory 30/min limiter during the 60-item offline eval suite
    app.dependency_overrides[enforce_instructor_rate_limit] = lambda: None
    client = TestClient(app)

    for item in items:
        cid = item["circuitId"]
        per_circuit[cid] = per_circuit.get(cid, 0) + 1
        categories_per_circuit.setdefault(cid, set()).add(item["category"])

        # 1. Deterministic ground truth matches dataset
        sim = run_simulation(cid, item["inputs"])
        assert sim["outputs"] == item["expectedOutputs"], item["id"]

        # 2. Evaluate /api/tutor/turn offline fallback
        t0 = time.perf_counter()
        resp = client.post(
            "/api/tutor/turn",
            json={
                "surface": "study",
                "mode": "ask",
                "circuitId": cid,
                "inputs": item["inputs"],
                "question": item["question"],
                "studentAnswer": item["wrongStudentAnswer"],
            },
        )
        elapsed = time.perf_counter() - t0
        assert resp.status_code == 200, (item["id"], resp.status_code)
        assert elapsed < 2.0, (item["id"], elapsed)

        data = resp.json()
        assert data["source"] == "deterministic-fallback"
        assert data["verifiedFacts"]["outputs"] == sim["outputs"], item["id"]
        assert data["teachingContext"]["masteryClaimed"] is False

        # 3. Validate all suggested actions
        for action in data["actions"]:
            assert validate_tutor_action(action, "study") is not None, (item["id"], action)

        # 4. No internal gate IDs, malformed fragments, or false praise on wrong answers
        display_low = data["displayText"].lower()
        spoken_low = data["spokenScript"].lower()
        for text in (display_low, spoken_low):
            assert "{" not in text and "}" not in text
            for tok in _FORBIDDEN:
                assert tok not in text, (item["id"], tok, text)
            for p in _PRAISE:
                assert p not in text, (item["id"], p, text)

    assert len(per_circuit) == 6
    assert all(count == 10 for count in per_circuit.values()), per_circuit
    for cid, cats in categories_per_circuit.items():
        assert cats == {"conceptual", "io", "intermediate", "misconception"}, (cid, cats)

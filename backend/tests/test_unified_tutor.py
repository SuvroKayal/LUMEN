from fastapi.testclient import TestClient

from app.main import create_app
from app.services.tutor_service import validate_tutor_action


def _client():
    return TestClient(create_app())


def test_tutor_turn_study_surface_returns_verified_facts_and_natural_spoken_script():
    client = _client()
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
    for key in ("displayText", "spokenScript", "actions", "followUp", "verifiedFacts", "teachingContext"):
        assert key in data
    assert data["verifiedFacts"]["outputs"] == {"sum": 0, "cout": 1}
    assert data["teachingContext"]["masteryClaimed"] is False
    assert "{" not in data["spokenScript"]
    assert "}" not in data["spokenScript"]
    assert "_" not in data["spokenScript"]
    # All suggested actions must be from the controlled registry
    allowed = {"setInputs", "run", "highlightStep", "openTab", "goToCircuit", "askPrediction", "addComponent", "connect"}
    assert all(a["type"] in allowed for a in data["actions"])


def test_tutor_turn_builder_surface_valid_and_invalid_graph():
    client = _client()
    valid_resp = client.post(
        "/api/tutor/turn",
        json={
            "surface": "builder",
            "mode": "live",
            "circuitName": "Simple XOR",
            "simulationVersion": 2,
            "nodes": [
                {"id": "a", "type": "SWITCH", "label": "A", "x": 0, "y": 0, "config": {"value": 1}},
                {"id": "b", "type": "SWITCH", "label": "B", "x": 0, "y": 80, "config": {"value": 1}},
                {"id": "g", "type": "XOR", "label": "XOR", "x": 120, "y": 40, "config": {}},
                {"id": "p", "type": "PROBE", "label": "Y", "x": 240, "y": 40, "config": {}},
            ],
            "wires": [
                {"id": "w1", "fromNode": "a", "fromPin": "q", "toNode": "g", "toPin": "a"},
                {"id": "w2", "fromNode": "b", "fromPin": "q", "toNode": "g", "toPin": "b"},
                {"id": "w3", "fromNode": "g", "fromPin": "y", "toNode": "p", "toPin": "d"},
            ],
        },
    )
    assert valid_resp.status_code == 200
    data = valid_resp.json()
    assert data["verifiedFacts"]["valid"] is True
    assert data["teachingContext"]["simulationVersion"] == 2
    assert data["verifiedFacts"]["probeOutputs"]

    # Unknown study circuit returns 404
    bad_resp = client.post(
        "/api/tutor/turn",
        json={"surface": "study", "circuitId": "nonexistent-circuit", "inputs": {}},
    )
    assert bad_resp.status_code == 404


def test_tutor_turn_learning_surface_never_claims_unverified_mastery():
    client = _client()
    resp = client.post(
        "/api/tutor/turn",
        json={"surface": "learning", "mode": "summary"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["teachingContext"]["masteryClaimed"] is False
    assert data["verifiedFacts"]["surface"] == "learning"
    assert any(a["type"] == "goToCircuit" for a in data["actions"])


def test_validate_tutor_action_allows_only_controlled_actions():
    assert validate_tutor_action({"type": "setInputs", "payload": {"inputs": {"a": 1}}, "label": "Set A"}, "study") is not None
    assert validate_tutor_action({"type": "run", "payload": {}, "label": "Run"}, "study") is not None
    assert validate_tutor_action({"type": "highlightStep", "payload": {"stepIndex": 0}, "label": "Step"}, "builder") is not None
    assert validate_tutor_action({"type": "openTab", "payload": {"tab": "truth-table"}, "label": "Tab"}, "study") is not None
    assert validate_tutor_action({"type": "goToCircuit", "payload": {"circuitId": "full-adder"}, "label": "Go"}, "learning") is not None
    assert validate_tutor_action({"type": "askPrediction", "payload": {"prompt": "What is Y?"}, "label": "Predict"}, "study") is not None
    assert validate_tutor_action({"type": "addComponent", "payload": {"componentType": "AND"}, "label": "Add AND"}, "builder") is not None
    assert validate_tutor_action(
        {"type": "connect", "payload": {"fromNode": "a", "fromPin": "q", "toNode": "g", "toPin": "a"}, "label": "Wire"},
        "builder",
    ) is not None

    # Disallowed / unsafe / wrong-surface actions must be rejected
    assert validate_tutor_action({"type": "eval", "payload": {"code": "alert(1)"}, "label": "Bad"}, "study") is None
    assert validate_tutor_action({"type": "deleteStudentData", "payload": {}, "label": "Bad"}, "learning") is None
    assert validate_tutor_action({"type": "addComponent", "payload": {"componentType": "AND"}, "label": "Bad"}, "study") is None
    assert validate_tutor_action({"type": "openTab", "payload": {"tab": "truth-table"}, "label": "Bad"}, "builder") is None
    assert validate_tutor_action({"type": "goToCircuit", "payload": {"circuitId": "evil-url"}, "label": "Bad"}, "study") is None
    assert validate_tutor_action({"type": "openTab", "payload": {"tab": "settings"}, "label": "Bad"}, "study") is None
    assert validate_tutor_action({"type": "addComponent", "payload": {"componentType": "SCRIPT_TAG"}, "label": "Bad"}, "builder") is None

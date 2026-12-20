from fastapi.testclient import TestClient

from app.core.auth import AuthenticatedStudent, require_current_student
from app.main import create_app


def _valid_nodes_and_wires():
    return {
        "nodes": [
            {"id": "a", "type": "SWITCH", "label": "A", "x": 0, "y": 0, "config": {"value": 1}},
            {"id": "b", "type": "SWITCH", "label": "B", "x": 0, "y": 80, "config": {"value": 0}},
            {"id": "g", "type": "XOR", "label": "XOR1", "x": 120, "y": 40, "config": {}},
            {"id": "p", "type": "PROBE", "label": "Y", "x": 240, "y": 40, "config": {}},
        ],
        "wires": [
            {"id": "w1", "fromNode": "a", "fromPin": "q", "toNode": "g", "toPin": "a"},
            {"id": "w2", "fromNode": "b", "fromPin": "q", "toNode": "g", "toPin": "b"},
            {"id": "w3", "fromNode": "g", "fromPin": "y", "toNode": "p", "toPin": "d"},
        ],
    }


def _app_with_student(student_id: str, monkeypatch, db_path: str):
    monkeypatch.setenv("LUMEN_SUBMISSIONS_DB_PATH", db_path)
    app = create_app()
    app.dependency_overrides[require_current_student] = lambda: AuthenticatedStudent(
        student_id=student_id,
        token_hash=f"hash-{student_id}",
    )
    return app


def test_submission_requires_authentication(tmp_path, monkeypatch):
    monkeypatch.setenv("LUMEN_SUBMISSIONS_DB_PATH", str(tmp_path / "subs.db"))
    app = create_app()
    client = TestClient(app)
    resp = client.post(
        "/api/submissions",
        json={"title": "My Circuit", **_valid_nodes_and_wires()},
    )
    assert resp.status_code in (401, 503)


def test_submission_versioning_immutability_and_ownership(tmp_path, monkeypatch):
    db_path = str(tmp_path / "subs.db")
    app_a = _app_with_student("student-a", monkeypatch, db_path)
    client_a = TestClient(app_a)

    # First submission creates v1 with status Submitted
    r1 = client_a.post(
        "/api/submissions",
        json={
            "title": "XOR Demo",
            "explanation": "Initial version",
            "circuitKey": "xor-demo",
            **_valid_nodes_and_wires(),
        },
    )
    assert r1.status_code == 201
    s1 = r1.json()
    assert s1["version"] == 1
    assert s1["status"] == "Submitted"
    assert s1["immutable"] is True
    assert s1["validation"]["valid"] is True

    # Revising creates v2 without overwriting v1
    r2 = client_a.post(
        "/api/submissions",
        json={
            "title": "XOR Demo",
            "explanation": "Revised version",
            "circuitKey": "xor-demo",
            **_valid_nodes_and_wires(),
        },
    )
    assert r2.status_code == 201
    s2 = r2.json()
    assert s2["version"] == 2
    assert s2["id"] != s1["id"]

    # Attempting to modify an already-submitted snapshot fails with 409 Conflict
    patch_resp = client_a.patch(f"/api/submissions/{s1['id']}", json={"explanation": "tamper"})
    assert patch_resp.status_code == 409

    # Ownership isolation: student-b cannot view or modify student-a's submission
    app_b = _app_with_student("student-b", monkeypatch, db_path)
    client_b = TestClient(app_b)
    assert client_b.get("/api/submissions").json() == []
    assert client_b.get(f"/api/submissions/{s1['id']}").status_code == 404
    assert client_b.patch(f"/api/submissions/{s1['id']}").status_code == 404


def test_submission_rejects_invalid_circuit(tmp_path, monkeypatch):
    db_path = str(tmp_path / "subs.db")
    app = _app_with_student("student-a", monkeypatch, db_path)
    client = TestClient(app)

    # Combinational self-cycle (NOT feeding back into itself) must be rejected
    resp = client.post(
        "/api/submissions",
        json={
            "title": "Broken Cycle",
            "nodes": [
                {"id": "n1", "type": "NOT", "label": "N1", "x": 0, "y": 0, "config": {}},
            ],
            "wires": [
                {"id": "w1", "fromNode": "n1", "fromPin": "y", "toNode": "n1", "toPin": "a"},
            ],
        },
    )
    assert resp.status_code == 422
    assert "invalid circuit" in resp.json()["detail"]["message"].lower()

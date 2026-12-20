# SPDX-License-Identifier: Apache-2.0
import json
from pathlib import Path

from app.services.simulation_service import run_simulation
from app.schemas.lessons import LessonDefinition


def test_full_adder_complete_lesson_matches_engine_and_operation_order():
    path = Path(__file__).resolve().parents[2] / "src" / "lessons" / "data" / "full-adder-complete.v1.json"
    raw = json.loads(path.read_text(encoding="utf-8"))
    lesson = LessonDefinition.model_validate(raw)

    assert lesson.reviewStatus == "pending-review"
    assert lesson.circuitId == "full-adder"

    sim1 = run_simulation("full-adder", {"a": 1, "b": 1, "cin": 0})
    assert sim1["outputs"] == {"sum": 0, "cout": 1}
    ops = sim1["operationMap"]
    assert [op["operationId"] for op in ops] == ["fa-xor1", "fa-and1", "fa-xor2", "fa-and2", "fa-or1"]

    # Every highlightStep index in the lesson must point to a real operation step
    for beat in lesson.beats:
        for action in beat.do:
            if action.type == "highlightStep":
                idx = action.payload["stepIndex"]
                assert 0 <= idx < len(ops)

    sim2 = run_simulation("full-adder", {"a": 1, "b": 1, "cin": 1})
    assert sim2["outputs"] == {"sum": 1, "cout": 1}

# SPDX-License-Identifier: Apache-2.0
import json
from pathlib import Path

from app.schemas.lessons import LessonDefinition
from app.services.simulation_service import run_simulation

_LESSON_FILES = [
    "mux-4to1-complete.v1.json",
    "full-adder-complete.v1.json",
    "adder-4bit-complete.v1.json",
    "full-subtractor-complete.v1.json",
    "subtractor-4bit-complete.v1.json",
    "arithmetic-unit-complete.v1.json",
]


def test_all_six_complete_lessons_validate_and_match_deterministic_engine():
    data_dir = Path(__file__).resolve().parents[2] / "src" / "lessons" / "data"
    seen_circuits = set()

    for filename in _LESSON_FILES:
        raw = json.loads((data_dir / filename).read_text(encoding="utf-8"))
        lesson = LessonDefinition.model_validate(raw)
        assert lesson.reviewStatus == "pending-review", filename
        seen_circuits.add(lesson.circuitId)

        sim = run_simulation(lesson.circuitId, lesson.initialInputs)
        ops = sim.get("operationMap") or []
        assert len(ops) > 0, filename

        has_check = False
        for beat in lesson.beats:
            if beat.checkQuestion:
                has_check = True
                assert beat.checkQuestion.correctionMessage, (filename, beat.id)
            for action in beat.do:
                if action.type == "setInputs":
                    run_simulation(lesson.circuitId, action.payload["inputs"])
                elif action.type == "highlightStep":
                    idx = action.payload["stepIndex"]
                    assert 0 <= idx < len(ops), (filename, beat.id, idx, len(ops))

        assert has_check, f"{filename} must include at least one checkQuestion"

    assert seen_circuits == {
        "mux-4to1",
        "full-adder",
        "adder-4bit",
        "full-subtractor",
        "subtractor-4bit",
        "arithmetic-unit",
    }

# SPDX-License-Identifier: Apache-2.0
import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from app.schemas.lessons import LessonDefinition


def _fixture_path() -> Path:
    return Path(__file__).resolve().parents[2] / "src" / "lessons" / "data" / "full-adder-basics.v1.json"


def test_representative_lesson_fixture_passes_pydantic_schema():
    raw = json.loads(_fixture_path().read_text(encoding="utf-8"))
    lesson = LessonDefinition.model_validate(raw)
    assert lesson.lessonId == "full-adder-basics"
    assert lesson.version == "1.0.0"
    assert lesson.circuitId == "full-adder"
    assert lesson.audio_cache_key("intro") == "full-adder-basics@1.0.0:intro"


def test_lesson_schema_rejects_hardcoded_outputs_and_invalid_actions():
    raw = json.loads(_fixture_path().read_text(encoding="utf-8"))

    with_outputs = {**raw, "outputs": {"sum": 0, "cout": 1}}
    with pytest.raises(ValidationError):
        LessonDefinition.model_validate(with_outputs)

    bad_circuit = {**raw, "circuitId": "unknown-circuit"}
    with pytest.raises(ValidationError):
        LessonDefinition.model_validate(bad_circuit)

    dup_beats = {
        **raw,
        "beats": [
            {"id": "dup", "say": "First beat explanation."},
            {"id": "dup", "say": "Second beat explanation."},
        ],
    }
    with pytest.raises(ValidationError):
        LessonDefinition.model_validate(dup_beats)

    builder_action = {
        **raw,
        "beats": [
            {
                "id": "invalid-action",
                "say": "Attempting a builder action on a study lesson.",
                "do": [{"type": "addComponent", "payload": {"componentType": "AND"}, "label": "Add"}],
            }
        ],
    }
    with pytest.raises(ValidationError):
        LessonDefinition.model_validate(builder_action)

# SPDX-License-Identifier: Apache-2.0
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.tutor import ALLOWED_CIRCUIT_IDS, TutorAction
from app.services.tutor_service import validate_tutor_action


class LessonPause(BaseModel):
    model_config = ConfigDict(extra="forbid")

    mode: Literal["after-speech", "wait-for-student", "none"] = "after-speech"
    ms: int = Field(default=0, ge=0, le=30000)


class LessonCheckQuestion(BaseModel):
    model_config = ConfigDict(extra="forbid")

    prompt: str = Field(min_length=3, max_length=300)
    hint: str | None = Field(default=None, max_length=300)
    targetField: str | None = Field(default=None, max_length=32)
    correctionMessage: str | None = Field(default=None, max_length=400)


class LessonBeat(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(pattern=r"^[a-z0-9][a-z0-9-]*$", max_length=64)
    say: str = Field(min_length=5, max_length=1200)
    do: list[TutorAction] = Field(default_factory=list)
    pause: LessonPause | None = None
    checkQuestion: LessonCheckQuestion | None = None
    factRefs: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_actions_against_registry(self) -> "LessonBeat":
        for idx, action in enumerate(self.do):
            validated = validate_tutor_action(action.model_dump(), surface="study")
            if validated is None:
                raise ValueError(f"Beat '{self.id}' action[{idx}] ('{action.type}') is not allowed on study circuits.")
        return self


class LessonDefinition(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lessonId: str = Field(pattern=r"^[a-z0-9][a-z0-9-]*$", max_length=80)
    version: str = Field(pattern=r"^\d+\.\d+\.\d+$")
    title: str = Field(min_length=2, max_length=120)
    circuitId: str
    description: str = Field(min_length=5, max_length=500)
    initialInputs: dict[str, Any]
    reviewStatus: Literal["pending-review", "approved"] = "pending-review"
    beats: list[LessonBeat] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_circuit_and_unique_beats(self) -> "LessonDefinition":
        if self.circuitId not in ALLOWED_CIRCUIT_IDS:
            raise ValueError(f"Unsupported circuitId '{self.circuitId}'.")
        seen: set[str] = set()
        for beat in self.beats:
            if beat.id in seen:
                raise ValueError(f"Duplicate beat id '{beat.id}'.")
            seen.add(beat.id)
        return self

    def audio_cache_key(self, beat_id: str) -> str:
        return f"{self.lessonId}@{self.version}:{beat_id}"

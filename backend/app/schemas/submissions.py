from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

SubmissionStatus = Literal[
    "Draft",
    "Submitted",
    "Under Review",
    "Approved",
    "Changes Requested",
    "Rejected",
]


class CircuitSubmissionCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=2, max_length=120)
    explanation: str = Field(default="", max_length=1000)
    circuitKey: str | None = Field(default=None, max_length=80)
    nodes: list[dict[str, Any]] = Field(min_length=1, max_length=200)
    wires: list[dict[str, Any]] = Field(default_factory=list, max_length=400)
    inputs: dict[str, Any] = Field(default_factory=dict)
    sequentialState: dict[str, dict[str, Any]] = Field(default_factory=dict)


class CircuitSubmissionResponse(BaseModel):
    id: int
    version: int
    circuitKey: str
    title: str
    explanation: str
    status: SubmissionStatus
    snapshot: dict[str, Any]
    validation: dict[str, Any]
    createdAt: str
    immutable: bool = True
    reviewNotice: str = (
        "Submission recorded. No automatic approval is applied; review requires an authorized reviewer interface."
    )

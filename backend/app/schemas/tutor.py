from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.instructor import ConversationTurn

ALLOWED_ACTION_TYPES = (
    "setInputs",
    "run",
    "highlightStep",
    "openTab",
    "goToCircuit",
    "askPrediction",
    "addComponent",
    "connect",
)

TutorActionType = Literal[
    "setInputs",
    "run",
    "highlightStep",
    "openTab",
    "goToCircuit",
    "askPrediction",
    "addComponent",
    "connect",
]

ALLOWED_TABS = ("theory", "truth-table", "challenges")
ALLOWED_CIRCUIT_IDS = (
    "mux-4to1",
    "full-adder",
    "adder-4bit",
    "full-subtractor",
    "subtractor-4bit",
    "arithmetic-unit",
)
ALLOWED_BUILDER_COMPONENT_TYPES = (
    "SWITCH",
    "CONST_0",
    "CONST_1",
    "CLOCK",
    "PROBE",
    "AND",
    "OR",
    "NOT",
    "NAND",
    "NOR",
    "XOR",
    "XNOR",
    "MUX_4_1",
    "HALF_ADDER",
    "FULL_ADDER",
    "HALF_SUBTRACTOR",
    "FULL_SUBTRACTOR",
    "D_FF",
    "JK_FF",
    "SR_FF",
    "T_FF",
    "SR_LATCH",
)


class TutorAction(BaseModel):
    model_config = ConfigDict(extra="forbid")

    type: TutorActionType
    payload: dict[str, Any] = Field(default_factory=dict)
    label: str = Field(min_length=1, max_length=100)
    reason: str = Field(default="", max_length=240)


class TutorTurnRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    surface: Literal["study", "builder", "learning"]
    mode: Literal["live", "step", "ask", "prediction", "summary"] = "ask"
    circuitId: str | None = Field(default=None, max_length=64)
    circuitName: str | None = Field(default=None, max_length=120)
    inputs: dict[str, Any] = Field(default_factory=dict)
    nodes: list[dict[str, Any]] = Field(default_factory=list, max_length=200)
    wires: list[dict[str, Any]] = Field(default_factory=list, max_length=400)
    sequentialState: dict[str, dict[str, Any]] = Field(default_factory=dict)
    simulationVersion: int | None = Field(default=None, ge=1)
    selectedOperationId: str | None = Field(default=None, max_length=64)
    stepIndex: int | None = Field(default=None, ge=0)
    question: str | None = Field(default=None, max_length=400)
    studentAnswer: str | None = Field(default=None, max_length=120)
    level: Literal["standard", "simplified", "technical"] = "standard"
    history: list[ConversationTurn] = Field(default_factory=list, max_length=10)


class TutorTurnResponse(BaseModel):
    displayText: str
    spokenScript: str
    actions: list[TutorAction] = Field(default_factory=list)
    followUp: str
    verifiedFacts: dict[str, Any] = Field(default_factory=dict)
    teachingContext: dict[str, Any] = Field(default_factory=dict)
    source: Literal["ai", "deterministic-fallback"]
    provider: str
    fallbackReason: str | None = None
    personalized: bool = False

# SPDX-License-Identifier: Apache-2.0
import re
from typing import Any

from app.circuits.graph_engine import simulate_circuit_graph
from app.circuits.registry import CIRCUIT_BY_ID
from app.core.config import get_mongo_settings
from app.core.database import DatabaseUnavailableError, db_manager
from app.schemas.tutor import (
    ALLOWED_ACTION_TYPES,
    ALLOWED_BUILDER_COMPONENT_TYPES,
    ALLOWED_CIRCUIT_IDS,
    ALLOWED_TABS,
    TutorAction,
    TutorTurnRequest,
    TutorTurnResponse,
)
from app.services.adaptive_foundation import build_adaptive_teacher_context
from app.services.ai_teaching_service import explain_operation_with_ai
from app.services.learning_store import LearningStoreError, get_learning_store
from app.services.mongo_repository import mongo_repo
from app.services.simulation_service import run_simulation


def _to_spoken_script(text: str) -> str:
    """Convert display text into a cleaner, natural spoken script without raw IDs, JSON, or underscores."""
    cleaned = re.sub(r"[{}[\]]", "", str(text or ""))
    cleaned = re.sub(r"\b[a-z]+-[a-z0-9-]+\b", "that gate", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\b([a-zA-Z]+)_([a-zA-Z0-9_]+)\b", r"\1 \2", cleaned)
    cleaned = re.sub(r"([a-zA-Z0-9]+)\s*=\s*([a-zA-Z0-9]+)", r"\1 is \2", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned or "Let's walk through this circuit together."


def validate_tutor_action(raw: dict[str, Any], surface: str) -> TutorAction | None:
    """Strictly validate a proposed tutor action against the allowed registry and current surface."""
    if not isinstance(raw, dict):
        return None
    action_type = raw.get("type")
    if action_type not in ALLOWED_ACTION_TYPES:
        return None

    payload = raw.get("payload") if isinstance(raw.get("payload"), dict) else {}
    label = str(raw.get("label") or action_type).strip()[:100]
    reason = str(raw.get("reason") or "").strip()[:240]

    # Surface compatibility and payload validation
    if action_type == "setInputs":
        if surface != "study" or not isinstance(payload.get("inputs"), dict):
            return None
        clean_inputs: dict[str, Any] = {}
        for k, v in payload["inputs"].items():
            if not isinstance(k, str) or len(k) > 24:
                return None
            if isinstance(v, bool) or not isinstance(v, (int, str)):
                return None
            clean_inputs[k] = v
        payload = {"inputs": clean_inputs}

    elif action_type == "run":
        if surface not in ("study", "builder"):
            return None
        payload = {"reason": str(payload.get("reason") or "")[:120]} if payload.get("reason") else {}

    elif action_type == "highlightStep":
        if surface not in ("study", "builder"):
            return None
        step_idx = payload.get("stepIndex")
        op_id = payload.get("operationId")
        if step_idx is not None:
            if isinstance(step_idx, bool) or not isinstance(step_idx, int) or step_idx < 0:
                return None
            payload = {"stepIndex": step_idx}
        elif isinstance(op_id, str) and 1 <= len(op_id) <= 64:
            payload = {"operationId": op_id}
        else:
            return None

    elif action_type == "openTab":
        if surface != "study":
            return None
        tab = payload.get("tab")
        if tab not in ALLOWED_TABS:
            return None
        payload = {"tab": tab}

    elif action_type == "goToCircuit":
        cid = payload.get("circuitId")
        if cid not in ALLOWED_CIRCUIT_IDS:
            return None
        payload = {"circuitId": cid}

    elif action_type == "askPrediction":
        prompt = str(payload.get("prompt") or "").strip()[:240]
        if not prompt:
            return None
        clean_p: dict[str, Any] = {"prompt": prompt}
        if isinstance(payload.get("targetPin"), str) and payload["targetPin"].strip():
            clean_p["targetPin"] = payload["targetPin"].strip()[:32]
        payload = clean_p

    elif action_type == "addComponent":
        if surface != "builder":
            return None
        comp_type = str(payload.get("componentType") or "").strip()
        if comp_type not in ALLOWED_BUILDER_COMPONENT_TYPES:
            return None
        clean_c: dict[str, Any] = {"componentType": comp_type}
        if isinstance(payload.get("label"), str) and payload["label"].strip():
            clean_c["label"] = payload["label"].strip()[:24]
        for coord in ("x", "y"):
            val = payload.get(coord)
            if isinstance(val, int) and not isinstance(val, bool) and 0 <= val <= 2000:
                clean_c[coord] = val
        payload = clean_c

    elif action_type == "connect":
        if surface != "builder":
            return None
        required = ("fromNode", "fromPin", "toNode", "toPin")
        clean_w: dict[str, Any] = {}
        for key in required:
            val = payload.get(key)
            if not isinstance(val, str) or not (1 <= len(val.strip()) <= 64):
                return None
            clean_w[key] = val.strip()
        payload = clean_w

    return TutorAction(type=action_type, payload=payload, label=label, reason=reason)


def _suggest_safe_actions(
    payload: TutorTurnRequest,
    verified_facts: dict[str, Any],
    follow_up: str,
    weak_concepts: list[str],
) -> list[TutorAction]:
    candidates: list[dict[str, Any]] = []

    if payload.surface == "study" and payload.circuitId in ALLOWED_CIRCUIT_IDS:
        op_map = verified_facts.get("operationMap") or []
        if payload.mode == "step" and op_map:
            next_idx = (payload.stepIndex + 1) if payload.stepIndex is not None else 0
            if next_idx < len(op_map):
                candidates.append(
                    {
                        "type": "highlightStep",
                        "payload": {"stepIndex": next_idx},
                        "label": f"Highlight step {next_idx + 1}",
                        "reason": "Inspect the next verified gate operation on the schematic.",
                    }
                )
        elif op_map:
            candidates.append(
                {
                    "type": "highlightStep",
                    "payload": {"stepIndex": 0},
                    "label": "Walk through step 1",
                    "reason": "Trace how the inputs flow through the first stage.",
                }
            )
        candidates.append(
            {
                "type": "openTab",
                "payload": {"tab": "truth-table"},
                "label": "Open Truth Table",
                "reason": "Compare this state against all verified input combinations.",
            }
        )
        if payload.mode == "prediction" or follow_up:
            candidates.append(
                {
                    "type": "askPrediction",
                    "payload": {"prompt": follow_up or "What output do you expect if one input flips?"},
                    "label": "Try a prediction",
                    "reason": "Check your intuition before running the next state.",
                }
            )

    elif payload.surface == "builder":
        trace = verified_facts.get("operationTrace") or []
        if trace:
            next_idx = (payload.stepIndex + 1) if payload.stepIndex is not None else 0
            if next_idx < len(trace):
                candidates.append(
                    {
                        "type": "highlightStep",
                        "payload": {"stepIndex": next_idx},
                        "label": f"Highlight step {next_idx + 1}",
                        "reason": "Inspect the next evaluated component in the circuit.",
                    }
                )
        candidates.append(
            {
                "type": "run",
                "payload": {"reason": "Verify latest outputs"},
                "label": "Re-run simulation",
                "reason": "Confirm deterministic probe outputs.",
            }
        )

    elif payload.surface == "learning":
        target = "full-adder"
        for cid in ALLOWED_CIRCUIT_IDS:
            if any(cid in wc for wc in weak_concepts):
                target = cid
                break
        candidates.append(
            {
                "type": "goToCircuit",
                "payload": {"circuitId": target},
                "label": f"Practice {CIRCUIT_BY_ID[target]['name']}",
                "reason": "Recommended based on your recorded learning context.",
            }
        )

    validated: list[TutorAction] = []
    for raw in candidates:
        action = validate_tutor_action(raw, payload.surface)
        if action is not None:
            validated.append(action)
    return validated


async def _load_adaptive_context(student_id: str | None) -> tuple[dict[str, Any] | None, bool]:
    if not student_id:
        return None, False
    try:
        if get_mongo_settings().uri or db_manager.is_connected:
            profile = await mongo_repo.get_student_profile(student_id)
            return {
                "weakConcepts": [w["conceptKey"] for w in profile.get("weakConcepts", [])],
                "repeatedMistakes": [
                    m["misconceptionCode"]
                    for m in profile.get("repeatedMistakes", [])
                    if m.get("count", 1) >= 2
                ],
                "insufficientData": [],
            }, True
        store = get_learning_store()
        raw_ctx = build_adaptive_teacher_context(student_id, store)
        return {
            "weakConcepts": [w["conceptKey"] for w in raw_ctx.get("weakConcepts", [])],
            "repeatedMistakes": [m["misconceptionCode"] for m in raw_ctx.get("repeatedMistakes", [])],
            "insufficientData": [i["conceptKey"] for i in raw_ctx.get("insufficientDataConcepts", [])],
        }, True
    except (LearningStoreError, DatabaseUnavailableError):
        return None, False


async def run_tutor_turn(payload: TutorTurnRequest, student_id: str | None) -> TutorTurnResponse:
    adaptive_ctx, personalized = await _load_adaptive_context(student_id)
    weak_concepts = (adaptive_ctx or {}).get("weakConcepts", [])
    repeated_mistakes = (adaptive_ctx or {}).get("repeatedMistakes", [])
    recommendations: list[str] = []

    if repeated_mistakes:
        recommendations.append(
            f"Review recurring pattern: {', '.join(repeated_mistakes[:2])}."
        )
    elif weak_concepts:
        recommendations.append(
            f"Practice {weak_concepts[0]} before advancing."
        )

    verified_facts: dict[str, Any] = {"surface": payload.surface}
    selected_op: dict[str, Any]
    circuit_id = payload.circuitId or "custom-builder"
    circuit_name = payload.circuitName or "Custom Circuit"

    if payload.surface == "study":
        if not payload.circuitId or payload.circuitId not in CIRCUIT_BY_ID:
            raise ValueError(f"Unknown study circuit '{payload.circuitId}'.")
        circuit = CIRCUIT_BY_ID[payload.circuitId]
        circuit_id = payload.circuitId
        circuit_name = circuit["name"]

        # Deterministic circuit engine is the sole authority.
        sim = run_simulation(payload.circuitId, payload.inputs)
        op_map = sim.get("operationMap") or []
        if payload.selectedOperationId:
            selected_op = next(
                (op for op in op_map if op.get("operationId") == payload.selectedOperationId),
                None,
            ) or (op_map[-1] if op_map else {})
        elif payload.stepIndex is not None and op_map:
            selected_op = op_map[min(payload.stepIndex, len(op_map) - 1)]
        else:
            selected_op = op_map[-1] if op_map else {
                "operationId": f"{circuit_id}-core",
                "stage": "core",
                "gateType": "LOGIC",
                "inputs": sim["inputs"],
                "output": sim["outputs"],
                "expression": circuit["rule"],
            }

        verified_facts = {
            "surface": "study",
            "circuitId": circuit_id,
            "inputs": sim["inputs"],
            "outputs": sim["outputs"],
            "selectedOperation": selected_op,
            "operationCount": len(op_map),
            "operationMap": op_map,
        }

        if student_id:
            try:
                store = get_learning_store()
                store.record_event(
                    student_id=student_id,
                    session_id=None,
                    circuit_id=circuit_id,
                    concept_key=selected_op.get("operationId", circuit_id),
                    event_type="explanation_viewed",
                    question_id=None,
                    is_correct=None,
                    hint_used=False,
                    mistake_code=None,
                    misconception_code=None,
                    context={"question": payload.question, "mode": payload.mode}
                    if payload.question
                    else {"mode": payload.mode},
                )
            except LearningStoreError:
                pass

    elif payload.surface == "builder":
        # Deterministic graph engine is the sole authority.
        sim = simulate_circuit_graph(payload.nodes, payload.wires, payload.sequentialState)
        trace = sim.get("operationTrace") or []
        verified_facts = {
            "surface": "builder",
            "valid": sim["valid"],
            "probeOutputs": sim["probeOutputs"],
            "diagnostics": sim["diagnostics"],
            "operationCount": len(trace),
            "operationTrace": trace,
            "simulationVersion": payload.simulationVersion,
        }
        if not sim["valid"]:
            err = (sim["diagnostics"].get("errors") or ["Invalid circuit structure."])[0]
            display_text = f"Circuit validation error: {err}"
            spoken = _to_spoken_script(display_text)
            follow_up = "Which wire or feedback connection caused the validation error?"
            return TutorTurnResponse(
                displayText=display_text,
                spokenScript=spoken,
                actions=[],
                followUp=follow_up,
                verifiedFacts=verified_facts,
                teachingContext={
                    "surface": "builder",
                    "mode": payload.mode,
                    "level": payload.level,
                    "simulationVersion": payload.simulationVersion,
                    "weakConcepts": weak_concepts,
                    "repeatedMistakes": repeated_mistakes,
                    "recommendations": recommendations,
                    "masteryClaimed": False,
                },
                source="deterministic-fallback",
                provider="deterministic",
                fallbackReason="Circuit graph has validation errors; AI explanation skipped.",
                personalized=personalized,
            )

        active_step = (
            trace[min(payload.stepIndex, len(trace) - 1)]
            if (payload.stepIndex is not None and trace)
            else (trace[-1] if trace else None)
        )
        selected_op = {
            "operationId": active_step["nodeId"] if active_step else "custom-graph",
            "stage": "sequential" if (active_step and active_step.get("sequential")) else "combinational",
            "gateType": active_step["type"] if active_step else "GRAPH",
            "inputs": active_step.get("inputs", {}) if active_step else {},
            "output": active_step.get("outputs", {}) if active_step else {},
            "sequential": bool(active_step and active_step.get("sequential")),
            "expression": (
                f"{active_step['type']} evaluates {active_step.get('inputs', {})} -> {active_step.get('outputs', {})}"
                if active_step
                else "Custom circuit graph"
            ),
        }

    else:
        # Learning session summary / recommendations
        circuit_id = "learning-session"
        circuit_name = "Learning Session"
        selected_op = {
            "operationId": "session-summary",
            "stage": "learning",
            "gateType": "REVIEW",
            "inputs": {"weakConcepts": len(weak_concepts), "repeatedMistakes": len(repeated_mistakes)},
            "output": {"recommendations": len(recommendations)},
            "expression": "Evidence-based learning summary (no unverified mastery claims)",
        }
        verified_facts = {
            "surface": "learning",
            "weakConcepts": weak_concepts,
            "repeatedMistakes": repeated_mistakes,
            "recommendations": recommendations,
            "masteryClaimed": False,
        }

    effective_level = payload.level
    if (
        payload.surface == "study"
        and payload.level == "standard"
        and any(payload.circuitId in wc for wc in weak_concepts if payload.circuitId)
    ):
        effective_level = "simplified"

    explain_payload: dict[str, Any] = {
        "circuitId": circuit_id,
        "circuitName": circuit_name,
        "operation": selected_op,
        "inputs": verified_facts.get("inputs") or selected_op.get("inputs") or {},
        "outputs": verified_facts.get("outputs")
        or verified_facts.get("probeOutputs")
        or selected_op.get("output")
        or {},
        "level": effective_level,
        "personalized": personalized,
    }
    if payload.question:
        explain_payload["question"] = payload.question
    if payload.studentAnswer:
        explain_payload["studentAnswer"] = payload.studentAnswer
    if payload.history:
        explain_payload["history"] = [t.model_dump() for t in payload.history[-6:]]
    if payload.simulationVersion is not None:
        explain_payload["simulationVersion"] = payload.simulationVersion
    if adaptive_ctx:
        explain_payload["adaptiveContext"] = adaptive_ctx

    ai_out = explain_operation_with_ai(explain_payload)
    display_text = ai_out["explanation"]
    if payload.mode == "summary" and recommendations:
        display_text = f"{display_text} Next step: {recommendations[0]}"
    spoken_script = _to_spoken_script(display_text)
    follow_up = ai_out["followUpQuestion"]

    actions = _suggest_safe_actions(payload, verified_facts, follow_up, weak_concepts)

    # Strip large full arrays from response verifiedFacts to keep payload lean
    response_facts = {
        k: v for k, v in verified_facts.items() if k not in ("operationMap", "operationTrace")
    }
    if "operationCount" in verified_facts:
        response_facts["operationCount"] = verified_facts["operationCount"]

    return TutorTurnResponse(
        displayText=display_text,
        spokenScript=spoken_script,
        actions=actions,
        followUp=follow_up,
        verifiedFacts=response_facts,
        teachingContext={
            "surface": payload.surface,
            "mode": payload.mode,
            "level": effective_level,
            "circuitId": payload.circuitId,
            "simulationVersion": payload.simulationVersion,
            "weakConcepts": weak_concepts,
            "repeatedMistakes": repeated_mistakes,
            "recommendations": recommendations,
            "masteryClaimed": False,
        },
        source=ai_out["source"],
        provider=ai_out["provider"],
        fallbackReason=ai_out.get("fallbackReason"),
        personalized=personalized,
    )

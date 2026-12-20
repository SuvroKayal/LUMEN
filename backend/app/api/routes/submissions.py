from fastapi import APIRouter, Depends, HTTPException

from app.circuits.graph_engine import simulate_circuit_graph
from app.core.auth import AuthenticatedStudent, require_current_student
from app.schemas.submissions import CircuitSubmissionCreateRequest, CircuitSubmissionResponse
from app.services.submission_store import (
    SubmissionImmutableError,
    SubmissionStoreError,
    get_submission_store,
)

router = APIRouter(prefix="/submissions", tags=["submissions"])


@router.post("", response_model=CircuitSubmissionResponse, status_code=201)
def create_circuit_submission(
    payload: CircuitSubmissionCreateRequest,
    student: AuthenticatedStudent = Depends(require_current_student),
):
    # Deterministic graph engine validates every submission before persisting.
    sim = simulate_circuit_graph(payload.nodes, payload.wires, payload.sequentialState)
    if not sim.get("valid"):
        errors = sim.get("diagnostics", {}).get("errors") or ["Circuit failed validation."]
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Cannot submit an invalid circuit for review.",
                "errors": errors,
            },
        )

    snapshot = {
        "nodes": payload.nodes,
        "wires": payload.wires,
        "inputs": payload.inputs,
        "sequentialState": payload.sequentialState,
    }
    validation = {
        "valid": True,
        "errors": sim.get("diagnostics", {}).get("errors", []),
        "warnings": sim.get("diagnostics", {}).get("warnings", []),
        "probeOutputs": sim.get("probeOutputs", {}),
    }

    try:
        store = get_submission_store()
        return store.create_submission(
            student_id=student.student_id,
            title=payload.title,
            explanation=payload.explanation,
            circuit_key=payload.circuitKey,
            snapshot=snapshot,
            validation=validation,
        )
    except SubmissionStoreError as exc:
        raise HTTPException(
            status_code=503,
            detail="Submission storage is temporarily unavailable. Please try again later.",
        ) from exc


@router.get("", response_model=list[CircuitSubmissionResponse])
def list_my_submissions(student: AuthenticatedStudent = Depends(require_current_student)):
    try:
        store = get_submission_store()
        return store.list_student_submissions(student.student_id)
    except SubmissionStoreError as exc:
        raise HTTPException(
            status_code=503,
            detail="Submission storage is temporarily unavailable. Please try again later.",
        ) from exc


@router.get("/{submission_id}", response_model=CircuitSubmissionResponse)
def get_my_submission(
    submission_id: int,
    student: AuthenticatedStudent = Depends(require_current_student),
):
    try:
        store = get_submission_store()
        item = store.get_student_submission(student.student_id, submission_id)
    except SubmissionStoreError as exc:
        raise HTTPException(
            status_code=503,
            detail="Submission storage is temporarily unavailable. Please try again later.",
        ) from exc
    if item is None:
        raise HTTPException(status_code=404, detail="Submission not found.")
    return item


@router.patch("/{submission_id}")
def modify_submission_rejected(
    submission_id: int,
    student: AuthenticatedStudent = Depends(require_current_student),
):
    try:
        store = get_submission_store()
        store.reject_modification(student.student_id, submission_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Submission not found.") from exc
    except SubmissionImmutableError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except SubmissionStoreError as exc:
        raise HTTPException(
            status_code=503,
            detail="Submission storage is temporarily unavailable. Please try again later.",
        ) from exc

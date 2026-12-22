from fastapi import APIRouter, Depends, HTTPException, Request

from app.core.auth import extract_verified_student_id_async
from app.schemas.tutor import TutorTurnRequest, TutorTurnResponse
from app.services.rate_limiter import enforce_instructor_rate_limit
from app.services.tutor_service import run_tutor_turn

router = APIRouter(prefix="/tutor", tags=["tutor"])


@router.post(
    "/turn",
    response_model=TutorTurnResponse,
    dependencies=[Depends(enforce_instructor_rate_limit)],
)
async def tutor_turn(payload: TutorTurnRequest, request: Request):
    student_id = await extract_verified_student_id_async(request)
    try:
        return await run_tutor_turn(payload, student_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from ..database import get_db
from ..models import User
from ..schemas import AiQuestionRequest, AiCritiqueRequest
from ..auth import get_current_user
from .plan_router import _get_authorized_plan
from ..ai.provider import get_ai_status, answer_question, generate_plan_critique

router = APIRouter(prefix="/api/ai", tags=["Camada de IA Plugável"])


@router.get("/status")
def ai_status():
    return get_ai_status()


@router.post("/ask")
async def ai_ask(
    payload: AiQuestionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = _get_authorized_plan(payload.plan_id, user, db)
    return await answer_question(plan.company.name, plan.plan_year, plan.stage_data or {}, payload.question)


@router.post("/critique")
async def ai_critique(
    payload: AiCritiqueRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = _get_authorized_plan(payload.plan_id, user, db)
    critique = await generate_plan_critique(plan.company.name, plan.plan_year, plan.stage_data or {})
    plan.ai_critique = critique
    flag_modified(plan, "ai_critique")
    db.commit()
    return critique

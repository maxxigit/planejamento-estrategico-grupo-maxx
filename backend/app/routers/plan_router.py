from copy import deepcopy
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from ..database import get_db
from ..models import User, CompanyMember, StrategicPlan
from ..schemas import StageSaveRequest
from ..auth import get_current_user
from ..engine.calculations import (
    compute_full_plan,
    suggest_scenarios_from_diagnostic,
    BUSINESS_MODELS,
)
from ..engine.consistency import compute_stage_10_analytics
from ..engine.materializer import materialize_plan_facts

router = APIRouter(prefix="/api/plans", tags=["Planejamento Estratégico"])


def _get_authorized_plan(plan_id: int, user: User, db: Session) -> StrategicPlan:
    plan = db.query(StrategicPlan).filter(StrategicPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plano não encontrado.")
    member = (
        db.query(CompanyMember)
        .filter(CompanyMember.user_id == user.id, CompanyMember.company_id == plan.company_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=403, detail="Acesso negado a este plano.")
    return plan


def _serialize_plan(plan: StrategicPlan) -> dict:
    stage_data = plan.stage_data or {}
    computed = compute_full_plan(stage_data)
    stage_10 = compute_stage_10_analytics(stage_data, computed)
    return {
        "id": plan.id,
        "company_id": plan.company_id,
        "company_name": plan.company.name,
        "plan_year": plan.plan_year,
        "base_year": plan.base_year,
        "status": plan.status,
        "completed_stages": sorted(list(set(plan.completed_stages or []))),
        "budget_locked": plan.budget_locked,
        "budget_locked_at": plan.budget_locked_at.isoformat() if plan.budget_locked_at else None,
        "stage_data": stage_data,
        "computed": computed,
        "stage_10_analytics": stage_10,
        "ai_critique": plan.ai_critique,
        "business_models": BUSINESS_MODELS,
    }


@router.get("/{plan_id}")
def get_plan(plan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = _get_authorized_plan(plan_id, user, db)
    return _serialize_plan(plan)


@router.put("/{plan_id}/stages/{stage_num}")
def save_stage(
    plan_id: int,
    stage_num: int,
    payload: StageSaveRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if stage_num < 0 or stage_num > 11:
        raise HTTPException(status_code=400, detail="Etapa inválida (0 a 11).")

    plan = _get_authorized_plan(plan_id, user, db)
    stage_key = f"stage_{stage_num:02d}"
    data = deepcopy(plan.stage_data or {})
    data[stage_key] = payload.data
    plan.stage_data = data
    flag_modified(plan, "stage_data")

    completed = set(plan.completed_stages or [])
    if payload.mark_completed:
        completed.add(stage_num)
        plan.completed_stages = sorted(list(completed))
        flag_modified(plan, "completed_stages")
        if 10 in completed:
            plan.status = "concluido"

    materialize_plan_facts(db, plan, lock_budget=False)
    db.commit()
    db.refresh(plan)
    return _serialize_plan(plan)


@router.post("/{plan_id}/suggest-scenarios")
def suggest_scenarios(plan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = _get_authorized_plan(plan_id, user, db)
    data = deepcopy(plan.stage_data or {})
    suggested = suggest_scenarios_from_diagnostic(data)
    data.setdefault("stage_04", {})["scenarios"] = suggested
    plan.stage_data = data
    flag_modified(plan, "stage_data")
    materialize_plan_facts(db, plan, lock_budget=False)
    db.commit()
    db.refresh(plan)
    return _serialize_plan(plan)


@router.post("/{plan_id}/lock-budget")
def lock_budget(plan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = _get_authorized_plan(plan_id, user, db)
    completed = set(plan.completed_stages or [])
    completed.add(7)
    plan.completed_stages = sorted(list(completed))
    flag_modified(plan, "completed_stages")

    materialize_plan_facts(db, plan, lock_budget=True)
    db.commit()
    db.refresh(plan)
    return _serialize_plan(plan)


@router.post("/{plan_id}/complete-plan")
def complete_plan(plan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = _get_authorized_plan(plan_id, user, db)
    completed = set(plan.completed_stages or [])
    completed.add(10)
    plan.completed_stages = sorted(list(completed))
    plan.status = "concluido"
    flag_modified(plan, "completed_stages")

    materialize_plan_facts(db, plan, lock_budget=False)
    db.commit()
    db.refresh(plan)
    return _serialize_plan(plan)

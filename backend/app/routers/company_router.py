from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, Company, CompanyMember, StrategicPlan
from ..schemas import CompanyCreateRequest, PlanCreateRequest
from ..auth import get_current_user
from ..engine.calculations import default_stage_data
from ..engine.materializer import materialize_plan_facts

router = APIRouter(prefix="/api/companies", tags=["Empresas e Ciclos"])


class CompanyUpdateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    cnpj: str = ""
    business_model: str = "Serviços B2B"


@router.put("/{company_id}")
def update_company(
    company_id: int,
    payload: CompanyUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    member = (
        db.query(CompanyMember)
        .filter(CompanyMember.user_id == user.id, CompanyMember.company_id == company_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=403, detail="Sem acesso a esta empresa.")

    comp = member.company
    comp.name = payload.name.strip()
    comp.cnpj = payload.cnpj.strip()
    comp.business_model = payload.business_model
    db.commit()
    return {"id": comp.id, "name": comp.name, "cnpj": comp.cnpj, "business_model": comp.business_model}


@router.post("")
def create_company(
    payload: CompanyCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    comp = Company(
        name=payload.name.strip(),
        cnpj=payload.cnpj.strip(),
        business_model=payload.business_model,
        is_group_member=payload.is_group_member,
    )
    db.add(comp)
    db.flush()

    db.add(CompanyMember(user_id=user.id, company_id=comp.id, role="owner"))

    plan = StrategicPlan(
        company_id=comp.id,
        plan_year=payload.plan_year,
        base_year=payload.plan_year - 1,
        completed_stages=[],
        stage_data=default_stage_data(comp.name, comp.business_model, payload.plan_year),
    )
    db.add(plan)
    db.flush()
    materialize_plan_facts(db, plan)
    db.commit()

    return {
        "company_id": comp.id,
        "plan_id": plan.id,
        "name": comp.name,
        "plan_year": plan.plan_year,
    }


@router.post("/plans")
def create_plan_year(
    payload: PlanCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    member = (
        db.query(CompanyMember)
        .filter(CompanyMember.user_id == user.id, CompanyMember.company_id == payload.company_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=403, detail="Sem acesso a esta empresa.")

    existing = (
        db.query(StrategicPlan)
        .filter(StrategicPlan.company_id == payload.company_id, StrategicPlan.plan_year == payload.plan_year)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail=f"Já existe um plano para {payload.plan_year}.")

    comp = member.company
    plan = StrategicPlan(
        company_id=comp.id,
        plan_year=payload.plan_year,
        base_year=payload.plan_year - 1,
        completed_stages=[],
        stage_data=default_stage_data(comp.name, comp.business_model, payload.plan_year),
    )
    db.add(plan)
    db.flush()
    materialize_plan_facts(db, plan)
    db.commit()
    return {"plan_id": plan.id, "company_id": comp.id, "plan_year": plan.plan_year}

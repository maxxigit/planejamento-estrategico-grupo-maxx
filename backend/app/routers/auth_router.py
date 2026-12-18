from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, Company, CompanyMember, StrategicPlan
from ..schemas import RegisterRequest, LoginRequest, AuthResponse
from ..auth import hash_password, verify_password, create_access_token, get_current_user
from ..engine.calculations import default_stage_data
from ..engine.materializer import materialize_plan_facts
from ..ai.provider import get_ai_status

router = APIRouter(prefix="/api/auth", tags=["Autenticação"])


@router.post("/register", response_model=AuthResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Este e-mail já está cadastrado.")

    user = User(
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role="admin",
    )
    db.add(user)
    db.flush()

    company = Company(name=payload.company_name.strip(), is_group_member=True)
    db.add(company)
    db.flush()

    db.add(CompanyMember(user_id=user.id, company_id=company.id, role="owner"))

    plan = StrategicPlan(
        company_id=company.id,
        plan_year=payload.plan_year,
        base_year=payload.plan_year - 1,
        completed_stages=[],
        stage_data=default_stage_data(company.name, plan_year=payload.plan_year),
    )
    db.add(plan)
    db.flush()
    materialize_plan_facts(db, plan)

    if payload.second_company_name and payload.second_company_name.strip():
        company2 = Company(name=payload.second_company_name.strip(), is_group_member=True)
        db.add(company2)
        db.flush()
        db.add(CompanyMember(user_id=user.id, company_id=company2.id, role="owner"))
        plan2 = StrategicPlan(
            company_id=company2.id,
            plan_year=payload.plan_year,
            base_year=payload.plan_year - 1,
            completed_stages=[],
            stage_data=default_stage_data(company2.name, plan_year=payload.plan_year),
        )
        db.add(plan2)
        db.flush()
        materialize_plan_facts(db, plan2)

    db.commit()

    token = create_access_token(user.id, user.email)
    return AuthResponse(
        access_token=token,
        user={"id": user.id, "name": user.name, "email": user.email, "role": user.role},
        default_company_id=company.id,
        default_plan_id=plan.id,
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha incorretos.",
        )

    membership = db.query(CompanyMember).filter(CompanyMember.user_id == user.id).first()
    company_id = membership.company_id if membership else None
    plan = (
        db.query(StrategicPlan)
        .filter(StrategicPlan.company_id == company_id)
        .order_by(StrategicPlan.plan_year.desc())
        .first()
        if company_id
        else None
    )

    token = create_access_token(user.id, user.email)
    return AuthResponse(
        access_token=token,
        user={"id": user.id, "name": user.name, "email": user.email, "role": user.role},
        default_company_id=company_id,
        default_plan_id=plan.id if plan else None,
    )


@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    memberships = db.query(CompanyMember).filter(CompanyMember.user_id == user.id).all()
    companies_out = []
    for m in memberships:
        comp = m.company
        plans = (
            db.query(StrategicPlan)
            .filter(StrategicPlan.company_id == comp.id)
            .order_by(StrategicPlan.plan_year.desc())
            .all()
        )
        companies_out.append({
            "id": comp.id,
            "name": comp.name,
            "cnpj": comp.cnpj,
            "business_model": comp.business_model,
            "plans": [
                {
                    "id": p.id,
                    "plan_year": p.plan_year,
                    "base_year": p.base_year,
                    "status": p.status,
                    "completed_count": len(p.completed_stages or []),
                    "budget_locked": p.budget_locked,
                }
                for p in plans
            ],
        })

    return {
        "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role},
        "companies": companies_out,
        "ai": get_ai_status(),
    }

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User
from ..auth import get_current_user
from .plan_router import _get_authorized_plan
from ..engine.exports import generate_excel_workbook, generate_one_page_pdf

router = APIRouter(prefix="/api/plans", tags=["Exportações"])


@router.get("/{plan_id}/export/excel")
def export_excel(plan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = _get_authorized_plan(plan_id, user, db)
    content = generate_excel_workbook(plan.company.name, plan.plan_year, plan.stage_data or {}, blank=False)
    filename = f"Plano_Estrategico_Grupo_Maxx_{plan.plan_year}.xlsx"
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{plan_id}/export/template")
def export_template(plan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = _get_authorized_plan(plan_id, user, db)
    content = generate_excel_workbook(plan.company.name, plan.plan_year, plan.stage_data or {}, blank=True)
    filename = f"Template_Planejamento_Grupo_Maxx_{plan.plan_year}.xlsx"
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{plan_id}/export/pdf")
def export_pdf(plan_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plan = _get_authorized_plan(plan_id, user, db)
    content = generate_one_page_pdf(plan.company.name, plan.plan_year, plan.stage_data or {})
    filename = f"Plano_1_Pagina_Grupo_Maxx_{plan.plan_year}.pdf"
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

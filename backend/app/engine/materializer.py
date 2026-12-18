from __future__ import annotations
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from ..models import (
    StrategicPlan,
    BudgetSnapshot,
    FactBudgetMonthly,
    FactActualMonthly,
    FactGoalIndicator,
    FactOkrItem,
    FactAction5W2H,
    PlanKpiSummary,
)
from .calculations import compute_full_plan, _num
from .consistency import compute_stage_10_analytics

DRE_LINE_META = [
    ("receita_bruta", "Receita bruta", 1),
    ("impostos", "(-) Impostos sobre receita", 2),
    ("custo_variavel", "(-) Custo variável", 3),
    ("margem_contribuicao", "(=) Margem de contribuição", 4),
    ("folha", "(-) Folha e encargos", 5),
    ("novas_contratacoes", "(-) Novas contratações", 6),
    ("pro_labore", "(-) Pró-labore dos sócios", 7),
    ("marketing", "(-) Marketing", 8),
    ("outras_fixas", "(-) Outras despesas fixas", 9),
    ("ebitda", "(=) EBITDA", 10),
    ("depreciacao", "(-) Depreciação", 11),
    ("juros_divida", "(-) Juros da dívida", 12),
    ("lair", "(=) Lucro antes do IR", 13),
    ("ir_csll", "(-) IR/CSLL", 14),
    ("lucro_liquido", "(=) Lucro líquido", 15),
]

CF_LINE_META = [
    ("saldo_inicial", "Saldo inicial", 1),
    ("recebimentos", "(+) Recebimentos de clientes", 2),
    ("fornecedores_cv", "(-) Fornecedores e custo variável", 3),
    ("impostos_caixa", "(-) Impostos (mês seguinte)", 4),
    ("folha_total_caixa", "(-) Folha, contratações e pró-labore", 5),
    ("mkt_fixas_caixa", "(-) Marketing e despesas fixas", 6),
    ("ir_csll_caixa", "(-) IR/CSLL", 7),
    ("parcelas_divida", "(-) Parcelas de dívida", 8),
    ("investimentos", "(-) Investimentos (CAPEX)", 9),
    ("distribuicao_socios", "(-) Distribuição aos sócios", 10),
    ("saldo_final", "(=) Saldo final", 11),
    ("caixa_minimo_seguranca", "Caixa mínimo de segurança", 12),
]


def materialize_plan_facts(db: Session, plan: StrategicPlan, lock_budget: bool = False) -> None:
    """
    Materializa os dados do plano em tabelas fato relacionais para consultas SQL e Power BI.
    """
    stage_data = plan.stage_data or {}
    computed = compute_full_plan(stage_data)
    s10 = compute_stage_10_analytics(stage_data, computed)

    company = plan.company
    company_name = (stage_data.get("stage_00", {}).get("company_name") or company.name).strip()
    if company_name and company.name != company_name:
        company.name = company_name

    # 1. Materialize Budget Snapshot (active draft or locked version)
    active_snap = (
        db.query(BudgetSnapshot)
        .filter(BudgetSnapshot.plan_id == plan.id, BudgetSnapshot.is_active == True)  # noqa: E712
        .order_by(BudgetSnapshot.version.desc())
        .first()
    )

    c7 = computed["stage_07"]
    s7_in = stage_data.get("stage_07", {})

    if lock_budget:
        if active_snap:
            active_snap.is_active = False
        new_version = (active_snap.version + 1) if active_snap else 1
        snap = BudgetSnapshot(
            plan_id=plan.id,
            version=new_version,
            is_active=True,
            tax_rate_pct=c7["tax_rate_plan_pct"],
            contingency_cash_threshold=_num(s7_in.get("contingency_cash_threshold")),
            contingency_plan_text=s7_in.get("contingency_plan", ""),
            locked_at=datetime.now(timezone.utc),
        )
        db.add(snap)
        db.flush()
        plan.budget_locked = True
        plan.budget_locked_at = snap.locked_at
        target_snap = snap
    else:
        if not active_snap:
            active_snap = BudgetSnapshot(
                plan_id=plan.id,
                version=1,
                is_active=True,
                tax_rate_pct=c7["tax_rate_plan_pct"],
                contingency_cash_threshold=_num(s7_in.get("contingency_cash_threshold")),
                contingency_plan_text=s7_in.get("contingency_plan", ""),
            )
            db.add(active_snap)
            db.flush()
        else:
            active_snap.tax_rate_pct = c7["tax_rate_plan_pct"]
            active_snap.contingency_cash_threshold = _num(s7_in.get("contingency_cash_threshold"))
            active_snap.contingency_plan_text = s7_in.get("contingency_plan", "")
        target_snap = active_snap
        db.query(FactBudgetMonthly).filter(FactBudgetMonthly.snapshot_id == target_snap.id).delete()

    budget_rows = []
    for code, label, order in DRE_LINE_META:
        vals = c7["dre"]["months"][code]
        for m in range(1, 13):
            budget_rows.append(
                FactBudgetMonthly(
                    snapshot_id=target_snap.id,
                    plan_id=plan.id,
                    company_id=plan.company_id,
                    plan_year=plan.plan_year,
                    month_num=m,
                    statement_type="DRE",
                    line_code=code,
                    line_label=label,
                    line_order=order,
                    amount=vals[m - 1],
                )
            )
    for code, label, order in CF_LINE_META:
        vals = c7["cashflow"]["months"][code]
        for m in range(1, 13):
            budget_rows.append(
                FactBudgetMonthly(
                    snapshot_id=target_snap.id,
                    plan_id=plan.id,
                    company_id=plan.company_id,
                    plan_year=plan.plan_year,
                    month_num=m,
                    statement_type="CASHFLOW",
                    line_code=code,
                    line_label=label,
                    line_order=order,
                    amount=vals[m - 1],
                )
            )
    db.bulk_save_objects(budget_rows)

    # 2. Materialize Actuals Monthly (Etapa 11)
    db.query(FactActualMonthly).filter(FactActualMonthly.plan_id == plan.id).delete()
    actual_rows = []
    for m_rep in computed["stage_11"]["months"]:
        for ln in m_rep["lines"]:
            actual_rows.append(
                FactActualMonthly(
                    plan_id=plan.id,
                    company_id=plan.company_id,
                    plan_year=plan.plan_year,
                    month_num=m_rep["month"],
                    line_code=ln["code"],
                    line_label=ln["label"],
                    budgeted_amount=ln["budgeted"],
                    actual_amount=ln["actual"],
                    variance_amount=ln["variance"],
                    variance_pct=ln["variance_pct"],
                    semaphore_status=ln["status"],
                )
            )
    db.bulk_save_objects(actual_rows)

    # 3. Materialize Goal Indicators (Etapa 04 — Valor Ganho, Faturamento, Recebimento, Contratos)
    db.query(FactGoalIndicator).filter(FactGoalIndicator.plan_id == plan.id).delete()
    goal_rows = []
    chosen_sc = computed["stage_04"]["chosen_scenario"]
    for sc_key, sc_data in computed["stage_04"]["scenarios"].items():
        for ind in sc_data.get("indicators", []):
            goal_rows.append(
                FactGoalIndicator(
                    plan_id=plan.id,
                    company_id=plan.company_id,
                    plan_year=plan.plan_year,
                    scenario_key=sc_key,
                    is_chosen=(sc_key == chosen_sc),
                    indicator_code=ind["code"],
                    indicator_label=ind["label"],
                    unit_type=ind["unit"],
                    base_value=ind["base_value"],
                    growth_pct=ind["growth_pct"],
                    target_value=ind["target_value"],
                )
            )
    if goal_rows:
        db.bulk_save_objects(goal_rows)

    # 4. Materialize OKRs (Etapa 08 — vinculados às metas)
    db.query(FactOkrItem).filter(FactOkrItem.plan_id == plan.id).delete()
    okr_rows = []
    for obj_i, obj in enumerate(stage_data.get("stage_08", {}).get("objectives", []), start=1):
        for kr_i, kr in enumerate(obj.get("krs", []), start=1):
            okr_text = (kr.get("okr") or "").strip()
            metric_text = (kr.get("metric") or "").strip()
            combined_metric = f"{okr_text}: {metric_text}" if (okr_text and metric_text) else (okr_text or metric_text)
            if (obj.get("title") or "").strip() or combined_metric:
                okr_rows.append(
                    FactOkrItem(
                        plan_id=plan.id,
                        company_id=plan.company_id,
                        plan_year=plan.plan_year,
                        goal_code=obj.get("goal_code", ""),
                        goal_label=obj.get("goal_label", ""),
                        objective_num=obj_i,
                        objective_title=obj.get("title", ""),
                        kr_num=kr_i,
                        kr_metric=combined_metric,
                        owner_name=kr.get("owner", ""),
                    )
                )
    if okr_rows:
        db.bulk_save_objects(okr_rows)

    # 4. Materialize 5W2H Actions (Etapa 09)
    db.query(FactAction5W2H).filter(FactAction5W2H.plan_id == plan.id).delete()
    act_rows = []
    for obj_i, acts in enumerate(stage_data.get("stage_09", {}).get("actions_by_objective", []), start=1):
        for act_i, act in enumerate(acts, start=1):
            if (act.get("what") or "").strip():
                i_v = int(_num(act.get("ice_i"), 7))
                c_v = int(_num(act.get("ice_c"), 7))
                e_v = int(_num(act.get("ice_e"), 7))
                act_rows.append(
                    FactAction5W2H(
                        plan_id=plan.id,
                        company_id=plan.company_id,
                        plan_year=plan.plan_year,
                        objective_num=obj_i,
                        action_num=act_i,
                        what_action=act.get("what", ""),
                        who_owner=act.get("who", ""),
                        when_month=act.get("when", ""),
                        where_area=act.get("where", ""),
                        how_steps=act.get("how", ""),
                        cost_amount=_num(act.get("cost")),
                        ice_impact=i_v,
                        ice_confidence=c_v,
                        ice_ease=e_v,
                        ice_score=i_v * c_v * e_v,
                    )
                )
    if act_rows:
        db.bulk_save_objects(act_rows)

    # 5. Materialize KPI Summary (1 row per company/year)
    summary = db.query(PlanKpiSummary).filter(PlanKpiSummary.plan_id == plan.id).first()
    if not summary:
        summary = PlanKpiSummary(plan_id=plan.id, company_id=plan.company_id, company_name=company_name, plan_year=plan.plan_year)
        db.add(summary)

    summary.company_name = company_name
    summary.revenue_base = computed["stage_04"]["revenue_base"]
    summary.revenue_target = computed["stage_04"]["chosen_metrics"]["revenue_target"]
    summary.revenue_budget = c7["summary"]["revenue_total"]
    summary.ebitda_budget = c7["summary"]["ebitda_total"]
    summary.ebitda_margin_pct = c7["summary"]["ebitda_margin_pct"]
    summary.net_income_budget = c7["summary"]["net_income_total"]
    summary.min_cash_balance = c7["summary"]["min_cash_balance"]
    summary.min_cash_month = c7["summary"]["min_cash_month"]
    summary.tax_regime = computed["stage_06"]["regime"]
    summary.effective_tax_rate_pct = c7["tax_rate_plan_pct"]
    summary.completed_stages_count = len(plan.completed_stages or [])
    summary.pending_items_count = s10["pendencias_count"]

from sqlalchemy import text
from sqlalchemy.engine import Engine

POSTGRES_ANALYTICS_SQL = """
CREATE SCHEMA IF NOT EXISTS analytics;

CREATE OR REPLACE VIEW analytics.vw_resumo_executivo AS
SELECT
    pks.plan_id,
    pks.company_id,
    pks.company_name,
    pks.plan_year,
    pks.revenue_base,
    pks.revenue_target,
    pks.revenue_budget,
    pks.ebitda_budget,
    pks.ebitda_margin_pct,
    pks.net_income_budget,
    pks.min_cash_balance,
    pks.min_cash_month,
    pks.tax_regime,
    pks.effective_tax_rate_pct,
    pks.completed_stages_count,
    pks.pending_items_count,
    sp.budget_locked,
    sp.status AS plan_status,
    pks.updated_at
FROM plan_kpi_summary pks
JOIN strategic_plans sp ON sp.id = pks.plan_id;

CREATE OR REPLACE VIEW analytics.vw_dre_orcado_vs_realizado AS
SELECT
    c.id AS company_id,
    c.name AS company_name,
    fa.plan_id,
    fa.plan_year,
    fa.month_num,
    MAKE_DATE(fa.plan_year, fa.month_num, 1) AS ref_date,
    fa.line_code,
    fa.line_label,
    fa.budgeted_amount,
    fa.actual_amount,
    fa.variance_amount,
    fa.variance_pct,
    fa.semaphore_status,
    COALESCE(fa.actual_amount, fa.budgeted_amount) AS forecast_reprojetado
FROM fact_actuals_monthly fa
JOIN companies c ON c.id = fa.company_id;

CREATE OR REPLACE VIEW analytics.vw_fluxo_caixa_mensal AS
SELECT
    c.id AS company_id,
    c.name AS company_name,
    fb.plan_id,
    fb.plan_year,
    fb.month_num,
    MAKE_DATE(fb.plan_year, fb.month_num, 1) AS ref_date,
    fb.line_code,
    fb.line_label,
    fb.line_order,
    fb.amount,
    bs.version AS snapshot_version,
    bs.contingency_cash_threshold
FROM fact_budget_monthly fb
JOIN budget_snapshots bs ON bs.id = fb.snapshot_id AND bs.is_active = TRUE
JOIN companies c ON c.id = fb.company_id
WHERE fb.statement_type = 'CASHFLOW';

CREATE OR REPLACE VIEW analytics.vw_dre_orcada_completa AS
SELECT
    c.id AS company_id,
    c.name AS company_name,
    fb.plan_id,
    fb.plan_year,
    fb.month_num,
    MAKE_DATE(fb.plan_year, fb.month_num, 1) AS ref_date,
    fb.line_code,
    fb.line_label,
    fb.line_order,
    fb.amount,
    bs.version AS snapshot_version
FROM fact_budget_monthly fb
JOIN budget_snapshots bs ON bs.id = fb.snapshot_id AND bs.is_active = TRUE
JOIN companies c ON c.id = fb.company_id
WHERE fb.statement_type = 'DRE';

CREATE OR REPLACE VIEW analytics.vw_okrs_5w2h_carga AS
SELECT
    c.id AS company_id,
    c.name AS company_name,
    a.plan_id,
    a.plan_year,
    a.objective_num,
    a.action_num,
    a.what_action,
    a.who_owner,
    a.when_month,
    a.where_area,
    a.cost_amount,
    a.ice_impact,
    a.ice_confidence,
    a.ice_ease,
    a.ice_score
FROM fact_actions_5w2h a
JOIN companies c ON c.id = a.company_id;

CREATE OR REPLACE VIEW analytics.vw_metas_indicadores AS
SELECT
    c.id AS company_id,
    c.name AS company_name,
    g.plan_id,
    g.plan_year,
    g.scenario_key,
    g.is_chosen,
    g.indicator_code,
    g.indicator_label,
    g.unit_type,
    g.base_value,
    g.growth_pct,
    g.target_value
FROM fact_goal_indicators g
JOIN companies c ON c.id = g.company_id;

CREATE OR REPLACE VIEW analytics.vw_okrs_por_meta AS
SELECT
    c.id AS company_id,
    c.name AS company_name,
    o.plan_id,
    o.plan_year,
    o.goal_code,
    o.goal_label,
    o.objective_num,
    o.objective_title,
    o.kr_num,
    o.kr_metric,
    o.owner_name
FROM fact_okr_items o
JOIN companies c ON c.id = o.company_id;
"""


def ensure_analytics_views(engine: Engine) -> None:
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        for stmt in POSTGRES_ANALYTICS_SQL.strip().split(";"):
            stmt = stmt.strip()
            if stmt:
                conn.execute(text(stmt))

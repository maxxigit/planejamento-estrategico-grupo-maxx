from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    JSON,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(180), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="admin")  # admin | gestor | leitor
    created_at = Column(DateTime(timezone=True), default=utcnow)

    memberships = relationship("CompanyMember", back_populates="user", cascade="all, delete-orphan")


class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    cnpj = Column(String(30), default="")
    business_model = Column(String(160), default="Serviços B2B")
    is_group_member = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    members = relationship("CompanyMember", back_populates="company", cascade="all, delete-orphan")
    plans = relationship("StrategicPlan", back_populates="company", cascade="all, delete-orphan")


class CompanyMember(Base):
    __tablename__ = "company_members"
    __table_args__ = (UniqueConstraint("user_id", "company_id", name="uq_user_company"),)

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(50), default="owner")

    user = relationship("User", back_populates="memberships")
    company = relationship("Company", back_populates="members")


class StrategicPlan(Base):
    __tablename__ = "strategic_plans"
    __table_args__ = (UniqueConstraint("company_id", "plan_year", name="uq_company_year"),)

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    plan_year = Column(Integer, nullable=False, default=2027)
    base_year = Column(Integer, nullable=False, default=2026)
    status = Column(String(40), default="em_andamento")  # em_andamento | concluido
    completed_stages = Column(JSON, default=list)  # ex: [0, 1, 2]
    budget_locked = Column(Boolean, default=False)
    budget_locked_at = Column(DateTime(timezone=True), nullable=True)
    stage_data = Column(JSON, default=dict)  # Documento completo de entrada das etapas 00..11
    ai_critique = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    company = relationship("Company", back_populates="plans")
    budget_snapshots = relationship("BudgetSnapshot", back_populates="plan", cascade="all, delete-orphan")
    actuals_monthly = relationship("FactActualMonthly", back_populates="plan", cascade="all, delete-orphan")
    goal_indicators = relationship("FactGoalIndicator", back_populates="plan", cascade="all, delete-orphan")
    okr_items = relationship("FactOkrItem", back_populates="plan", cascade="all, delete-orphan")
    action_items = relationship("FactAction5W2H", back_populates="plan", cascade="all, delete-orphan")
    kpi_summary = relationship("PlanKpiSummary", back_populates="plan", uselist=False, cascade="all, delete-orphan")


class BudgetSnapshot(Base):
    """Snapshot imutável do Orçamento Travado (Etapa 07) para comparação no Forecast (Etapa 11) e Power BI."""
    __tablename__ = "budget_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(Integer, ForeignKey("strategic_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    version = Column(Integer, nullable=False, default=1)
    is_active = Column(Boolean, default=True)
    tax_rate_pct = Column(Float, default=10.0)
    contingency_cash_threshold = Column(Float, default=0.0)
    contingency_plan_text = Column(Text, default="")
    locked_at = Column(DateTime(timezone=True), default=utcnow)

    plan = relationship("StrategicPlan", back_populates="budget_snapshots")
    monthly_lines = relationship("FactBudgetMonthly", back_populates="snapshot", cascade="all, delete-orphan")


class FactBudgetMonthly(Base):
    """Tabela fato normalizada (DRE + Fluxo de Caixa mensal orçado) pronta para Power BI."""
    __tablename__ = "fact_budget_monthly"

    id = Column(Integer, primary_key=True)
    snapshot_id = Column(Integer, ForeignKey("budget_snapshots.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_id = Column(Integer, ForeignKey("strategic_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_year = Column(Integer, nullable=False)
    month_num = Column(Integer, nullable=False)  # 1..12
    statement_type = Column(String(20), nullable=False)  # DRE | CASHFLOW
    line_code = Column(String(60), nullable=False)
    line_label = Column(String(120), nullable=False)
    line_order = Column(Integer, nullable=False)
    amount = Column(Float, nullable=False, default=0.0)

    snapshot = relationship("BudgetSnapshot", back_populates="monthly_lines")


class FactActualMonthly(Base):
    """Tabela fato mensal de Realizado (Etapa 11) para Power BI e Forecast vs Realizado."""
    __tablename__ = "fact_actuals_monthly"
    __table_args__ = (UniqueConstraint("plan_id", "month_num", "line_code", name="uq_actual_plan_month_line"),)

    id = Column(Integer, primary_key=True)
    plan_id = Column(Integer, ForeignKey("strategic_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_year = Column(Integer, nullable=False)
    month_num = Column(Integer, nullable=False)  # 1..12
    line_code = Column(String(60), nullable=False)
    line_label = Column(String(120), nullable=False)
    budgeted_amount = Column(Float, default=0.0)
    actual_amount = Column(Float, nullable=True)
    variance_amount = Column(Float, nullable=True)
    variance_pct = Column(Float, nullable=True)
    semaphore_status = Column(String(30), default="Sem lançamento")
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    plan = relationship("StrategicPlan", back_populates="actuals_monthly")


class FactGoalIndicator(Base):
    """Tabela fato dos indicadores de metas da empresa (Valor Ganho, Faturamento, Recebimento, Contratos) por cenário."""
    __tablename__ = "fact_goal_indicators"

    id = Column(Integer, primary_key=True)
    plan_id = Column(Integer, ForeignKey("strategic_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_year = Column(Integer, nullable=False)
    scenario_key = Column(String(20), nullable=False)  # piso | base | desafio
    is_chosen = Column(Boolean, default=False)
    indicator_code = Column(String(40), nullable=False)  # valor_ganho | faturamento | recebimento | contratos
    indicator_label = Column(String(100), nullable=False)
    unit_type = Column(String(20), default="currency")  # currency | count
    base_value = Column(Float, default=0.0)
    growth_pct = Column(Float, default=0.0)
    target_value = Column(Float, default=0.0)

    plan = relationship("StrategicPlan", back_populates="goal_indicators")


class FactOkrItem(Base):
    """Tabela fato de OKRs (Etapa 08) vinculados às metas de indicadores, materializada para Power BI."""
    __tablename__ = "fact_okr_items"

    id = Column(Integer, primary_key=True)
    plan_id = Column(Integer, ForeignKey("strategic_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_year = Column(Integer, nullable=False)
    goal_code = Column(String(40), default="")
    goal_label = Column(String(120), default="")
    objective_num = Column(Integer, nullable=False)
    objective_title = Column(Text, default="")
    kr_num = Column(Integer, nullable=False)
    kr_metric = Column(Text, default="")
    owner_name = Column(String(150), default="")

    plan = relationship("StrategicPlan", back_populates="okr_items")


class FactAction5W2H(Base):
    """Tabela fato de Ações 5W2H (Etapa 09) com ICE score para Power BI."""
    __tablename__ = "fact_actions_5w2h"

    id = Column(Integer, primary_key=True)
    plan_id = Column(Integer, ForeignKey("strategic_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True)
    plan_year = Column(Integer, nullable=False)
    objective_num = Column(Integer, nullable=False)
    action_num = Column(Integer, nullable=False)
    what_action = Column(Text, default="")
    who_owner = Column(String(150), default="")
    when_month = Column(String(30), default="")
    where_area = Column(String(120), default="")
    how_steps = Column(Text, default="")
    cost_amount = Column(Float, default=0.0)
    ice_impact = Column(Integer, default=7)
    ice_confidence = Column(Integer, default=7)
    ice_ease = Column(Integer, default=7)
    ice_score = Column(Integer, default=343)

    plan = relationship("StrategicPlan", back_populates="action_items")


class PlanKpiSummary(Base):
    """Tabela resumo executivo (1 linha por empresa/ano) para cards de diretoria no Power BI."""
    __tablename__ = "plan_kpi_summary"

    id = Column(Integer, primary_key=True)
    plan_id = Column(Integer, ForeignKey("strategic_plans.id", ondelete="CASCADE"), unique=True, nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True)
    company_name = Column(String(200), nullable=False)
    plan_year = Column(Integer, nullable=False)
    revenue_base = Column(Float, default=0.0)
    revenue_target = Column(Float, default=0.0)
    revenue_budget = Column(Float, default=0.0)
    ebitda_budget = Column(Float, default=0.0)
    ebitda_margin_pct = Column(Float, default=0.0)
    net_income_budget = Column(Float, default=0.0)
    min_cash_balance = Column(Float, default=0.0)
    min_cash_month = Column(Integer, default=1)
    tax_regime = Column(String(60), default="Simples Nacional")
    effective_tax_rate_pct = Column(Float, default=10.0)
    completed_stages_count = Column(Integer, default=0)
    pending_items_count = Column(Integer, default=0)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    plan = relationship("StrategicPlan", back_populates="kpi_summary")

from __future__ import annotations
from typing import Any, Dict, List, Optional
import math

MONTH_NAMES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]

GOAL_INDICATORS_META = [
    {"code": "valor_ganho", "label": "Valor Ganho", "unit": "currency"},
    {"code": "faturamento", "label": "Faturamento", "unit": "currency"},
    {"code": "recebimento", "label": "Recebimento", "unit": "currency"},
    {"code": "contratos", "label": "Contratos", "unit": "count"},
]

BUSINESS_MODELS = [
    "Distribuição e comércio · distribuição",
    "Distribuição e comércio · distribuição hospitalar (medicamentos e dispositivos)",
    "Distribuição e comércio · varejo",
    "Tecnologia e automação · SaaS / assinatura",
    "Tecnologia e automação · projetos e implantação",
    "Saúde · clínica, hospital ou serviços de saúde",
    "Saúde · plano de saúde",
    "Benefícios, seguros e finanças · corretora de seguros e benefícios",
    "Benefícios, seguros e finanças · financeira / crédito",
    "Imobiliário · corretagem e administração",
    "Imobiliário · incorporação e construção",
    "Tributário e jurídico · escritório (profissão regulamentada)",
    "Tributário e jurídico · consultoria",
    "Indústria",
    "Serviços B2B",
    "Outro",
]

SEGMENT_DEFAULT_CREDITS = {
    "Serviços": 30.0,
    "Varejo": 55.0,
    "Indústria": 60.0,
    "Distribuição": 65.0,
}

SEASONALITY_WEIGHTS = {
    "Estável": [1 / 12] * 12,
    "Forte no fim do ano": [
        0.068, 0.068, 0.072, 0.075, 0.078, 0.080,
        0.082, 0.085, 0.088, 0.094, 0.102, 0.108,
    ],
    "Forte no 1º semestre": [
        0.095, 0.095, 0.098, 0.096, 0.094, 0.092,
        0.078, 0.074, 0.072, 0.070, 0.068, 0.068,
    ],
}

DEFAULT_RITUALS = [
    {
        "id": "checkin_semanal",
        "title": "Check-in semanal dos KRs",
        "level": "OPERACIONAL",
        "cadence": "Semanal · 30 a 45 min",
        "agenda": "Progresso dos KRs da semana, bloqueios imediatos e compromissos para os próximos 7 dias.",
        "output": "Lista de desbloqueios e responsáveis da semana",
        "when": "",
        "leader": "",
        "participants": "",
        "extra_agenda": "",
    },
    {
        "id": "reuniao_area",
        "title": "Reunião de área com cada líder",
        "level": "OPERACIONAL",
        "cadence": "Quinzenal · 45 min",
        "agenda": "Ações 5W2H da área, gargalos operacionais, indicadores de equipe e desenvolvimento.",
        "output": "Ajustes táticos na rotina da área",
        "when": "",
        "leader": "",
        "participants": "",
        "extra_agenda": "",
    },
    {
        "id": "reuniao_mensal_resultado",
        "title": "Reunião mensal de resultado",
        "level": "TÁTICO",
        "cadence": "Mensal (até o dia 10) · 90 min",
        "agenda": "DRE Realizada vs Orçamento Travado, caixa vs gatilho do Plano B e status das 3 premissas críticas.",
        "output": "Decisões de correção de rota e acionamento de contingência",
        "when": "",
        "leader": "",
        "participants": "",
        "extra_agenda": "",
    },
    {
        "id": "revisao_trimestral_okrs",
        "title": "Revisão trimestral dos OKRs",
        "level": "TÁTICO",
        "cadence": "Trimestral · Meio período",
        "agenda": "Fechamento dos KRs do trimestre, lições aprendidas e definição do próximo plano de ação 5W2H.",
        "output": "Novo ciclo de ações trimestrais priorizadas (ICE)",
        "when": "",
        "leader": "",
        "participants": "",
        "extra_agenda": "",
    },
    {
        "id": "planejamento_anual",
        "title": "Planejamento estratégico anual",
        "level": "ESTRATÉGICO",
        "cadence": "Anual (com checagem semestral) · 1 a 2 dias",
        "agenda": "Revisão de diagnóstico 360°, SWOT, visão de longo prazo, metas em cenários e novo orçamento.",
        "output": "Plano de 1 Página e orçamento travado do ano seguinte",
        "when": "",
        "leader": "",
        "participants": "",
        "extra_agenda": "",
    },
]


def _num(val: Any, default: float = 0.0) -> float:
    if val is None or val == "":
        return default
    try:
        return float(val)
    except (ValueError, TypeError):
        return default


def default_stage_data(company_name: str, business_model: str = "Serviços B2B", plan_year: int = 2027) -> Dict[str, Any]:
    return {
        "stage_00": {
            "company_name": company_name,
            "business_model": business_model,
            "is_group_member": "Sim",
            "revenue_base": 0.0,
            "contribution_margin_pct": 0.0,
            "ebitda_base": 0.0,
            "current_cash": 0.0,
            "total_debt": 0.0,
            "avg_ticket": 0.0,
            "active_customers": 0,
            "team_size": 0,
            "revenue_model": "",
            "recurring_pct": 50.0,
            "tax_regime": "Simples Nacional",
            "partner_withdrawals": 0.0,
            "debt_payments_base": 0.0,
            "data_source": "",
            "base_year_score": 0,
            "score_justification": "",
        },
        "stage_01": {
            "lenses": {
                "cliente_produto": {"works": "", "blocks": "", "root_cause": "", "implication": ""},
                "financeiro": {"works": "", "blocks": "", "root_cause": "", "implication": ""},
                "comercial": {"works": "", "blocks": "", "root_cause": "", "implication": ""},
                "operacao_pessoas": {"works": "", "blocks": "", "root_cause": "", "implication": ""},
            },
            "bottleneck_level": "Tático",
            "daily_signal": "",
            "channels": [
                {"name": "", "revenue_pct": 0.0, "leads_month": 0.0, "conversion_pct": 0.0, "ticket": 0.0, "media_month": 0.0},
                {"name": "", "revenue_pct": 0.0, "leads_month": 0.0, "conversion_pct": 0.0, "ticket": 0.0, "media_month": 0.0},
                {"name": "", "revenue_pct": 0.0, "leads_month": 0.0, "conversion_pct": 0.0, "ticket": 0.0, "media_month": 0.0},
            ],
            "levers_inputs": {
                "leads_year": 0.0,
                "conversion_pct": 0.0,
                "avg_ticket": 0.0,
                "purchases_per_year": 1.0,
                "churn_pct": 0.0,
                "price_elasticity_drop_pct": 5.0,
                "taxes_commissions_pct": 0.0,
                "variable_cost_unit": 0.0,
                "cost_per_lead": 0.0,
                "fixed_expenses_year": 0.0,
            },
            "selected_levers": [],
            "lever_cards": {},
            "cycle": {
                "pmr_days": 30.0,
                "pme_days": 0.0,
                "pmp_days": 15.0,
            },
        },
        "stage_02": {
            "strengths": [
                {"text": "", "origin": "", "evidence": 3, "impact": 3},
                {"text": "", "origin": "", "evidence": 3, "impact": 3},
                {"text": "", "origin": "", "evidence": 3, "impact": 3},
            ],
            "weaknesses": [
                {"text": "", "origin": "", "evidence": 3, "impact": 3},
                {"text": "", "origin": "", "evidence": 3, "impact": 3},
                {"text": "", "origin": "", "evidence": 3, "impact": 3},
            ],
            "opportunities": [],
            "threats": [],
            "tows": {
                "attack": "",
                "fix": "",
                "protect": "",
            },
        },
        "stage_03": {
            "where_to_play": "",
            "how_to_win": "",
            "renunciations": "",
            "mission": "",
            "vision_long_term": "",
            "ambition_long_term_revenue": 0.0,
            "ambition_plan_year_revenue": 0.0,
            "purpose": "",
            "values": "",
        },
        "stage_04": {
            "chosen_scenario": "base",
            "indicators_base": {
                "valor_ganho": 0.0,
                "faturamento": None,
                "recebimento": 0.0,
                "contratos": 0,
            },
            "custom_indicators": [],
            "scenarios": {
                "piso": {
                    "volume_pct": 0.0,
                    "price_pct": 0.0,
                    "new_fronts": 0.0,
                    "ebitda_margin_pct": 0.0,
                    "origin_volume": "",
                    "origin_price": "",
                    "origin_new": "",
                    "indicator_growth_pct": {"valor_ganho": 0.0, "faturamento": None, "recebimento": 0.0, "contratos": 0.0},
                },
                "base": {
                    "volume_pct": 0.0,
                    "price_pct": 0.0,
                    "new_fronts": 0.0,
                    "ebitda_margin_pct": 0.0,
                    "origin_volume": "",
                    "origin_price": "",
                    "origin_new": "",
                    "indicator_growth_pct": {"valor_ganho": 0.0, "faturamento": None, "recebimento": 0.0, "contratos": 0.0},
                },
                "desafio": {
                    "volume_pct": 0.0,
                    "price_pct": 0.0,
                    "new_fronts": 0.0,
                    "ebitda_margin_pct": 0.0,
                    "origin_volume": "",
                    "origin_price": "",
                    "origin_new": "",
                    "indicator_growth_pct": {"valor_ganho": 0.0, "faturamento": None, "recebimento": 0.0, "contratos": 0.0},
                },
            },
            "critical_premises": [
                {"premise": "", "early_indicator": ""},
                {"premise": "", "early_indicator": ""},
                {"premise": "", "early_indicator": ""},
            ],
        },
        "stage_05": {
            "repeat_base_pct": 50.0,
            "new_sale_ticket": 0.0,
            "lead_conversion_pct": 0.0,
            "current_leads_month": 0.0,
            "team_commercial": 0,
            "team_operations": 0,
            "team_admin": 0,
            "team_leadership": 0,
            "closers_count": 0,
            "sales_per_closer_month": 5.0,
            "ramp_up_months": 3,
            "ops_slack_pct": 10.0,
            "owner_hours_now": 40.0,
            "owner_hours_limit": 40.0,
        },
        "stage_06": {
            "tax_regime": "Simples Nacional",
            "simples_mode": "Dentro do DAS (Simples tradicional)",
            "b2b_sales_pct": 50.0,
            "tax_rate_base_pct": 10.0,
            "sector_reduction": "Sem redução",
            "cbs_rate_pct": 11.3,
            "credit_purchases_pct": None,
            "segment": "Serviços",
            "applied_mode": "sem_repasse",
            "applied_rate_pct": 10.0,
            "applied": False,
        },
        "stage_07": {
            "use_monthly_base_revenue": False,
            "monthly_base_revenue": [0.0] * 12,
            "base_revenue": None,
            "variable_cost_pct": None,
            "payroll_base": 0.0,
            "pro_labore_base": 0.0,
            "other_fixed_base": 0.0,
            "marketing_base": 0.0,
            "tax_rate_base_pct": None,
            "depreciation_year": 0.0,
            "initial_cash": None,
            "seasonality": "Estável",
            "manual_premises": False,
            "volume_growth_pct": None,
            "price_increase_pct": None,
            "new_revenue_year": None,
            "cost_inflation_pct": 5.0,
            "tax_rate_plan_pct": None,
            "variable_cost_reduction_pct": None,
            "recurring": {
                "active_customers_dec": 0,
                "avg_monthly_fee": 0.0,
                "monthly_churn_pct": 2.0,
                "new_customers_month": 0.0,
                "fee_readjustment_pct": 0.0,
            },
            "has_debts": False,
            "debts": [
                {"name": "", "balance": 0.0, "monthly_rate_pct": 0.0, "remaining_installments": 12},
                {"name": "", "balance": 0.0, "monthly_rate_pct": 0.0, "remaining_installments": 12},
                {"name": "", "balance": 0.0, "monthly_rate_pct": 0.0, "remaining_installments": 12},
            ],
            "capex_year": 0.0,
            "capex_month": 4,
            "profit_distribution_year": 0.0,
            "min_safety_cash_months": 1.0,
            "stress_test_minus_15": False,
            "contingency_cash_threshold": 50000.0,
            "contingency_plan": "",
            "hiring_segment": "Serviços",
            "apply_hiring_to_budget": False,
        },
        "stage_08": {
            "objectives": [
                {
                    "goal_code": meta["code"],
                    "goal_label": meta["label"],
                    "title": f"Atingir meta de {meta['label']} {plan_year}",
                    "krs": [
                        {"okr": "", "metric": "", "owner": ""},
                        {"okr": "", "metric": "", "owner": ""},
                        {"okr": "", "metric": "", "owner": ""},
                    ],
                }
                for meta in GOAL_INDICATORS_META
            ]
        },
        "stage_09": {
            "actions_by_objective": [
                [
                    {"what": "", "who": "", "when": "", "where": "", "how": "", "cost": 0.0, "ice_i": 8, "ice_c": 8, "ice_e": 7},
                    {"what": "", "who": "", "when": "", "where": "", "how": "", "cost": 0.0, "ice_i": 7, "ice_c": 7, "ice_e": 7},
                    {"what": "", "who": "", "when": "", "where": "", "how": "", "cost": 0.0, "ice_i": 7, "ice_c": 7, "ice_e": 7},
                ]
                for _ in GOAL_INDICATORS_META
            ],
            "rituals": [dict(r) for r in DEFAULT_RITUALS],
        },
        "stage_10": {
            "plan_year": plan_year,
        },
        "stage_11": {
            "months": {
                str(m): {
                    "revenue": None,
                    "taxes": None,
                    "variable_cost": None,
                    "payroll_prolabore": None,
                    "marketing": None,
                    "other_fixed": None,
                    "ending_cash": None,
                    "premise_status": ["", "", ""],
                }
                for m in range(1, 13)
            }
        },
    }


def compute_stage_01(stage_data: Dict[str, Any]) -> Dict[str, Any]:
    s0 = stage_data.get("stage_00", {})
    s1 = stage_data.get("stage_01", {})

    # 1. Channels
    channels_calc = []
    for ch in s1.get("channels", []):
        leads = _num(ch.get("leads_month"))
        conv = _num(ch.get("conversion_pct")) / 100.0
        ticket = _num(ch.get("ticket"))
        media = _num(ch.get("media_month"))
        sales_month = leads * conv
        cac = (media / sales_month) if sales_month > 0 else 0.0
        roas = ((sales_month * ticket) / media) if media > 0 else 0.0
        cpl = (media / leads) if leads > 0 else 0.0
        channels_calc.append({
            "name": ch.get("name", ""),
            "revenue_pct": _num(ch.get("revenue_pct")),
            "sales_month": round(sales_month, 2),
            "cost_per_sale": round(cac, 2),
            "roas": round(roas, 2),
            "cpl": round(cpl, 2),
        })

    # 2. Profit Levers (+10% with side effects)
    li = s1.get("levers_inputs", {})
    leads_y = _num(li.get("leads_year"))
    conv = _num(li.get("conversion_pct")) / 100.0
    ticket = _num(li.get("avg_ticket"))
    freq = _num(li.get("purchases_per_year"), 1.0)
    churn = _num(li.get("churn_pct")) / 100.0
    elast = _num(li.get("price_elasticity_drop_pct"), 5.0) / 100.0
    tax_comm = _num(li.get("taxes_commissions_pct")) / 100.0
    vc_unit = _num(li.get("variable_cost_unit"))
    cpl = _num(li.get("cost_per_lead"))
    fixed_y = _num(li.get("fixed_expenses_year"))

    base_sales = leads_y * conv * freq
    base_rev = base_sales * ticket
    unit_cm = ticket * (1.0 - tax_comm) - vc_unit
    base_cm = base_sales * unit_cm
    cm_pct = (unit_cm / ticket * 100.0) if ticket > 0 else 0.0
    base_media = leads_y * cpl
    base_op_profit = base_cm - base_media - fixed_y

    def _sim(
        ticket_m=1.0,
        conv_m=1.0,
        freq_m=1.0,
        leads_m=1.0,
        vc_m=1.0,
        fixed_m=1.0,
        churn_m=1.0,
    ) -> float:
        # Apply price elasticity drop if ticket increases
        price_increase_steps = max(0.0, (ticket_m - 1.0) / 0.10)
        eff_conv = conv * conv_m * (1.0 - elast * price_increase_steps)
        eff_leads = leads_y * leads_m
        eff_ticket = ticket * ticket_m
        eff_freq = freq * freq_m
        eff_vc = vc_unit * vc_m
        eff_fixed = fixed_y * fixed_m
        eff_sales = eff_leads * eff_conv * eff_freq
        eff_unit_cm = eff_ticket * (1.0 - tax_comm) - eff_vc
        # Churn reduction of 10% (e.g. 20% -> 18%) retains extra 0.10 * churn of base CM
        churn_retention_gain = (churn * (1.0 - churn_m)) * (eff_sales * eff_unit_cm)
        eff_cm = (eff_sales * eff_unit_cm) + churn_retention_gain
        eff_profit = eff_cm - (eff_leads * cpl) - eff_fixed
        return eff_profit - base_op_profit

    lever_defs = [
        ("ticket", "Ticket +10%", "PORTFÓLIO E TICKET", _sim(ticket_m=1.10)),
        ("conversao", "Conversão +10%", "AQUISIÇÃO", _sim(conv_m=1.10)),
        ("frequencia", "Frequência +10%", "PORTFÓLIO E TICKET", _sim(freq_m=1.10)),
        ("leads", "Leads +10%", "AQUISIÇÃO", _sim(leads_m=1.10)),
        ("custo_variavel", "Custo variável −10%", "EFICIÊNCIA", _sim(vc_m=0.90)),
        ("despesas_fixas", "Despesas fixas −10%", "EFICIÊNCIA", _sim(fixed_m=0.90)),
        ("churn", "Churn −10%", "RETENÇÃO E RENOVAÇÃO", _sim(churn_m=0.90)),
    ]

    levers_list = []
    for code, label, category, delta in lever_defs:
        delta_pct = (delta / abs(base_op_profit) * 100.0) if base_op_profit != 0 else 0.0
        levers_list.append({
            "code": code,
            "label": label,
            "category": category,
            "profit_delta": round(delta, 2),
            "profit_delta_pct": round(delta_pct, 1),
        })
    levers_list.sort(key=lambda x: x["profit_delta"], reverse=True)

    selected = s1.get("selected_levers", [])[:3]
    combined_delta = _sim(
        ticket_m=1.10 if "ticket" in selected else 1.0,
        conv_m=1.10 if "conversao" in selected else 1.0,
        freq_m=1.10 if "frequencia" in selected else 1.0,
        leads_m=1.10 if "leads" in selected else 1.0,
        vc_m=0.90 if "custo_variavel" in selected else 1.0,
        fixed_m=0.90 if "despesas_fixas" in selected else 1.0,
        churn_m=0.90 if "churn" in selected else 1.0,
    ) if selected else 0.0
    combined_pct = (combined_delta / abs(base_op_profit) * 100.0) if base_op_profit != 0 else 0.0

    new_unit_cm_price10 = (ticket * 1.10) * (1.0 - tax_comm) - vc_unit
    max_volume_loss_pct = (
        (1.0 - (unit_cm / new_unit_cm_price10)) * 100.0
        if (unit_cm > 0 and new_unit_cm_price10 > 0)
        else 0.0
    )

    # 3. Cash Cycle
    cycle = s1.get("cycle", {})
    pmr = _num(cycle.get("pmr_days"), 30.0)
    pme = _num(cycle.get("pme_days"), 0.0)
    pmp = _num(cycle.get("pmp_days"), 15.0)
    cycle_days = pmr + pme - pmp
    rev_base = _num(s0.get("revenue_base"))
    working_capital_locked = (rev_base / 360.0) * cycle_days

    ebitda_base = _num(s0.get("ebitda_base"))
    withdrawals = _num(s0.get("partner_withdrawals"))
    debt_paid = _num(s0.get("debt_payments_base"))
    cash_after_partners_debt = ebitda_base - withdrawals - debt_paid

    return {
        "channels": channels_calc,
        "baseline": {
            "revenue": round(base_rev, 2),
            "contribution_margin_pct": round(cm_pct, 1),
            "operating_profit": round(base_op_profit, 2),
        },
        "levers": levers_list,
        "combined": {
            "selected": selected,
            "profit_delta": round(combined_delta, 2),
            "profit_delta_pct": round(combined_pct, 1),
            "max_volume_loss_pct": round(max(0.0, max_volume_loss_pct), 1),
        },
        "cycle": {
            "cycle_days": round(cycle_days, 1),
            "working_capital_locked": round(working_capital_locked, 2),
            "cash_after_partners_debt": round(cash_after_partners_debt, 2),
        },
    }


def suggest_scenarios_from_diagnostic(stage_data: Dict[str, Any]) -> Dict[str, Any]:
    s0 = stage_data.get("stage_00", {})
    s1 = stage_data.get("stage_01", {})
    rev_base = _num(s0.get("revenue_base"))
    ebitda_base = _num(s0.get("ebitda_base"))
    base_margin = round((ebitda_base / rev_base * 100.0), 1) if rev_base > 0 else 20.0
    selected = s1.get("selected_levers", [])

    has_price = "ticket" in selected
    has_vol = any(k in selected for k in ("conversao", "leads", "frequencia"))

    return {
        "piso": {
            "volume_pct": 5.0,
            "price_pct": 5.0,
            "new_fronts": 0.0,
            "ebitda_margin_pct": max(10.0, round(base_margin, 1)),
            "origin_volume": "Histórico",
            "origin_price": "Decisão",
            "origin_new": "",
            "indicator_growth_pct": {"valor_ganho": 10.0, "faturamento": None, "recebimento": 10.0, "contratos": 5.0},
        },
        "base": {
            "volume_pct": 10.0 if has_vol else 8.0,
            "price_pct": 10.0 if has_price else 6.0,
            "new_fronts": 0.0,
            "ebitda_margin_pct": round(min(45.0, base_margin + 2.0), 1),
            "origin_volume": "Histórico",
            "origin_price": "Decisão",
            "origin_new": "",
            "indicator_growth_pct": {"valor_ganho": 20.0, "faturamento": None, "recebimento": 20.0, "contratos": 15.0},
        },
        "desafio": {
            "volume_pct": 25.0,
            "price_pct": 15.0,
            "new_fronts": round(rev_base * 0.10, 2),
            "ebitda_margin_pct": round(min(50.0, base_margin + 5.0), 1),
            "origin_volume": "Aposta",
            "origin_price": "Decisão",
            "origin_new": "Aposta",
            "indicator_growth_pct": {"valor_ganho": 45.0, "faturamento": None, "recebimento": 40.0, "contratos": 30.0},
        },
    }


def compute_stage_04(stage_data: Dict[str, Any]) -> Dict[str, Any]:
    s0 = stage_data.get("stage_00", {})
    s3 = stage_data.get("stage_03", {})
    s4 = stage_data.get("stage_04", {})

    ind_base_in = s4.get("indicators_base") or {}
    rev_base = (
        _num(ind_base_in.get("faturamento"))
        if ind_base_in.get("faturamento") not in (None, "")
        else _num(s0.get("revenue_base"))
    )
    indicators_base = {
        "valor_ganho": _num(ind_base_in.get("valor_ganho")),
        "faturamento": rev_base,
        "recebimento": _num(ind_base_in.get("recebimento")),
        "contratos": _num(ind_base_in.get("contratos")),
    }
    custom_indicators = [
        {
            "code": str(ci.get("code") or f"custom_{idx + 1}"),
            "label": str(ci.get("label") or "").strip(),
            "unit": ci.get("unit") if ci.get("unit") in ("currency", "count", "percent") else "currency",
            "base_value": _num(ci.get("base_value")),
        }
        for idx, ci in enumerate(s4.get("custom_indicators") or [])
        if str(ci.get("label") or "").strip()
    ]
    for ci in custom_indicators:
        indicators_base[ci["code"]] = ci["base_value"]

    all_indicators_meta = [
        *[{**m, "custom": False} for m in GOAL_INDICATORS_META],
        *[{"code": ci["code"], "label": ci["label"], "unit": ci["unit"], "custom": True} for ci in custom_indicators],
    ]

    ambition = _num(s3.get("ambition_plan_year_revenue"))
    cash_commitments = _num(s0.get("partner_withdrawals")) + _num(s0.get("debt_payments_base"))

    results = {}
    for key in ("piso", "base", "desafio"):
        sc = s4.get("scenarios", {}).get(key, {})
        vol = _num(sc.get("volume_pct")) / 100.0
        prc = _num(sc.get("price_pct")) / 100.0
        new_f = _num(sc.get("new_fronts"))
        eb_m = _num(sc.get("ebitda_margin_pct")) / 100.0
        ind_g_map = sc.get("indicator_growth_pct") or {}

        # Se o usuário definiu um % de crescimento explícito para Faturamento, aplica direto;
        # caso contrário mantém a composição (1 + Volume) * (1 + Preço) + Frentes Novas.
        explicit_fat_g = ind_g_map.get("faturamento")
        if explicit_fat_g not in (None, ""):
            fat_g_pct = _num(explicit_fat_g)
            rev_target = rev_base * (1.0 + fat_g_pct / 100.0) + new_f
        else:
            rev_target = rev_base * (1.0 + vol) * (1.0 + prc) + new_f
            fat_g_pct = ((rev_target / rev_base - 1.0) * 100.0) if rev_base > 0 else round(((1.0 + vol) * (1.0 + prc) - 1.0) * 100.0, 1)

        growth_pct = ((rev_target / rev_base - 1.0) * 100.0) if rev_base > 0 else fat_g_pct
        ebitda = rev_target * eb_m
        cost_ceiling = rev_target - ebitda

        # Calcula os 4 indicadores padrão + todos os indicadores customizados adicionados pela empresa
        indicators_calc = []
        for meta in all_indicators_meta:
            code = meta["code"]
            unit = meta["unit"]
            b_val = indicators_base.get(code, 0.0)
            if code == "faturamento":
                g_val = round(fat_g_pct, 1)
                t_val = round(rev_target, 2)
            else:
                raw_g = ind_g_map.get(code)
                g_val = round(_num(raw_g), 1) if raw_g not in (None, "") else 0.0
                decimals = 0 if unit == "count" else (1 if unit == "percent" else 2)
                t_val = round(b_val * (1.0 + g_val / 100.0), decimals)
            decimals_base = 0 if unit == "count" else (1 if unit == "percent" else 2)
            indicators_calc.append({
                "code": code,
                "label": meta["label"],
                "unit": unit,
                "custom": meta["custom"],
                "base_value": round(b_val, decimals_base),
                "growth_pct": g_val,
                "target_value": t_val,
            })

        # Calculate % of growth marked as "Aposta"
        total_growth = rev_target - rev_base
        vol_contrib = rev_base * vol
        price_contrib = rev_base * (1.0 + vol) * prc
        bet_growth = 0.0
        if sc.get("origin_volume") == "Aposta":
            bet_growth += max(0.0, vol_contrib)
        if sc.get("origin_price") == "Aposta":
            bet_growth += max(0.0, price_contrib)
        if sc.get("origin_new") == "Aposta":
            bet_growth += max(0.0, new_f)

        bet_pct = (bet_growth / total_growth * 100.0) if total_growth > 0 else 0.0
        origins_marked = all([
            (vol == 0 or bool(sc.get("origin_volume"))),
            (prc == 0 or bool(sc.get("origin_price"))),
            (new_f == 0 or bool(sc.get("origin_new"))),
        ])

        ambition_gap_pct = ((rev_target - ambition) / ambition * 100.0) if ambition > 0 else 0.0

        results[key] = {
            "revenue_target": round(rev_target, 2),
            "growth_vs_base_pct": round(growth_pct, 1),
            "ebitda": round(ebitda, 2),
            "cost_ceiling": round(cost_ceiling, 2),
            "bet_growth_pct": round(bet_pct, 1),
            "origins_marked": origins_marked,
            "covers_partners_and_debt": ebitda >= cash_commitments,
            "ambition_gap_pct": round(ambition_gap_pct, 1),
            "meets_ambition": (rev_target >= ambition) if ambition > 0 else False,
            "indicators": indicators_calc,
        }

    chosen = s4.get("chosen_scenario", "base")
    if chosen not in results:
        chosen = "base"

    return {
        "revenue_base": round(rev_base, 2),
        "indicators_base": indicators_base,
        "ambition_plan_year": round(ambition, 2),
        "chosen_scenario": chosen,
        "chosen_metrics": results[chosen],
        "chosen_indicators": results[chosen]["indicators"],
        "scenarios": results,
    }


def compute_stage_05(stage_data: Dict[str, Any], s4_calc: Dict[str, Any]) -> Dict[str, Any]:
    s0 = stage_data.get("stage_00", {})
    s1 = stage_data.get("stage_01", {})
    s4 = stage_data.get("stage_04", {})
    s5 = stage_data.get("stage_05", {})

    rev_base = _num(s0.get("revenue_base"))
    chosen_key = s4_calc["chosen_scenario"]
    chosen_sc = s4.get("scenarios", {}).get(chosen_key, {})
    price_factor = 1.0 + (_num(chosen_sc.get("price_pct")) / 100.0)
    rev_target = s4_calc["chosen_metrics"]["revenue_target"]

    repeat_pct = _num(s5.get("repeat_base_pct"), 50.0) / 100.0
    ticket_new = _num(s5.get("new_sale_ticket")) or _num(s0.get("avg_ticket")) or 10000.0
    conv_pct = _num(s5.get("lead_conversion_pct")) or _num(s1.get("levers_inputs", {}).get("conversion_pct")) or 10.0
    conv = conv_pct / 100.0
    current_leads_m = _num(s5.get("current_leads_month"))

    rev_from_base = rev_base * repeat_pct
    rev_new_needed = max(0.0, rev_target - rev_from_base)
    new_sales_year = round(rev_new_needed / ticket_new) if ticket_new > 0 else 0
    leads_year = round(rev_new_needed / ticket_new / conv) if (ticket_new > 0 and conv > 0) else 0
    leads_peak_month = round(leads_year / 12.0)
    leads_vs_now = round(leads_peak_month / current_leads_m, 2) if current_leads_m > 0 else 0.0

    # Team defaults from Etapa 00
    total_team_00 = int(_num(s0.get("team_size")))
    t_com = int(_num(s5.get("team_commercial")))
    t_ops = int(_num(s5.get("team_operations")))
    t_adm = int(_num(s5.get("team_admin")))
    t_lid = int(_num(s5.get("team_leadership")))
    if (t_com + t_ops + t_adm + t_lid) == 0 and total_team_00 > 0:
        t_com = max(1, round(total_team_00 * 0.3))
        t_ops = max(1, round(total_team_00 * 0.5))
        t_adm = max(0, round(total_team_00 * 0.1))
        t_lid = max(0, total_team_00 - t_com - t_ops - t_adm)

    closers = int(_num(s5.get("closers_count"))) or t_com
    sales_per_closer = _num(s5.get("sales_per_closer_month"), 5.0)
    ramp_months = int(_num(s5.get("ramp_up_months"), 3))
    ops_slack = _num(s5.get("ops_slack_pct"), 10.0) / 100.0
    owner_now = _num(s5.get("owner_hours_now"), 40.0)
    owner_limit = _num(s5.get("owner_hours_limit"), 40.0)

    # Delivery capacity baseline (2026 peak month per ops person)
    peak_month_base_rev = rev_base / 12.0
    delivery_per_ops_base = (peak_month_base_rev / t_ops) if t_ops > 0 else 0.0

    # Owner hours peak calculation (scales with volume growth vs 2026)
    sales_base_year = (rev_base / ticket_new) if ticket_new > 0 else 0.0
    vol_ratio = (rev_target / price_factor) / rev_base if (rev_base > 0 and price_factor > 0) else 1.0
    sales_growth_ratio = (new_sales_year / max(1.0, sales_base_year * (1.0 - repeat_pct))) if sales_base_year > 0 else vol_ratio
    owner_hours_peak = round(owner_now * max(vol_ratio, (vol_ratio + sales_growth_ratio) / 2.0), 1)

    # Monthly table
    monthly = []
    extra_closers_needed = 0
    extra_ops_needed = 0
    for m in range(1, 13):
        sales_m = round(new_sales_year / 12.0)
        leads_m = round(leads_year / 12.0)
        com_cap = round(closers * sales_per_closer, 1)
        need_c = max(0, math.ceil(sales_m / sales_per_closer) - closers) if sales_per_closer > 0 else 0
        extra_closers_needed = max(extra_closers_needed, need_c)

        rev_deliver_2026_prices = (rev_target / price_factor) / 12.0 if price_factor > 0 else rev_target / 12.0
        ops_cap_m = delivery_per_ops_base * t_ops * (1.0 + ops_slack)
        unit_ops_cap = delivery_per_ops_base * (1.0 + ops_slack)
        need_o = max(0, math.ceil(rev_deliver_2026_prices / unit_ops_cap) - t_ops) if unit_ops_cap > 0 else 0
        extra_ops_needed = max(extra_ops_needed, need_o)

        monthly.append({
            "month": m,
            "month_name": MONTH_NAMES[m - 1],
            "new_sales": sales_m,
            "commercial_capacity": com_cap,
            "closers": closers + need_c,
            "leads": leads_m,
            "revenue_to_deliver_k": round(rev_deliver_2026_prices / 1000.0, 1),
            "delivery_capacity_k": round(ops_cap_m / 1000.0, 1),
            "ops_people": t_ops + need_o,
        })

    # Channel reverse funnel
    channels_raw = [c for c in s1.get("channels", []) if c.get("name") and _num(c.get("revenue_pct")) > 0]
    total_ch_pct = sum(_num(c.get("revenue_pct")) for c in channels_raw) or 100.0
    channel_funnel = []
    for c in channels_raw:
        share = _num(c.get("revenue_pct")) / total_ch_pct
        ch_rev = rev_new_needed * share
        ch_ticket = _num(c.get("ticket")) or ticket_new
        ch_conv = (_num(c.get("conversion_pct")) or conv_pct) / 100.0
        ch_sales = round(ch_rev / ch_ticket) if ch_ticket > 0 else 0
        ch_leads_m = round((ch_rev / ch_ticket / ch_conv) / 12.0) if (ch_ticket > 0 and ch_conv > 0) else 0
        cur_leads = _num(c.get("leads_month"))
        cpl_ch = (_num(c.get("media_month")) / cur_leads) if cur_leads > 0 else _num(s1.get("levers_inputs", {}).get("cost_per_lead"))
        channel_funnel.append({
            "channel": c.get("name"),
            "new_revenue": round(ch_rev, 2),
            "sales_year": ch_sales,
            "leads_month": ch_leads_m,
            "vs_now": round(ch_leads_m / cur_leads, 1) if cur_leads > 0 else 0.0,
            "media_month": round(ch_leads_m * cpl_ch, 2),
        })

    # Verdict
    owner_overloaded = owner_limit > 0 and owner_hours_peak > owner_limit
    if owner_overloaded:
        verdict_code = "nao_cabe"
        verdict_label = "NÃO CABE no prazo: ajuste a meta ou o motor"
        verdict_reason = (
            f"A agenda do dono estoura: a meta pede cerca de {owner_hours_peak:.0f}h/mês em vendas e entrega, "
            f"acima do limite de {owner_limit:.0f}h/mês."
        )
    elif extra_closers_needed > 0 or extra_ops_needed > 0:
        verdict_code = "cabe_contratando"
        verdict_label = "CABE com contratações planejadas"
        verdict_reason = (
            f"Necessário contratar +{extra_closers_needed} comercial(is) e +{extra_ops_needed} operação "
            f"(considerando {ramp_months} meses de ramp-up)."
        )
    else:
        verdict_code = "cabe"
        verdict_label = "CABE com o time de hoje"
        verdict_reason = "Capacidade comercial, entrega operacional e agenda dos sócios suportam a meta escolhida."

    return {
        "chosen_target": round(rev_target, 2),
        "revenue_from_base": round(rev_from_base, 2),
        "revenue_new_needed": round(rev_new_needed, 2),
        "new_sales_year": new_sales_year,
        "leads_year": leads_year,
        "leads_peak_month": leads_peak_month,
        "leads_vs_now": leads_vs_now,
        "delivery_per_ops_base": round(delivery_per_ops_base, 2),
        "owner_hours_peak": owner_hours_peak,
        "team_totals": {
            "commercial": t_com,
            "operations": t_ops,
            "admin": t_adm,
            "leadership": t_lid,
            "total": t_com + t_ops + t_adm + t_lid,
        },
        "extra_hires": {
            "commercial": extra_closers_needed,
            "operations": extra_ops_needed,
        },
        "verdict": {
            "code": verdict_code,
            "label": verdict_label,
            "reason": verdict_reason,
        },
        "channel_funnel": channel_funnel,
        "monthly": monthly,
    }


def compute_stage_06(stage_data: Dict[str, Any], s4_calc: Dict[str, Any]) -> Dict[str, Any]:
    s0 = stage_data.get("stage_00", {})
    s6 = stage_data.get("stage_06", {})

    regime = s6.get("tax_regime") or s0.get("tax_regime") or "Simples Nacional"
    simples_mode = s6.get("simples_mode") or "Dentro do DAS (Simples tradicional)"
    b2b_pct = _num(s6.get("b2b_sales_pct"), 50.0) / 100.0
    tax_2026_pct = _num(s6.get("tax_rate_base_pct"), 10.0)
    reduction_label = s6.get("sector_reduction") or "Sem redução"
    cbs_ref = _num(s6.get("cbs_rate_pct"), 11.3)
    segment = s6.get("segment") or "Serviços"

    # Sector reduction factor (LC 214/2025)
    reduction_factor = 1.0
    if "30%" in reduction_label:
        reduction_factor = 0.70
    elif "60%" in reduction_label:
        reduction_factor = 0.40
    eff_cbs = cbs_ref * reduction_factor

    # Credit purchases %
    default_credit = SEGMENT_DEFAULT_CREDITS.get(segment, 30.0)
    credit_pct = _num(s6.get("credit_purchases_pct"), default_credit)
    # Estimate variable cost share of revenue from Etapa 00
    cm_00 = _num(s0.get("contribution_margin_pct"), 50.0)
    vc_share = max(0.10, min(0.85, (100.0 - cm_00 - tax_2026_pct) / 100.0))
    creditable_revenue_share = vc_share * (credit_pct / 100.0)
    cbs_credit_pct = eff_cbs * creditable_revenue_share

    rev_target = s4_calc["chosen_metrics"]["revenue_target"] or _num(s0.get("revenue_base"))

    if regime == "Simples Nacional" and "Dentro do DAS" in simples_mode:
        rate_no_passthrough = tax_2026_pct
        rate_with_passthrough = tax_2026_pct
        band_low = tax_2026_pct
        band_high = tax_2026_pct
        explanation = "Mantém toda a tributação dentro do DAS tradicional. Alíquota permanece estável em 2027."
    elif regime == "Simples Nacional":
        # Simples híbrido: DAS perde ~17% (PIS/Cofins) e soma CBS líquida de créditos
        das_remaining = tax_2026_pct * 0.83
        net_cbs = max(0.0, eff_cbs - cbs_credit_pct)
        rate_no_passthrough = das_remaining + net_cbs
        # Repasse da CBS aos clientes B2B (CNPJ) reduz impacto líquido
        rate_with_passthrough = max(0.0, rate_no_passthrough - (eff_cbs * b2b_pct))
        band_low = max(0.0, rate_no_passthrough - 2.0)
        band_high = rate_no_passthrough + 2.0
        explanation = (
            f"O DAS reduz ~17% (saída de PIS/Cofins) e a CBS ({eff_cbs:.1f}%) passa a ser recolhida à parte, "
            f"abatendo crédito estimado de {cbs_credit_pct:.1f}% sobre compras."
        )
    elif regime == "Lucro Presumido":
        # Substitui PIS/Cofins (3,65%) pela CBS com créditos
        net_cbs = max(0.0, eff_cbs - cbs_credit_pct)
        rate_no_passthrough = max(0.0, tax_2026_pct - 3.65 + net_cbs)
        rate_with_passthrough = max(0.0, rate_no_passthrough - (eff_cbs * b2b_pct))
        band_low = max(0.0, rate_no_passthrough - 1.0)
        band_high = rate_no_passthrough + 1.0
        explanation = (
            f"Substitui PIS/Cofins (3,65% cumulativo) pela CBS de {eff_cbs:.1f}% com aproveitamento de crédito "
            f"estimado em {cbs_credit_pct:.1f}% da receita."
        )
    else:  # Lucro Real
        # Substitui PIS/Cofins (9,25% com créditos) pela CBS com créditos
        old_net_piscofins = 9.25 * (1.0 - creditable_revenue_share)
        net_cbs = eff_cbs * (1.0 - creditable_revenue_share)
        rate_no_passthrough = max(0.0, tax_2026_pct - old_net_piscofins + net_cbs)
        rate_with_passthrough = max(0.0, rate_no_passthrough - (eff_cbs * b2b_pct))
        band_low = max(0.0, rate_no_passthrough - 1.0)
        band_high = rate_no_passthrough + 1.0
        explanation = (
            f"Substitui PIS/Cofins não-cumulativo (9,25%) pela CBS de {eff_cbs:.1f}% mantendo créditos sobre "
            f"{creditable_revenue_share * 100:.1f}% da receita."
        )

    annual_diff_no_pt = rev_target * ((rate_no_passthrough - tax_2026_pct) / 100.0)
    annual_diff_with_pt = rev_target * ((rate_with_passthrough - tax_2026_pct) / 100.0)

    b2b_das_warning = (
        regime == "Simples Nacional"
        and "Dentro do DAS" in simples_mode
        and (b2b_pct * 100.0) >= 50.0
    )

    # Smart heuristic estimate for "Não sei · Estimar"
    heuristic_credit_pct = round(min(80.0, default_credit + (5.0 if b2b_pct >= 0.6 and vc_share >= 0.35 else 0.0)), 1)

    return {
        "regime": regime,
        "simples_mode": simples_mode,
        "tax_rate_base_pct": round(tax_2026_pct, 2),
        "effective_cbs_pct": round(eff_cbs, 2),
        "credit_purchases_pct_used": round(credit_pct, 1),
        "heuristic_credit_pct": heuristic_credit_pct,
        "rate_no_passthrough_pct": round(rate_no_passthrough, 2),
        "rate_with_passthrough_pct": round(rate_with_passthrough, 2),
        "band_low_pct": round(band_low, 1),
        "band_high_pct": round(band_high, 1),
        "annual_diff_no_passthrough": round(annual_diff_no_pt, 2),
        "annual_diff_with_passthrough": round(annual_diff_with_pt, 2),
        "b2b_das_warning": b2b_das_warning,
        "explanation": explanation,
    }


def _price_schedule(balance: float, monthly_rate_pct: float, installments: int) -> Dict[str, Any]:
    if balance <= 0 or installments <= 0:
        return {"pmt": 0.0, "interest_12m": [0.0] * 12, "payment_12m": [0.0] * 12}
    r = monthly_rate_pct / 100.0
    if r <= 0:
        pmt = balance / installments
    else:
        pmt = balance * (r * (1 + r) ** installments) / ((1 + r) ** installments - 1)
    rem = balance
    interest_12m = []
    payment_12m = []
    for m in range(12):
        if m < installments and rem > 0.01:
            interest = rem * r
            principal = min(rem, pmt - interest)
            pay = interest + principal
            rem = max(0.0, rem - principal)
            interest_12m.append(interest)
            payment_12m.append(pay)
        else:
            interest_12m.append(0.0)
            payment_12m.append(0.0)
    return {
        "pmt": round(pmt, 2),
        "interest_12m": interest_12m,
        "payment_12m": payment_12m,
    }


def compute_stage_07(
    stage_data: Dict[str, Any],
    s1_calc: Dict[str, Any],
    s4_calc: Dict[str, Any],
    s5_calc: Dict[str, Any],
    s6_calc: Dict[str, Any],
) -> Dict[str, Any]:
    s0 = stage_data.get("stage_00", {})
    s1 = stage_data.get("stage_01", {})
    s4 = stage_data.get("stage_04", {})
    s6 = stage_data.get("stage_06", {})
    s7 = stage_data.get("stage_07", {})

    base_rev = _num(s7.get("base_revenue")) if s7.get("base_revenue") is not None else _num(s0.get("revenue_base"))
    tax_base_pct = _num(s7.get("tax_rate_base_pct")) if s7.get("tax_rate_base_pct") is not None else _num(s6.get("tax_rate_base_pct"), 10.0)
    cm_00 = _num(s0.get("contribution_margin_pct"), 50.0)
    vc_pct_default = max(0.0, 100.0 - cm_00 - tax_base_pct)
    vc_pct_base = _num(s7.get("variable_cost_pct")) if s7.get("variable_cost_pct") is not None else vc_pct_default

    payroll_base = _num(s7.get("payroll_base"))
    pro_labore_base = _num(s7.get("pro_labore_base"))
    other_fixed_base = _num(s7.get("other_fixed_base"))
    marketing_base = _num(s7.get("marketing_base"))
    depreciation_year = _num(s7.get("depreciation_year"))
    initial_cash = _num(s7.get("initial_cash")) if s7.get("initial_cash") is not None else _num(s0.get("current_cash"))

    chosen_key = s4_calc["chosen_scenario"]
    chosen_sc = s4.get("scenarios", {}).get(chosen_key, {})

    vol_g = _num(s7.get("volume_growth_pct")) if (s7.get("manual_premises") and s7.get("volume_growth_pct") is not None) else _num(chosen_sc.get("volume_pct"))
    price_g = _num(s7.get("price_increase_pct")) if (s7.get("manual_premises") and s7.get("price_increase_pct") is not None) else _num(chosen_sc.get("price_pct"))
    new_rev_y = _num(s7.get("new_revenue_year")) if (s7.get("manual_premises") and s7.get("new_revenue_year") is not None) else _num(chosen_sc.get("new_fronts"))

    inflation_pct = _num(s7.get("cost_inflation_pct"), 5.0)
    tax_plan_pct = _num(s7.get("tax_rate_plan_pct")) if s7.get("tax_rate_plan_pct") is not None else (
        _num(s6.get("applied_rate_pct")) if s6.get("applied") else s6_calc["rate_no_passthrough_pct"]
    )
    vc_red_default = 10.0 if "custo_variavel" in s1.get("selected_levers", []) else 0.0
    vc_red_pct = _num(s7.get("variable_cost_reduction_pct")) if s7.get("variable_cost_reduction_pct") is not None else vc_red_default

    # Seasonality weights
    seasonality = s7.get("seasonality") or "Estável"
    if s7.get("use_monthly_base_revenue") and sum(_num(x) for x in s7.get("monthly_base_revenue", [])) > 0:
        m_vals = [_num(x) for x in s7.get("monthly_base_revenue", [])[:12]]
        m_sum = sum(m_vals)
        weights = [v / m_sum for v in m_vals]
        base_rev = m_sum
    else:
        weights = SEASONALITY_WEIGHTS.get(seasonality, SEASONALITY_WEIGHTS["Estável"])

    # Revenue projection (supports Venda avulsa / Recorrente / Misto)
    rev_model = s0.get("revenue_model") or "Venda avulsa"
    rec_pct_share = (_num(s0.get("recurring_pct"), 50.0) / 100.0) if rev_model == "Misto" else (1.0 if rev_model == "Recorrente (assinatura, mensalidade, contrato)" else 0.0)
    rec_cfg = s7.get("recurring", {})
    has_recurring_inputs = rec_pct_share > 0 and _num(rec_cfg.get("active_customers_dec")) > 0 and _num(rec_cfg.get("avg_monthly_fee")) > 0

    cohort_monthly_rev = [0.0] * 12
    cohort_customers_dec = 0.0
    cohort_mrr_dec = 0.0
    cohort_breakeven_sales = 0.0
    if has_recurring_inputs:
        cust = _num(rec_cfg.get("active_customers_dec"))
        fee = _num(rec_cfg.get("avg_monthly_fee")) * (1.0 + _num(rec_cfg.get("fee_readjustment_pct")) / 100.0)
        churn_m = _num(rec_cfg.get("monthly_churn_pct")) / 100.0
        new_c = _num(rec_cfg.get("new_customers_month"))
        cohort_breakeven_sales = cust * churn_m
        for m in range(12):
            cust = max(0.0, cust * (1.0 - churn_m) + new_c)
            cohort_monthly_rev[m] = cust * fee
        cohort_customers_dec = cust
        cohort_mrr_dec = cohort_monthly_rev[11]

    non_rec_base = base_rev * (1.0 - rec_pct_share) if has_recurring_inputs else base_rev
    explicit_fat_g = (chosen_sc.get("indicator_growth_pct") or {}).get("faturamento")
    if (not s7.get("manual_premises")) and explicit_fat_g not in (None, ""):
        non_rec_total_year = non_rec_base * (1.0 + _num(explicit_fat_g) / 100.0) + new_rev_y
    else:
        non_rec_total_year = non_rec_base * (1.0 + vol_g / 100.0) * (1.0 + price_g / 100.0) + new_rev_y

    gross_rev_12m = []
    for m in range(12):
        r_m = non_rec_total_year * weights[m] + (cohort_monthly_rev[m] if has_recurring_inputs else 0.0)
        gross_rev_12m.append(r_m)

    stress_factor = 0.85 if s7.get("stress_test_minus_15") else 1.0
    gross_rev_12m = [r * stress_factor for r in gross_rev_12m]

    # Hiring growth model (Etapa 05 + Admin 1.6x + Leadership 1 per 10)
    team = s5_calc["team_totals"]
    extra_c = s5_calc["extra_hires"]["commercial"]
    extra_o = s5_calc["extra_hires"]["operations"]
    total_rev_plan = sum(gross_rev_12m)
    extra_admin = 1 if (base_rev > 0 and (total_rev_plan / base_rev) > 1.6) else 0
    projected_headcount = team["total"] + extra_c + extra_o + extra_admin
    needed_leaders = max(1, math.ceil(projected_headcount / 10.0)) if projected_headcount >= 10 else team["leadership"]
    extra_leadership = max(0, needed_leaders - team["leadership"])
    if team["total"] >= 10 and extra_leadership == 0 and total_rev_plan > base_rev * 1.15:
        extra_leadership = 1  # Gestor de operação ao escalar acima de 10 pessoas

    # Monthly hiring cost timeline
    hiring_cost_12m = [0.0] * 12
    hiring_events = []
    if extra_c > 0:
        cost_c = extra_c * 6500.0
        for m in range(1, 12):
            hiring_cost_12m[m] += cost_c
        hiring_events.append({"month": 2, "role": f"+{extra_c} Comercial", "monthly_cost": cost_c})
    if extra_o > 0:
        cost_o = extra_o * 5500.0
        for m in range(2, 12):
            hiring_cost_12m[m] += cost_o
        hiring_events.append({"month": 3, "role": f"+{extra_o} Operação", "monthly_cost": cost_o})
    if extra_leadership > 0:
        cost_l = extra_leadership * 11000.0
        for m in range(3, 12):  # Abr..Dez (index 3..11)
            hiring_cost_12m[m] += cost_l
        hiring_events.append({"month": 4, "role": f"+{extra_leadership} Gestor de operação", "monthly_cost": cost_l})
    if extra_admin > 0:
        cost_a = extra_admin * 4500.0
        for m in range(5, 12):
            hiring_cost_12m[m] += cost_a
        hiring_events.append({"month": 6, "role": f"+{extra_admin} Administrativo", "monthly_cost": cost_a})

    applied_hiring_12m = hiring_cost_12m if s7.get("apply_hiring_to_budget") else [0.0] * 12

    # Variable cost effective %
    eff_vc_pct = (
        vc_pct_base
        * (1.0 + inflation_pct / 100.0)
        * (1.0 - vc_red_pct / 100.0)
        / (1.0 + price_g / 100.0)
    )

    # Fixed monthly expenses
    payroll_m = (payroll_base * (1.0 + inflation_pct / 100.0)) / 12.0
    pro_labore_m = (pro_labore_base * (1.0 + inflation_pct / 100.0)) / 12.0
    other_fixed_m = (other_fixed_base * (1.0 + inflation_pct / 100.0)) / 12.0
    marketing_m = (marketing_base * (1.0 + max(inflation_pct, vol_g) / 100.0)) / 12.0
    dep_m = depreciation_year / 12.0

    # Debts (Tabela Price)
    debts_summary = []
    interest_12m = [0.0] * 12
    debt_payment_12m = [0.0] * 12
    if s7.get("has_debts"):
        for d in s7.get("debts", []):
            bal = _num(d.get("balance"))
            rate = _num(d.get("monthly_rate_pct"))
            inst = int(_num(d.get("remaining_installments"), 12))
            sched = _price_schedule(bal, rate, inst)
            debts_summary.append({
                "name": d.get("name", ""),
                "pmt": sched["pmt"],
                "total_interest_year": round(sum(sched["interest_12m"]), 2),
                "total_payment_year": round(sum(sched["payment_12m"]), 2),
            })
            for m in range(12):
                interest_12m[m] += sched["interest_12m"][m]
                debt_payment_12m[m] += sched["payment_12m"][m]

    # Regime IR/CSLL rule
    regime = s6.get("tax_regime") or s0.get("tax_regime") or "Simples Nacional"

    # Build DRE 12 months
    dre_rows_map: Dict[str, List[float]] = {
        "receita_bruta": [],
        "impostos": [],
        "custo_variavel": [],
        "margem_contribuicao": [],
        "folha": [],
        "novas_contratacoes": [],
        "pro_labore": [],
        "marketing": [],
        "outras_fixas": [],
        "ebitda": [],
        "depreciacao": [],
        "juros_divida": [],
        "lair": [],
        "ir_csll": [],
        "lucro_liquido": [],
    }

    for m in range(12):
        rev = gross_rev_12m[m]
        tax = rev * (tax_plan_pct / 100.0)
        vc = rev * (eff_vc_pct / 100.0)
        mc = rev - tax - vc
        hire = applied_hiring_12m[m]
        ebitda = mc - payroll_m - hire - pro_labore_m - marketing_m - other_fixed_m
        juros = interest_12m[m]
        lair = ebitda - dep_m - juros
        if regime == "Simples Nacional":
            ir_csll = 0.0
        elif regime == "Lucro Presumido":
            # Presunção serviços ~32% * (15% IR + 9% CSLL = 24% -> ~7.68% sobre receita ou sobre LAIR positivo)
            ir_csll = max(0.0, rev * 0.0768) if lair > 0 else 0.0
        else:  # Lucro Real
            ir_csll = max(0.0, lair * 0.24) + max(0.0, (lair - 20000.0) * 0.10)
        net = lair - ir_csll

        dre_rows_map["receita_bruta"].append(round(rev, 2))
        dre_rows_map["impostos"].append(round(tax, 2))
        dre_rows_map["custo_variavel"].append(round(vc, 2))
        dre_rows_map["margem_contribuicao"].append(round(mc, 2))
        dre_rows_map["folha"].append(round(payroll_m, 2))
        dre_rows_map["novas_contratacoes"].append(round(hire, 2))
        dre_rows_map["pro_labore"].append(round(pro_labore_m, 2))
        dre_rows_map["marketing"].append(round(marketing_m, 2))
        dre_rows_map["outras_fixas"].append(round(other_fixed_m, 2))
        dre_rows_map["ebitda"].append(round(ebitda, 2))
        dre_rows_map["depreciacao"].append(round(dep_m, 2))
        dre_rows_map["juros_divida"].append(round(juros, 2))
        dre_rows_map["lair"].append(round(lair, 2))
        dre_rows_map["ir_csll"].append(round(ir_csll, 2))
        dre_rows_map["lucro_liquido"].append(round(net, 2))

    # Build Cash Flow 12 months with PMR/PMP working-capital lags
    pmr = _num(s1.get("cycle", {}).get("pmr_days"), 30.0)
    pmp = _num(s1.get("cycle", {}).get("pmp_days"), 15.0)
    pmr_lag_months = max(0.0, min(2.0, pmr / 30.0))
    pmp_lag_months = max(0.0, min(2.0, pmp / 30.0))

    dec_base_rev = (base_rev / 12.0) * stress_factor
    dec_base_vc = dec_base_rev * (vc_pct_base / 100.0)
    dec_base_tax = dec_base_rev * (tax_base_pct / 100.0)

    def _lagged(series: List[float], prev_val: float, lag_m: float, idx: int) -> float:
        whole = int(math.floor(lag_m))
        frac = lag_m - whole
        idx_a = idx - whole
        idx_b = idx - whole - 1
        val_a = series[idx_a] if idx_a >= 0 else prev_val
        val_b = series[idx_b] if idx_b >= 0 else prev_val
        return val_a * (1.0 - frac) + val_b * frac

    capex_y = _num(s7.get("capex_year"))
    capex_m_idx = max(1, min(12, int(_num(s7.get("capex_month"), 4)))) - 1
    dist_m = _num(s7.get("profit_distribution_year")) / 12.0
    safety_months = _num(s7.get("min_safety_cash_months"), 1.0)

    cf_rows_map: Dict[str, List[float]] = {
        "saldo_inicial": [],
        "recebimentos": [],
        "fornecedores_cv": [],
        "impostos_caixa": [],
        "folha_total_caixa": [],
        "mkt_fixas_caixa": [],
        "ir_csll_caixa": [],
        "parcelas_divida": [],
        "investimentos": [],
        "distribuicao_socios": [],
        "saldo_final": [],
        "caixa_minimo_seguranca": [],
    }

    running_cash = initial_cash
    min_cash = float("inf")
    min_cash_month = 1

    for m in range(12):
        rec = _lagged(dre_rows_map["receita_bruta"], dec_base_rev, pmr_lag_months, m)
        forn = _lagged(dre_rows_map["custo_variavel"], dec_base_vc, pmp_lag_months, m)
        imp_cf = dre_rows_map["impostos"][m - 1] if m > 0 else dec_base_tax
        folha_cf = payroll_m + applied_hiring_12m[m] + pro_labore_m
        mkt_fix_cf = marketing_m + other_fixed_m
        ir_cf = dre_rows_map["ir_csll"][m]
        div_cf = debt_payment_12m[m]
        inv_cf = capex_y if m == capex_m_idx else 0.0
        end_cash = running_cash + rec - forn - imp_cf - folha_cf - mkt_fix_cf - ir_cf - div_cf - inv_cf - dist_m
        safety_cf = safety_months * (folha_cf + mkt_fix_cf)

        if end_cash < min_cash:
            min_cash = end_cash
            min_cash_month = m + 1

        cf_rows_map["saldo_inicial"].append(round(running_cash, 2))
        cf_rows_map["recebimentos"].append(round(rec, 2))
        cf_rows_map["fornecedores_cv"].append(round(forn, 2))
        cf_rows_map["impostos_caixa"].append(round(imp_cf, 2))
        cf_rows_map["folha_total_caixa"].append(round(folha_cf, 2))
        cf_rows_map["mkt_fixas_caixa"].append(round(mkt_fix_cf, 2))
        cf_rows_map["ir_csll_caixa"].append(round(ir_cf, 2))
        cf_rows_map["parcelas_divida"].append(round(div_cf, 2))
        cf_rows_map["investimentos"].append(round(inv_cf, 2))
        cf_rows_map["distribuicao_socios"].append(round(dist_m, 2))
        cf_rows_map["saldo_final"].append(round(end_cash, 2))
        cf_rows_map["caixa_minimo_seguranca"].append(round(safety_cf, 2))

        running_cash = end_cash

    dre_totals = {k: round(sum(v), 2) for k, v in dre_rows_map.items()}
    cf_totals = {
        k: (
            cf_rows_map["saldo_inicial"][0] if k == "saldo_inicial"
            else cf_rows_map["saldo_final"][11] if k == "saldo_final"
            else max(v) if k == "caixa_minimo_seguranca"
            else round(sum(v), 2)
        )
        for k, v in cf_rows_map.items()
    }

    threshold = _num(s7.get("contingency_cash_threshold"))
    trigger_in_plan = min_cash < threshold
    ebitda_margin = (dre_totals["ebitda"] / dre_totals["receita_bruta"] * 100.0) if dre_totals["receita_bruta"] > 0 else 0.0
    target_rev = s4_calc["chosen_metrics"]["revenue_target"]
    budget_vs_target_pct = ((dre_totals["receita_bruta"] - target_rev) / target_rev * 100.0) if target_rev > 0 else 0.0
    capital_needed = max(0.0, -min_cash) if min_cash < 0 else 0.0

    return {
        "effective_vc_pct": round(eff_vc_pct, 2),
        "tax_rate_plan_pct": round(tax_plan_pct, 2),
        "cohort": {
            "enabled": has_recurring_inputs,
            "customers_dec": round(cohort_customers_dec, 1),
            "mrr_dec": round(cohort_mrr_dec, 2),
            "recurring_revenue_year": round(sum(cohort_monthly_rev), 2),
            "breakeven_new_customers_month": round(cohort_breakeven_sales, 2),
        },
        "debts": debts_summary,
        "hiring": {
            "events": hiring_events,
            "total_cost_year": round(sum(hiring_cost_12m), 2),
            "applied": bool(s7.get("apply_hiring_to_budget")),
            "projected_headcount": team["total"] + extra_c + extra_o + extra_admin + extra_leadership,
            "payroll_ratio_base_pct": round((payroll_base / base_rev * 100.0), 1) if base_rev > 0 else 0.0,
            "payroll_ratio_plan_pct": round(((dre_totals["folha"] + dre_totals["novas_contratacoes"]) / dre_totals["receita_bruta"] * 100.0), 1) if dre_totals["receita_bruta"] > 0 else 0.0,
        },
        "dre": {
            "months": dre_rows_map,
            "totals": dre_totals,
        },
        "cashflow": {
            "months": cf_rows_map,
            "totals": cf_totals,
        },
        "summary": {
            "revenue_total": dre_totals["receita_bruta"],
            "budget_vs_target_pct": round(budget_vs_target_pct, 1),
            "ebitda_total": dre_totals["ebitda"],
            "ebitda_margin_pct": round(ebitda_margin, 1),
            "net_income_total": dre_totals["lucro_liquido"],
            "min_cash_balance": round(min_cash, 2),
            "min_cash_month": min_cash_month,
            "min_cash_month_name": MONTH_NAMES[min_cash_month - 1],
            "capital_needed": round(capital_needed, 2),
            "trigger_in_plan": trigger_in_plan,
        },
    }


def _semaphore(budgeted: float, actual: Optional[float], higher_is_better: bool) -> Dict[str, Any]:
    if actual is None:
        return {"variance": None, "variance_pct": None, "status": "Sem lançamento", "unfavorable_pct": 0.0}
    diff = actual - budgeted
    pct = (diff / abs(budgeted) * 100.0) if budgeted != 0 else 0.0
    # Unfavorable %: positive when bad
    unfav = (-pct) if higher_is_better else pct
    if unfav <= 5.0:
        status = "No plano"
    elif unfav <= 15.0:
        status = "Atenção"
    else:
        status = "Fora do plano"
    return {
        "variance": round(diff, 2),
        "variance_pct": round(pct, 1),
        "status": status,
        "unfavorable_pct": round(max(0.0, unfav), 1),
    }


def compute_stage_11(stage_data: Dict[str, Any], s7_calc: Dict[str, Any]) -> Dict[str, Any]:
    s7 = stage_data.get("stage_07", {})
    s11 = stage_data.get("stage_11", {})
    months_input = s11.get("months", {})

    dre_m = s7_calc["dre"]["months"]
    tax_rate = s7_calc["tax_rate_plan_pct"] / 100.0
    threshold = _num(s7.get("contingency_cash_threshold"))
    plan_b = s7.get("contingency_plan", "")

    months_report = []
    launched_count = 0
    ytd_budget_rev = 0.0
    ytd_actual_rev = 0.0
    ytd_budget_ebitda = 0.0
    ytd_actual_ebitda = 0.0
    reprojected_rev = 0.0
    reprojected_ebitda = 0.0

    for m in range(1, 13):
        idx = m - 1
        inp = months_input.get(str(m), {})

        b_rev = dre_m["receita_bruta"][idx]
        b_tax = dre_m["impostos"][idx]
        b_vc = dre_m["custo_variavel"][idx]
        b_folha = dre_m["folha"][idx] + dre_m["novas_contratacoes"][idx] + dre_m["pro_labore"][idx]
        b_mkt = dre_m["marketing"][idx]
        b_fix = dre_m["outras_fixas"][idx]
        b_ebitda = dre_m["ebitda"][idx]

        a_rev = inp.get("revenue")
        a_tax = inp.get("taxes")
        a_vc = inp.get("variable_cost")
        a_folha = inp.get("payroll_prolabore")
        a_mkt = inp.get("marketing")
        a_fix = inp.get("other_fixed")
        a_cash = inp.get("ending_cash")

        has_any = any(v is not None and v != "" for v in [a_rev, a_tax, a_vc, a_folha, a_mkt, a_fix])
        if has_any:
            launched_count += 1
            r_val = _num(a_rev)
            t_val = _num(a_tax) if (a_tax is not None and a_tax != "") else (r_val * tax_rate)
            vc_val = _num(a_vc)
            f_val = _num(a_folha)
            m_val = _num(a_mkt)
            fx_val = _num(a_fix)
            a_ebitda = round(r_val - t_val - vc_val - f_val - m_val - fx_val, 2)

            ytd_budget_rev += b_rev
            ytd_actual_rev += r_val
            ytd_budget_ebitda += b_ebitda
            ytd_actual_ebitda += a_ebitda
            reprojected_rev += r_val
            reprojected_ebitda += a_ebitda
        else:
            a_ebitda = None
            reprojected_rev += b_rev
            reprojected_ebitda += b_ebitda

        lines = [
            {"code": "receita_bruta", "label": "Receita bruta", "budgeted": b_rev, "actual": _num(a_rev) if (a_rev is not None and a_rev != "") else None, **_semaphore(b_rev, _num(a_rev) if (a_rev is not None and a_rev != "") else None, True)},
            {"code": "impostos", "label": "Impostos sobre receita", "budgeted": b_tax, "actual": _num(a_tax) if (a_tax is not None and a_tax != "") else None, **_semaphore(b_tax, _num(a_tax) if (a_tax is not None and a_tax != "") else None, False)},
            {"code": "custo_variavel", "label": "Custo variável", "budgeted": b_vc, "actual": _num(a_vc) if (a_vc is not None and a_vc != "") else None, **_semaphore(b_vc, _num(a_vc) if (a_vc is not None and a_vc != "") else None, False)},
            {"code": "folha_prolabore", "label": "Folha, contratações e pró-labore", "budgeted": round(b_folha, 2), "actual": _num(a_folha) if (a_folha is not None and a_folha != "") else None, **_semaphore(b_folha, _num(a_folha) if (a_folha is not None and a_folha != "") else None, False)},
            {"code": "marketing", "label": "Marketing", "budgeted": b_mkt, "actual": _num(a_mkt) if (a_mkt is not None and a_mkt != "") else None, **_semaphore(b_mkt, _num(a_mkt) if (a_mkt is not None and a_mkt != "") else None, False)},
            {"code": "outras_fixas", "label": "Outras despesas fixas", "budgeted": b_fix, "actual": _num(a_fix) if (a_fix is not None and a_fix != "") else None, **_semaphore(b_fix, _num(a_fix) if (a_fix is not None and a_fix != "") else None, False)},
            {"code": "ebitda", "label": "(=) EBITDA", "budgeted": b_ebitda, "actual": a_ebitda, **_semaphore(b_ebitda, a_ebitda, True)},
        ]

        # Largest unfavorable variance (excluding EBITDA summary)
        worst = None
        for ln in lines[:-1]:
            if ln["actual"] is not None and ln["unfavorable_pct"] > 5.0:
                if worst is None or ln["unfavorable_pct"] > worst["unfavorable_pct"]:
                    worst = ln

        if not has_any:
            reading = "Nenhum lançamento realizado neste mês ainda. Preencha até o dia 10 do mês seguinte."
        elif worst:
            sign = "+" if (worst["variance_pct"] or 0) > 0 else ""
            reading = f"{worst['label']} é o maior desvio desfavorável do mês ({sign}{worst['variance_pct']}%). Leve para a reunião mensal de resultado e acione correção."
        else:
            reading = "Mês dentro da faixa planejada em todas as linhas principais da DRE."

        cash_val = _num(a_cash) if (a_cash is not None and a_cash != "") else None
        trigger_fired = (cash_val is not None) and (threshold > 0) and (cash_val < threshold)

        months_report.append({
            "month": m,
            "month_name": MONTH_NAMES[idx],
            "has_data": has_any,
            "lines": lines,
            "reading": reading,
            "ending_cash": cash_val,
            "trigger_fired": trigger_fired,
            "trigger_threshold": threshold,
            "contingency_plan": plan_b,
            "premise_status": inp.get("premise_status", ["", "", ""]),
        })

    return {
        "launched_months": launched_count,
        "months": months_report,
        "ytd": {
            "budget_revenue": round(ytd_budget_rev, 2),
            "actual_revenue": round(ytd_actual_rev, 2),
            "revenue_variance_pct": round(((ytd_actual_rev - ytd_budget_rev) / ytd_budget_rev * 100.0), 1) if ytd_budget_rev > 0 else 0.0,
            "budget_ebitda": round(ytd_budget_ebitda, 2),
            "actual_ebitda": round(ytd_actual_ebitda, 2),
            "ebitda_variance_pct": round(((ytd_actual_ebitda - ytd_budget_ebitda) / abs(ytd_budget_ebitda) * 100.0), 1) if ytd_budget_ebitda != 0 else 0.0,
            "reprojected_year_revenue": round(reprojected_rev, 2),
            "reprojected_year_ebitda": round(reprojected_ebitda, 2),
        },
    }


def compute_full_plan(stage_data: Dict[str, Any]) -> Dict[str, Any]:
    s1 = compute_stage_01(stage_data)
    s4 = compute_stage_04(stage_data)
    s5 = compute_stage_05(stage_data, s4)
    s6 = compute_stage_06(stage_data, s4)
    s7 = compute_stage_07(stage_data, s1, s4, s5, s6)
    s11 = compute_stage_11(stage_data, s7)
    return {
        "stage_01": s1,
        "stage_04": s4,
        "stage_05": s5,
        "stage_06": s6,
        "stage_07": s7,
        "stage_11": s11,
    }

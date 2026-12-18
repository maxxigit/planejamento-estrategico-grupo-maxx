from app.engine.calculations import default_stage_data, compute_full_plan, suggest_scenarios_from_diagnostic
from app.engine.consistency import compute_stage_10_analytics
from app.engine.exports import generate_excel_workbook, generate_one_page_pdf


def _sample_full_plan():
    d = default_stage_data("Grupo Maxx Tech", "Tecnologia e automação · projetos e implantação", 2027)
    d["stage_00"].update({
        "revenue_base": 1200000.0,
        "contribution_margin_pct": 50.0,
        "ebitda_base": 240000.0,
        "current_cash": 150000.0,
        "total_debt": 100000.0,
        "avg_ticket": 10000.0,
        "active_customers": 40,
        "team_size": 10,
        "revenue_model": "Misto",
        "recurring_pct": 50.0,
        "tax_regime": "Simples Nacional",
        "partner_withdrawals": 120000.0,
        "debt_payments_base": 40000.0,
        "data_source": "Gerencial (controle interno)",
        "base_year_score": 7,
    })
    d["stage_01"]["channels"][0] = {
        "name": "Inbound",
        "revenue_pct": 100.0,
        "leads_month": 100.0,
        "conversion_pct": 10.0,
        "ticket": 10000.0,
        "media_month": 5000.0,
    }
    d["stage_01"]["levers_inputs"].update({
        "leads_year": 1200.0,
        "conversion_pct": 10.0,
        "avg_ticket": 10000.0,
        "purchases_per_year": 1.0,
        "churn_pct": 20.0,
        "price_elasticity_drop_pct": 5.0,
        "taxes_commissions_pct": 10.0,
        "variable_cost_unit": 4000.0,
        "cost_per_lead": 50.0,
        "fixed_expenses_year": 300000.0,
    })
    d["stage_01"]["selected_levers"] = ["ticket", "conversao", "custo_variavel"]
    d["stage_01"]["cycle"] = {"pmr_days": 30.0, "pme_days": 0.0, "pmp_days": 15.0}

    d["stage_03"]["ambition_plan_year_revenue"] = 1500000.0
    d["stage_04"]["scenarios"] = suggest_scenarios_from_diagnostic(d)
    d["stage_04"]["chosen_scenario"] = "base"

    d["stage_05"].update({
        "repeat_base_pct": 50.0,
        "new_sale_ticket": 10000.0,
        "lead_conversion_pct": 10.0,
        "current_leads_month": 100.0,
        "team_commercial": 3,
        "team_operations": 5,
        "team_admin": 1,
        "team_leadership": 1,
        "closers_count": 3,
        "sales_per_closer_month": 5.0,
        "ops_slack_pct": 20.0,
        "owner_hours_now": 40.0,
        "owner_hours_limit": 60.0,
    })
    d["stage_06"].update({
        "tax_regime": "Simples Nacional",
        "simples_mode": "Dentro do DAS (Simples tradicional)",
        "b2b_sales_pct": 80.0,
        "tax_rate_base_pct": 10.0,
        "applied_rate_pct": 10.0,
        "applied": True,
    })
    d["stage_07"].update({
        "payroll_base": 180000.0,
        "pro_labore_base": 60000.0,
        "other_fixed_base": 60000.0,
        "marketing_base": 60000.0,
        "depreciation_year": 12000.0,
        "cost_inflation_pct": 5.0,
        "recurring": {
            "active_customers_dec": 20,
            "avg_monthly_fee": 2500.0,
            "monthly_churn_pct": 2.0,
            "new_customers_month": 1.0,
            "fee_readjustment_pct": 10.0,
        },
        "has_debts": True,
        "debts": [
            {"name": "Capital de giro", "balance": 100000.0, "monthly_rate_pct": 1.0, "remaining_installments": 12},
        ],
        "capex_year": 24000.0,
        "capex_month": 4,
        "profit_distribution_year": 60000.0,
        "min_safety_cash_months": 1.0,
        "contingency_cash_threshold": 50000.0,
        "contingency_plan": "Congelar contratações e cortar 30% de marketing",
        "apply_hiring_to_budget": True,
    })
    d["stage_08"]["objectives"][0]["title"] = "Crescer margem B2B"
    d["stage_08"]["objectives"][0]["krs"][0] = {"metric": "Share B2B para 85%", "owner": "Gestor Comercial"}
    d["stage_09"]["actions_by_objective"][0][0] = {
        "what": "Renegociar fornecedores-chave",
        "who": "Gestor de Operação",
        "when": "Jan/27",
        "where": "Operação",
        "how": "Cotação com 3 novos parceiros",
        "cost": 10000.0,
        "ice_i": 8,
        "ice_c": 8,
        "ice_e": 9,
    }
    d["stage_11"]["months"]["1"] = {
        "revenue": 100000.0,
        "taxes": None,  # Deve estimar 10% = 10.000 no EBITDA
        "variable_cost": 48000.0,
        "payroll_prolabore": 21000.0,
        "marketing": 5500.0,
        "other_fixed": 5250.0,
        "ending_cash": 45000.0,  # Abaixo do gatilho de 50.000
        "premise_status": ["No trilho", "Atenção", "No trilho"],
    }
    return d


def test_stage_01_profit_levers_and_cycle():
    d = _sample_full_plan()
    comp = compute_full_plan(d)
    s1 = comp["stage_01"]

    assert s1["baseline"]["revenue"] == 1200000.0
    assert s1["baseline"]["contribution_margin_pct"] == 50.0
    assert s1["baseline"]["operating_profit"] == 240000.0

    by_code = {x["code"]: x["profit_delta"] for x in s1["levers"]}
    assert abs(by_code["ticket"] - 72600.0) < 1.0
    assert abs(by_code["conversao"] - 60000.0) < 1.0
    assert abs(by_code["leads"] - 54000.0) < 1.0
    assert abs(by_code["custo_variavel"] - 48000.0) < 1.0
    assert abs(by_code["despesas_fixas"] - 30000.0) < 1.0
    assert abs(by_code["churn"] - 12000.0) < 1.0

    # Combined multiplicative effect of Ticket +10%, Conversão +10%, CV -10%
    assert abs(s1["combined"]["profit_delta"] - 190020.0) < 1.0
    assert abs(s1["combined"]["max_volume_loss_pct"] - 15.3) <= 0.1

    # Cash cycle
    assert s1["cycle"]["cycle_days"] == 15.0
    assert abs(s1["cycle"]["working_capital_locked"] - 50000.0) < 1.0
    assert s1["cycle"]["cash_after_partners_debt"] == 80000.0


def test_stage_04_05_06_07_10_11_pipeline():
    d = _sample_full_plan()
    comp = compute_full_plan(d)

    # Stage 04
    assert comp["stage_04"]["scenarios"]["piso"]["revenue_target"] == 1323000.0
    assert comp["stage_04"]["scenarios"]["base"]["revenue_target"] == 1452000.0
    assert comp["stage_04"]["scenarios"]["desafio"]["revenue_target"] == 1845000.0

    # Stage 05
    assert comp["stage_05"]["new_sales_year"] == 85
    assert comp["stage_05"]["leads_year"] == 852
    assert comp["stage_05"]["verdict"]["code"] == "cabe"

    # Stage 06
    assert comp["stage_06"]["b2b_das_warning"] is True
    assert comp["stage_06"]["rate_no_passthrough_pct"] == 10.0

    # Stage 07 Price table & DRE/Cash Flow
    assert abs(comp["stage_07"]["debts"][0]["pmt"] - 8884.88) < 0.1
    assert comp["stage_07"]["dre"]["totals"]["receita_bruta"] > 1450000.0
    assert comp["stage_07"]["dre"]["totals"]["ebitda"] > 300000.0
    assert comp["stage_07"]["cashflow"]["months"]["recebimentos"][0] == 100000.0  # 30-day PMR lag from Dec/26

    # Stage 10 Consistency & ICE
    s10 = compute_stage_10_analytics(d, comp)
    assert len(s10["consistency_checks"]) == 7
    assert s10["ice_ranking"][0]["ice_score"] == 576

    # Stage 11 Forecast vs Realizado
    jan = comp["stage_11"]["months"][0]
    assert jan["has_data"] is True
    assert jan["trigger_fired"] is True  # 45k < 50k
    ebitda_line = [ln for ln in jan["lines"] if ln["code"] == "ebitda"][0]
    assert ebitda_line["actual"] == 10250.0  # 100k - 10k est tax - 48k - 21k - 5.5k - 5.25k
    assert ebitda_line["status"] == "Fora do plano"


def test_exports_excel_and_pdf():
    d = _sample_full_plan()
    xlsx_bytes = generate_excel_workbook("Grupo Maxx Tech", 2027, d)
    pdf_bytes = generate_one_page_pdf("Grupo Maxx Tech", 2027, d)
    assert xlsx_bytes[:2] == b"PK"  # Valid ZIP/XLSX
    assert pdf_bytes[:4] == b"%PDF"  # Valid PDF


def test_stage_04_company_indicators_and_linked_okrs():
    d = _sample_full_plan()
    d["stage_04"]["indicators_base"] = {
        "valor_ganho": 2000000.0,
        "faturamento": 1200000.0,
        "recebimento": 1100000.0,
        "contratos": 80,
    }
    d["stage_04"]["custom_indicators"] = [
        {"code": "custom_1", "label": "Ticket Médio Contratos", "unit": "currency", "base_value": 15000.0},
        {"code": "custom_2", "label": "NPS Clientes", "unit": "count", "base_value": 70},
    ]
    d["stage_04"]["scenarios"]["base"]["indicator_growth_pct"] = {
        "valor_ganho": 25.0,
        "faturamento": 30.0,
        "recebimento": 20.0,
        "contratos": 15.0,
        "custom_1": 10.0,
        "custom_2": 10.0,
    }
    comp = compute_full_plan(d)
    by_ind = {i["code"]: i for i in comp["stage_04"]["chosen_indicators"]}
    assert by_ind["valor_ganho"]["target_value"] == 2500000.0
    assert by_ind["faturamento"]["target_value"] == 1560000.0
    assert by_ind["recebimento"]["target_value"] == 1320000.0
    assert by_ind["contratos"]["target_value"] == 92.0
    assert by_ind["custom_1"]["target_value"] == 16500.0
    assert by_ind["custom_2"]["target_value"] == 77.0
    assert comp["stage_04"]["chosen_metrics"]["revenue_target"] == 1560000.0

    # Default Stage 08 links 4 goals with 3 OKRs each
    assert len(d["stage_08"]["objectives"]) == 4
    assert all(len(obj["krs"]) == 3 for obj in d["stage_08"]["objectives"])

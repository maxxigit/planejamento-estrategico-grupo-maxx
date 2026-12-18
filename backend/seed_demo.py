"""
Cria uma simulação completa com dados fictícios realistas para o
Planejamento Estratégico Grupo Maxx (2 empresas no mesmo ambiente via filtro):
  - Empresa 1: Grupo Maxx · Operações B2B (11/11 etapas, Orçamento Travado, 3 meses de Forecast)
  - Empresa 2: Grupo Maxx · Serviços & Locação (Etapas 00 a 04 preenchidas para testar o filtro)

Uso:
  python seed_demo.py --url http://127.0.0.1:8000
"""
from __future__ import annotations
import argparse
import httpx

DEMO_EMAIL = "simulacao@grupomaxx.com.br"
DEMO_PASSWORD = "maxx2027"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8000", help="URL base do servidor")
    args = parser.parse_args()
    base = args.url.rstrip("/")

    with httpx.Client(base_url=base, timeout=30.0) as client:
        # 1. Login ou Registro da conta de simulação
        login_res = client.post("/api/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD})
        if login_res.status_code == 200:
            token = login_res.json()["access_token"]
            print("Conta de simulação já existente — atualizando dados...")
        else:
            reg_res = client.post(
                "/api/auth/register",
                json={
                    "name": "Diretoria Simulação",
                    "company_name": "Grupo Maxx · Operações B2B",
                    "second_company_name": "Grupo Maxx · Serviços & Locação",
                    "email": DEMO_EMAIL,
                    "password": DEMO_PASSWORD,
                    "plan_year": 2027,
                },
            )
            reg_res.raise_for_status()
            token = reg_res.json()["access_token"]
            print("Conta de simulação criada com as 2 empresas do Grupo Maxx!")

        headers = {"Authorization": f"Bearer {token}"}
        me = client.get("/api/auth/me", headers=headers).json()
        companies = me["companies"]
        plan1_id = companies[0]["plans"][0]["id"]
        plan2_id = companies[1]["plans"][0]["id"] if len(companies) > 1 else None

        # =====================================================================
        # EMPRESA 1: Grupo Maxx · Operações B2B (Fluxo 100% Completo: 00 -> 11)
        # =====================================================================
        p1 = client.get(f"/api/plans/{plan1_id}", headers=headers).json()
        d1 = p1["stage_data"]

        # Etapa 00 · Ficha da Empresa
        d1["stage_00"].update({
            "company_name": "Grupo Maxx · Operações B2B",
            "business_model": "Serviços B2B",
            "is_group_member": "Sim",
            "revenue_base": 4800000.0,
            "contribution_margin_pct": 48.0,
            "ebitda_base": 960000.0,
            "current_cash": 620000.0,
            "total_debt": 380000.0,
            "avg_ticket": 24000.0,
            "active_customers": 120,
            "team_size": 28,
            "revenue_model": "Misto",
            "recurring_pct": 60.0,
            "tax_regime": "Lucro Presumido",
            "partner_withdrawals": 360000.0,
            "debt_payments_base": 140000.0,
            "data_source": "Gerencial (controle interno)",
            "base_year_score": 8,
            "score_justification": "Crescimento sólido na carteira B2B, mas ainda com dependência alta de indicação e margem pressionada em contratos antigos.",
        })
        client.put(f"/api/plans/{plan1_id}/stages/0", headers=headers, json={"data": d1["stage_00"], "mark_completed": True}).raise_for_status()

        # Etapa 01 · Diagnóstico 360°
        d1["stage_01"].update({
            "lenses": {
                "cliente_produto": {
                    "works": "Alta retenção e NPS forte nos contratos corporativos recorrentes",
                    "blocks": "Baixa penetração de upsell nos clientes da base ativa",
                    "root_cause": "Falta de playbook estruturado de pós-venda e revisão trimestral de conta",
                    "implication": "Criar esteira de expansão de carteira e reajuste anual disciplinado em 2027",
                },
                "financeiro": {
                    "works": "Caixa positivo e baixo nível de inadimplência (< 1,5%)",
                    "blocks": "Prazo médio de recebimento alongado em grandes contas",
                    "root_cause": "Negociação comercial sem travas de faturamento e medição",
                    "implication": "Reduzir PMR de 35 para 25 dias e travar orçamento mensal",
                },
                "comercial": {
                    "works": "Taxa de fechamento excelente quando o lead chega qualificado",
                    "blocks": "Volume irregular de leads outbound e dependência de indicação",
                    "root_cause": "Prospecção ativa sem cadência semanal nem metas por canal",
                    "implication": "Estruturar máquina outbound B2B previsível",
                },
                "operacao_pessoas": {
                    "works": "Equipe técnica experiente com baixa rotatividade",
                    "blocks": "Gargalo de gestão intermediária quando volume cresce acima de 15%",
                    "root_cause": "Decisões operacionais ainda concentradas na diretoria",
                    "implication": "Formar liderança operacional e implantar rituais quinzenais",
                },
            },
            "bottleneck_level": "Tático",
            "daily_signal": "Temos demanda e reputação, mas falta cadência mensal entre comercial, entrega e orçamento.",
            "channels": [
                {"name": "Inbound B2B", "revenue_pct": 45.0, "leads_month": 85.0, "conversion_pct": 12.0, "ticket": 24000.0, "media_month": 12000.0},
                {"name": "Outbound Ativo", "revenue_pct": 35.0, "leads_month": 60.0, "conversion_pct": 10.0, "ticket": 28000.0, "media_month": 9000.0},
                {"name": "Indicação / Base", "revenue_pct": 20.0, "leads_month": 25.0, "conversion_pct": 24.0, "ticket": 22000.0, "media_month": 2000.0},
            ],
            "levers_inputs": {
                "leads_year": 2040.0,
                "conversion_pct": 10.0,
                "avg_ticket": 24000.0,
                "purchases_per_year": 1.0,
                "churn_pct": 14.0,
                "price_elasticity_drop_pct": 5.0,
                "taxes_commissions_pct": 14.5,
                "variable_cost_unit": 9000.0,
                "cost_per_lead": 135.0,
                "fixed_expenses_year": 1150000.0,
            },
            "selected_levers": ["ticket", "conversao", "custo_variavel"],
            "lever_cards": {
                "ticket": {
                    "premise": "Reajustar tabela em 10% com novo pacote de SLA premium",
                    "origin": "Decisão",
                    "owner": "Diretor Comercial",
                    "risk": "Resistência de contratos antigos no reajuste",
                    "depends_on": "Apresentação de valor entregue por cliente",
                },
                "conversao": {
                    "premise": "Implantar qualificação prévia e follow-up estruturado em CRM",
                    "origin": "Histórico",
                    "owner": "Líder de Vendas",
                    "risk": "Baixa adesão do time ao CRM",
                    "depends_on": "Treinamento comercial em Jan/27",
                },
                "custo_variavel": {
                    "premise": "Renegociar fornecedores-chave e padronizar escopo de entrega",
                    "origin": "Decisão",
                    "owner": "Gerente de Operações",
                    "risk": "Queda de qualidade se cortar insumos críticos",
                    "depends_on": "Homologação de 2 fornecedores alternativos",
                },
            },
            "cycle": {"pmr_days": 35.0, "pme_days": 0.0, "pmp_days": 15.0},
        })
        client.put(f"/api/plans/{plan1_id}/stages/1", headers=headers, json={"data": d1["stage_01"], "mark_completed": True}).raise_for_status()

        # Etapa 02 · SWOT e Riscos (com 4 forças + 4 fraquezas em posições variadas no Plano Cartesiano!)
        d1["stage_02"] = {
            "strengths": [
                {"text": "Alta retenção e reputação consolidada no B2B", "origin": "Cliente e produto", "evidence": 5, "impact": 5},
                {"text": "Margem saudável e caixa livre positivo", "origin": "Financeiro", "evidence": 5, "impact": 4},
                {"text": "Equipe técnica sênior com baixo turnover", "origin": "Operação e pessoas", "evidence": 4, "impact": 4},
                {"text": "Marca reconhecida regionalmente", "origin": "Comercial", "evidence": 2, "impact": 2},
            ],
            "weaknesses": [
                {"text": "Dependência alta de indicação para novos contratos", "origin": "Comercial", "evidence": 5, "impact": 5},
                {"text": "Baixo upsell na base ativa de 120 clientes", "origin": "Cliente e produto", "evidence": 4, "impact": 4},
                {"text": "PMR alongado pressionando capital de giro", "origin": "Financeiro", "evidence": 4, "impact": 3},
                {"text": "Processos administrativos ainda manuais", "origin": "Operação e pessoas", "evidence": 2, "impact": 2},
            ],
            "opportunities": [
                "Demanda por serviços recorrentes",
                "IA e automação de processos",
                "Reforma: clientes empresa buscam fornecedor que gera crédito",
            ],
            "threats": [
                "Custo e escassez de mão de obra",
                "Juros altos e crédito caro",
                "Guerra de preço e pressão de margem",
            ],
            "tows": {
                "attack": "Usar a reputação B2B e a geração de crédito tributário para conquistar contratos recorrentes de ticket maior em médias e grandes empresas.",
                "fix": "Estruturar outbound ativo e rotina de upsell na base para eliminar a dependência de indicação.",
                "protect": "Blindar margem com reajuste contratual + padronização de entrega e manter caixa mínimo de segurança acima do gatilho.",
            },
        }
        client.put(f"/api/plans/{plan1_id}/stages/2", headers=headers, json={"data": d1["stage_02"], "mark_completed": True}).raise_for_status()

        # Etapa 03 · Visão e Escolhas
        d1["stage_03"] = {
            "where_to_play": "Empresas B2B de médio e grande porte com contratos recorrentes anuais e soluções integradas.",
            "how_to_win": "SLA garantido, equipe técnica própria de alta senioridade e atendimento consultivo próximo.",
            "renunciations": "Não aceitaremos projetos pontuais de baixa margem (< 35%) nem clientes fora da nossa região de cobertura logística.",
            "vision_long_term": "Ser referência regional em soluções corporativas B2B com receita previsível e margem EBITDA acima de 24% até 2030.",
            "ambition_long_term_revenue": 12000000.0,
            "ambition_plan_year_revenue": 6000000.0,
            "purpose": "Impulsionar a eficiência operacional das empresas parceiras com confiabilidade e proximidade.",
            "values": "Transparência, disciplina em números, foco no cliente e execução com dono.",
        }
        client.put(f"/api/plans/{plan1_id}/stages/3", headers=headers, json={"data": d1["stage_03"], "mark_completed": True}).raise_for_status()

        # Etapa 04 · Metas em Cenários + 4 Indicadores (Valor Ganho, Faturamento, Recebimento, Contratos)
        d1["stage_04"] = {
            "chosen_scenario": "base",
            "indicators_base": {
                "valor_ganho": 5600000.0,
                "faturamento": 4800000.0,
                "recebimento": 4550000.0,
                "contratos": 200,
            },
            "scenarios": {
                "piso": {
                    "volume_pct": 6.0,
                    "price_pct": 5.0,
                    "new_fronts": 0.0,
                    "ebitda_margin_pct": 20.0,
                    "origin_volume": "Histórico",
                    "origin_price": "Decisão",
                    "origin_new": "",
                    "indicator_growth_pct": {"valor_ganho": 10.0, "faturamento": 11.3, "recebimento": 12.0, "contratos": 8.0},
                },
                "base": {
                    "volume_pct": 12.0,
                    "price_pct": 10.0,
                    "new_fronts": 0.0,
                    "ebitda_margin_pct": 22.5,
                    "origin_volume": "Histórico",
                    "origin_price": "Decisão",
                    "origin_new": "",
                    "indicator_growth_pct": {"valor_ganho": 25.0, "faturamento": 23.2, "recebimento": 24.0, "contratos": 18.0},
                },
                "desafio": {
                    "volume_pct": 25.0,
                    "price_pct": 12.0,
                    "new_fronts": 400000.0,
                    "ebitda_margin_pct": 25.0,
                    "origin_volume": "Aposta",
                    "origin_price": "Decisão",
                    "origin_new": "Aposta",
                    "indicator_growth_pct": {"valor_ganho": 42.0, "faturamento": 48.0, "recebimento": 45.0, "contratos": 32.0},
                },
            },
            "critical_premises": [
                {"premise": "Manter conversão acima de 12% no funil outbound B2B", "early_indicator": "Taxa de conversão semanal no CRM"},
                {"premise": "Churn mensal da carteira recorrente abaixo de 2%", "early_indicator": "NPS e alertas de risco de cancelamento"},
                {"premise": "Reduzir prazo médio de recebimento para até 28 dias", "early_indicator": "Aging de recebíveis e PMR mensal"},
            ],
        }
        client.put(f"/api/plans/{plan1_id}/stages/4", headers=headers, json={"data": d1["stage_04"], "mark_completed": True}).raise_for_status()

        # Etapa 05 · Motor de Receita e Capacidade
        d1["stage_05"] = {
            "repeat_base_pct": 60.0,
            "new_sale_ticket": 26000.0,
            "lead_conversion_pct": 12.0,
            "current_leads_month": 170.0,
            "team_commercial": 6,
            "team_operations": 16,
            "team_admin": 3,
            "team_leadership": 3,
            "closers_count": 4,
            "sales_per_closer_month": 4.0,
            "ramp_up_months": 3,
            "ops_slack_pct": 20.0,
            "owner_hours_now": 30.0,
            "owner_hours_limit": 45.0,
        }
        client.put(f"/api/plans/{plan1_id}/stages/5", headers=headers, json={"data": d1["stage_05"], "mark_completed": True}).raise_for_status()

        # Etapa 06 · Impostos 2027
        d1["stage_06"] = {
            "tax_regime": "Lucro Presumido",
            "simples_mode": "Dentro do DAS (Simples tradicional)",
            "b2b_sales_pct": 85.0,
            "tax_rate_base_pct": 14.5,
            "sector_reduction": "Sem redução",
            "cbs_rate_pct": 11.3,
            "credit_purchases_pct": 35.0,
            "segment": "Serviços",
            "applied_mode": "com_repasse",
            "applied_rate_pct": 14.5,
            "applied": True,
        }
        client.put(f"/api/plans/{plan1_id}/stages/6", headers=headers, json={"data": d1["stage_06"], "mark_completed": True}).raise_for_status()

        # Etapa 07 · Orçamento e Caixa + Trava do Orçamento
        d1["stage_07"].update({
            "payroll_base": 920000.0,
            "pro_labore_base": 180000.0,
            "other_fixed_base": 240000.0,
            "marketing_base": 276000.0,
            "depreciation_year": 48000.0,
            "seasonality": "Forte no fim do ano",
            "cost_inflation_pct": 5.0,
            "recurring": {
                "active_customers_dec": 75,
                "avg_monthly_fee": 3200.0,
                "monthly_churn_pct": 1.8,
                "new_customers_month": 4.0,
                "fee_readjustment_pct": 8.0,
            },
            "has_debts": True,
            "debts": [
                {"name": "Capital de Giro Banco A", "balance": 260000.0, "monthly_rate_pct": 1.15, "remaining_installments": 24},
                {"name": "Financiamento Frota/Equip.", "balance": 120000.0, "monthly_rate_pct": 0.95, "remaining_installments": 18},
                {"name": "", "balance": 0.0, "monthly_rate_pct": 0.0, "remaining_installments": 12},
            ],
            "capex_year": 180000.0,
            "capex_month": 4,
            "profit_distribution_year": 240000.0,
            "min_safety_cash_months": 1.5,
            "stress_test_minus_15": False,
            "contingency_cash_threshold": 300000.0,
            "contingency_plan": "Congelar contratações não críticas, suspender 40% da mídia de topo de funil e renegociar prazos de fornecedores.",
            "apply_hiring_to_budget": True,
        })
        client.put(f"/api/plans/{plan1_id}/stages/7", headers=headers, json={"data": d1["stage_07"], "mark_completed": False}).raise_for_status()
        client.post(f"/api/plans/{plan1_id}/lock-budget", headers=headers).raise_for_status()

        # Etapa 08 · OKRs vinculados às 4 Metas (3 OKRs por meta!)
        d1["stage_08"] = {
            "objectives": [
                {
                    "goal_code": "valor_ganho",
                    "goal_label": "Valor Ganho",
                    "title": "Alcançar R$ 7,0M em Valor Ganho comercial (+25%)",
                    "krs": [
                        {"okr": "Máquina Outbound B2B", "metric": "Gerar 90 leads qualificados/mês via prospecção ativa", "owner": "Líder Comercial"},
                        {"okr": "Aumentar Conversão do Funil", "metric": "Elevar conversão de proposta para fechamento de 10% para 14%", "owner": "Diretor Comercial"},
                        {"okr": "Expandir Ticket Médio", "metric": "Subir ticket médio de novos negócios de R$ 24k para R$ 27,5k", "owner": "Diretor Comercial"},
                    ],
                },
                {
                    "goal_code": "faturamento",
                    "goal_label": "Faturamento",
                    "title": "Entregar R$ 5,91M de Faturamento com Margem EBITDA >= 22,5%",
                    "krs": [
                        {"okr": "Reajuste Disciplinado", "metric": "Aplicar reajuste contratual de 10% em 95% da carteira", "owner": "Head de CS"},
                        {"okr": "Upsell na Base Ativa", "metric": "Faturar R$ 650k adicionais em módulos extras na base", "owner": "Head de CS"},
                        {"okr": "Eficiência na Entrega", "metric": "Reduzir custo variável em 10% via padronização de escopo", "owner": "Gerente de Operações"},
                    ],
                },
                {
                    "goal_code": "recebimento",
                    "goal_label": "Recebimento",
                    "title": "Garantir R$ 5,64M em Recebimento com PMR <= 28 dias",
                    "krs": [
                        {"okr": "Redução do PMR", "metric": "Baixar prazo médio de recebimento de 35 para 28 dias", "owner": "Gerente Financeiro"},
                        {"okr": "Inadimplência Controlada", "metric": "Manter inadimplência acima de 30 dias abaixo de 1,2%", "owner": "Gerente Financeiro"},
                        {"okr": "Faturamento Sem Atraso", "metric": "Emitir 100% das notas de medição até o 2º dia útil", "owner": "Coord. Administrativo"},
                    ],
                },
                {
                    "goal_code": "contratos",
                    "goal_label": "Contratos",
                    "title": "Fechar 236 Contratos Ativos com Churn < 1,8%/mês",
                    "krs": [
                        {"okr": "Retenção de Carteira", "metric": "Reduzir churn mensal médio para abaixo de 1,8%", "owner": "Head de CS"},
                        {"okr": "Onboarding Ágil", "metric": "Implantar 100% dos novos contratos em até 15 dias", "owner": "Gerente de Operações"},
                        {"okr": "Programa de Indicação B2B", "metric": "Fechar 30 novos contratos via programa de parceiros", "owner": "Líder Comercial"},
                    ],
                },
            ]
        }
        client.put(f"/api/plans/{plan1_id}/stages/8", headers=headers, json={"data": d1["stage_08"], "mark_completed": True}).raise_for_status()

        # Etapa 09 · Plano de Ação 5W2H (Q1) + 5 Rituais definidos
        d1["stage_09"] = {
            "actions_by_objective": [
                [
                    {"what": "Implantar cadência outbound e CRM comercial", "who": "Líder Comercial", "when": "Jan/27", "where": "Comercial", "how": "Configurar pipeline, scripts e meta semanal por SDR", "cost": 35000.0, "ice_i": 9, "ice_c": 8, "ice_e": 8},
                    {"what": "Lançar pacote SLA Premium para novos contratos", "who": "Diretor Comercial", "when": "Fev/27", "where": "Comercial", "how": "Estruturar tabela de preços em 3 níveis com margem protegida", "cost": 15000.0, "ice_i": 9, "ice_c": 8, "ice_e": 7},
                    {"what": "", "who": "", "when": "", "where": "", "how": "", "cost": 0.0, "ice_i": 7, "ice_c": 7, "ice_e": 7},
                ],
                [
                    {"what": "Renegociar top 5 fornecedores de insumos", "who": "Gerente de Operações", "when": "Jan/27", "where": "Operação", "how": "Cotação competitiva anual com contrato de volume", "cost": 10000.0, "ice_i": 9, "ice_c": 9, "ice_e": 8},
                    {"what": "Rodar campanha de upsell nos top 40 clientes", "who": "Head de CS", "when": "Mar/27", "where": "Pós-venda", "how": "Reunião trimestral executiva com diagnóstico de expansão", "cost": 20000.0, "ice_i": 8, "ice_c": 8, "ice_e": 8},
                    {"what": "", "who": "", "when": "", "where": "", "how": "", "cost": 0.0, "ice_i": 7, "ice_c": 7, "ice_e": 7},
                ],
                [
                    {"what": "Automatizar régua de cobrança e boletos no ERP", "who": "Gerente Financeiro", "when": "Jan/27", "where": "Financeiro", "how": "Integrar emissão de NF + aviso D-3 / D+2 automático", "cost": 25000.0, "ice_i": 8, "ice_c": 9, "ice_e": 9},
                    {"what": "", "who": "", "when": "", "where": "", "how": "", "cost": 0.0, "ice_i": 7, "ice_c": 7, "ice_e": 7},
                    {"what": "", "who": "", "when": "", "where": "", "how": "", "cost": 0.0, "ice_i": 7, "ice_c": 7, "ice_e": 7},
                ],
                [
                    {"what": "Criar playbook de onboarding em 15 dias", "who": "Gerente de Operações", "when": "Fev/27", "where": "Operação", "how": "Checklist padronizado e kick-off em 48h após assinatura", "cost": 18000.0, "ice_i": 8, "ice_c": 8, "ice_e": 9},
                    {"what": "", "who": "", "when": "", "where": "", "how": "", "cost": 0.0, "ice_i": 7, "ice_c": 7, "ice_e": 7},
                    {"what": "", "who": "", "when": "", "where": "", "how": "", "cost": 0.0, "ice_i": 7, "ice_c": 7, "ice_e": 7},
                ],
            ],
            "rituals": [
                {**d1["stage_09"]["rituals"][0], "when": "Segundas-feiras 08h30", "leader": "Diretor Operacional", "participants": "Todos os donos de OKR"},
                {**d1["stage_09"]["rituals"][1], "when": "Quintas (quinzenal) 14h", "leader": "Cada Líder de Área", "participants": "Equipe da área"},
                {**d1["stage_09"]["rituals"][2], "when": "Todo dia 10 · 09h00", "leader": "Gerente Financeiro", "participants": "Diretoria + Lideranças"},
                {**d1["stage_09"]["rituals"][3], "when": "Última sexta do trimestre", "leader": "Diretoria Grupo Maxx", "participants": "Comitê Estratégico"},
                {**d1["stage_09"]["rituals"][4], "when": "Novembro · 2 dias", "leader": "Sócios Grupo Maxx", "participants": "Diretoria e Gestores"},
            ],
        }
        client.put(f"/api/plans/{plan1_id}/stages/9", headers=headers, json={"data": d1["stage_09"], "mark_completed": True}).raise_for_status()

        # Etapa 10 · Gerar crítica e liberar Etapa 11 (Forecast)
        client.post("/api/ai/critique", headers=headers, json={"plan_id": plan1_id}).raise_for_status()
        client.post(f"/api/plans/{plan1_id}/complete-plan", headers=headers).raise_for_status()

        # Etapa 11 · Lançar 3 meses de Forecast vs Realizado (Jan, Fev, Mar)
        p1_after = client.get(f"/api/plans/{plan1_id}", headers=headers).json()
        dre_m = p1_after["computed"]["stage_07"]["dre"]["months"]
        s11 = p1_after["stage_data"]["stage_11"]

        # Janeiro: dentro do plano (ótimo início)
        s11["months"]["1"] = {
            "revenue": round(dre_m["receita_bruta"][0] * 1.03, 0),
            "taxes": round(dre_m["impostos"][0] * 1.03, 0),
            "variable_cost": round(dre_m["custo_variavel"][0] * 0.99, 0),
            "payroll_prolabore": round(dre_m["folha"][0] + dre_m["pro_labore"][0], 0),
            "marketing": round(dre_m["marketing"][0], 0),
            "other_fixed": round(dre_m["outras_fixas"][0] * 0.98, 0),
            "ending_cash": 685000.0,
            "premise_status": ["No trilho", "No trilho", "No trilho"],
        }
        # Fevereiro: receita 9% abaixo (Atenção) e custo variável 18% acima (Fora do plano)
        s11["months"]["2"] = {
            "revenue": round(dre_m["receita_bruta"][1] * 0.91, 0),
            "taxes": round(dre_m["impostos"][1] * 0.91, 0),
            "variable_cost": round(dre_m["custo_variavel"][1] * 1.18, 0),
            "payroll_prolabore": round(dre_m["folha"][1] + dre_m["pro_labore"][1], 0),
            "marketing": round(dre_m["marketing"][1] * 1.05, 0),
            "other_fixed": round(dre_m["outras_fixas"][1] * 1.04, 0),
            "ending_cash": 612000.0,
            "premise_status": ["Atenção", "No trilho", "Atenção"],
        }
        # Março: recuperação forte acima do orçado
        s11["months"]["3"] = {
            "revenue": round(dre_m["receita_bruta"][2] * 1.07, 0),
            "taxes": round(dre_m["impostos"][2] * 1.07, 0),
            "variable_cost": round(dre_m["custo_variavel"][2] * 0.96, 0),
            "payroll_prolabore": round(dre_m["folha"][2] + dre_m["pro_labore"][2], 0),
            "marketing": round(dre_m["marketing"][2], 0),
            "other_fixed": round(dre_m["outras_fixas"][2], 0),
            "ending_cash": 740000.0,
            "premise_status": ["No trilho", "No trilho", "No trilho"],
        }
        client.put(f"/api/plans/{plan1_id}/stages/11", headers=headers, json={"data": s11, "mark_completed": True}).raise_for_status()

        # =====================================================================
        # EMPRESA 2: Grupo Maxx · Serviços & Locação (Etapas 00 a 04 preenchidas)
        # =====================================================================
        if plan2_id:
            p2 = client.get(f"/api/plans/{plan2_id}", headers=headers).json()
            d2 = p2["stage_data"]
            d2["stage_00"].update({
                "company_name": "Grupo Maxx · Serviços & Locação",
                "business_model": "Distribuição e comércio · distribuição",
                "is_group_member": "Sim",
                "revenue_base": 2100000.0,
                "contribution_margin_pct": 42.0,
                "ebitda_base": 380000.0,
                "current_cash": 240000.0,
                "total_debt": 150000.0,
                "avg_ticket": 15000.0,
                "active_customers": 65,
                "team_size": 14,
                "revenue_model": "Recorrente (assinatura, mensalidade, contrato)",
                "tax_regime": "Simples Nacional",
                "partner_withdrawals": 144000.0,
                "debt_payments_base": 65000.0,
                "data_source": "DRE fechada pela contabilidade",
                "base_year_score": 7,
                "score_justification": "Unidade em expansão com ótima taxa de renovação, precisando ampliar força comercial.",
            })
            client.put(f"/api/plans/{plan2_id}/stages/0", headers=headers, json={"data": d2["stage_00"], "mark_completed": True}).raise_for_status()

            d2["stage_01"]["lenses"]["comercial"] = {
                "works": "Contratos de locação de longa duração (24 meses)",
                "blocks": "Pouca presença digital para captar novos clientes",
                "root_cause": "Sem verba dedicada de aquisição",
                "implication": "Investir em tráfego B2B focado em locação corporativa",
            }
            d2["stage_01"]["cycle"] = {"pmr_days": 20.0, "pme_days": 10.0, "pmp_days": 15.0}
            client.put(f"/api/plans/{plan2_id}/stages/1", headers=headers, json={"data": d2["stage_01"], "mark_completed": True}).raise_for_status()

            d2["stage_02"] = {
                "strengths": [
                    {"text": "Contratos recorrentes de 24 meses com previsibilidade", "origin": "Comercial", "evidence": 5, "impact": 5},
                    {"text": "Atendimento técnico ágil em campo", "origin": "Operação e pessoas", "evidence": 4, "impact": 4},
                ],
                "weaknesses": [
                    {"text": "Baixa captação de leads digitais", "origin": "Comercial", "evidence": 4, "impact": 4},
                    {"text": "Estoque de peças com giro lento", "origin": "Financeiro", "evidence": 3, "impact": 3},
                ],
                "opportunities": ["Demanda por serviços recorrentes", "Novos canais digitais"],
                "threats": ["Juros altos e crédito caro"],
                "tows": {
                    "attack": "Acelerar aquisição digital de contratos de locação 24 meses.",
                    "fix": "Estruturar campanhas digitais B2B e otimizar estoque de peças.",
                    "protect": "Priorizar renovação antecipada com reajuste inflacionário.",
                },
            }
            client.put(f"/api/plans/{plan2_id}/stages/2", headers=headers, json={"data": d2["stage_02"], "mark_completed": True}).raise_for_status()

            d2["stage_03"]["ambition_plan_year_revenue"] = 2700000.0
            d2["stage_03"]["vision_long_term"] = "Dobrar a base de contratos de locação recorrente até 2030."
            client.put(f"/api/plans/{plan2_id}/stages/3", headers=headers, json={"data": d2["stage_03"], "mark_completed": True}).raise_for_status()

            d2["stage_04"] = {
                "chosen_scenario": "base",
                "indicators_base": {
                    "valor_ganho": 2400000.0,
                    "faturamento": 2100000.0,
                    "recebimento": 2020000.0,
                    "contratos": 95,
                },
                "scenarios": {
                    "piso": {
                        "volume_pct": 8.0, "price_pct": 5.0, "new_fronts": 0.0, "ebitda_margin_pct": 18.0,
                        "origin_volume": "Histórico", "origin_price": "Decisão", "origin_new": "",
                        "indicator_growth_pct": {"valor_ganho": 12.0, "faturamento": 13.4, "recebimento": 13.0, "contratos": 10.0},
                    },
                    "base": {
                        "volume_pct": 18.0, "price_pct": 7.0, "new_fronts": 0.0, "ebitda_margin_pct": 20.0,
                        "origin_volume": "Decisão", "origin_price": "Decisão", "origin_new": "",
                        "indicator_growth_pct": {"valor_ganho": 28.0, "faturamento": 26.3, "recebimento": 25.0, "contratos": 22.0},
                    },
                    "desafio": {
                        "volume_pct": 30.0, "price_pct": 10.0, "new_fronts": 150000.0, "ebitda_margin_pct": 23.0,
                        "origin_volume": "Aposta", "origin_price": "Decisão", "origin_new": "Aposta",
                        "indicator_growth_pct": {"valor_ganho": 45.0, "faturamento": 50.0, "recebimento": 46.0, "contratos": 38.0},
                    },
                },
                "critical_premises": [
                    {"premise": "Atingir 40 leads digitais qualificados/mês", "early_indicator": "Leads MQL/mês"},
                    {"premise": "Manter disponibilidade de equipamentos > 96%", "early_indicator": "Taxa de ociosidade"},
                    {"premise": "Avaliar migração para Simples Híbrido em 2028", "early_indicator": "Simulação contábil trimestral"},
                ],
            }
            client.put(f"/api/plans/{plan2_id}/stages/4", headers=headers, json={"data": d2["stage_04"], "mark_completed": True}).raise_for_status()

        print("Simulação completa criada com sucesso!")
        print(f"Login: {DEMO_EMAIL} | Senha: {DEMO_PASSWORD}")


if __name__ == "__main__":
    main()

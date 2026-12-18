from __future__ import annotations
from typing import Any, Dict, List
from .calculations import _num


def compute_stage_10_analytics(stage_data: Dict[str, Any], computed: Dict[str, Any]) -> Dict[str, Any]:
    s0 = stage_data.get("stage_00", {})
    s1 = stage_data.get("stage_01", {})
    s2 = stage_data.get("stage_02", {})
    s3 = stage_data.get("stage_03", {})
    s4 = stage_data.get("stage_04", {})
    s6 = stage_data.get("stage_06", {})
    s7 = stage_data.get("stage_07", {})
    s8 = stage_data.get("stage_08", {})
    s9 = stage_data.get("stage_09", {})

    c4 = computed["stage_04"]
    c5 = computed["stage_05"]
    c6 = computed["stage_06"]
    c7 = computed["stage_07"]

    # 1. Pendências (non-blocking empty fields)
    pendencias: List[str] = []
    if _num(s0.get("revenue_base")) <= 0:
        pendencias.append("Ficha da Empresa: faturamento do ano base")
    if not s0.get("revenue_model"):
        pendencias.append("Ficha da Empresa: modelo de receita")
    if not s0.get("data_source"):
        pendencias.append("Ficha da Empresa: origem dos números")

    lens_labels = {
        "cliente_produto": "cliente e produto",
        "financeiro": "financeiro",
        "comercial": "comercial",
        "operacao_pessoas": "operação e pessoas",
    }
    for key, label in lens_labels.items():
        if not s1.get("lenses", {}).get(key, {}).get("blocks", "").strip():
            pendencias.append(f"Diagnóstico: o que trava em {label}")

    if not s3.get("where_to_play", "").strip():
        pendencias.append("Visão e Escolhas: onde jogar")
    if not s3.get("renunciations", "").strip():
        pendencias.append("Visão e Escolhas: renúncias")
    if not s7.get("contingency_plan", "").strip():
        pendencias.append("Orçamento e Caixa: ação do Plano B (gatilho)")

    for r in s9.get("rituals", []):
        if not r.get("when", "").strip():
            pendencias.append(f"Ritual: {r.get('title', '').lower()}")

    # 2. 5W2H Actions Cost & ICE Prioritization
    all_actions: List[Dict[str, Any]] = []
    total_actions_cost = 0.0
    socio_actions = 0
    owner_counts: Dict[str, int] = {}

    for obj_idx, obj in enumerate(s8.get("objectives", [])):
        for kr in obj.get("krs", []):
            owner = (kr.get("owner") or "").strip()
            if owner:
                owner_counts[owner] = owner_counts.get(owner, 0) + 1

    for obj_idx, action_list in enumerate(s9.get("actions_by_objective", [])):
        for act in action_list:
            what = (act.get("what") or "").strip()
            if not what:
                continue
            cost = _num(act.get("cost"))
            total_actions_cost += cost
            who = (act.get("who") or "").strip()
            if who:
                owner_counts[who] = owner_counts.get(who, 0) + 1
                if any(tok in who.lower() for tok in ("sócio", "socio", "dono", "ceo")):
                    socio_actions += 1
            ice_i = int(_num(act.get("ice_i"), 7))
            ice_c = int(_num(act.get("ice_c"), 7))
            ice_e = int(_num(act.get("ice_e"), 7))
            all_actions.append({
                "objective_num": obj_idx + 1,
                "what": what,
                "who": who or "Sem dono",
                "when": act.get("when", ""),
                "cost": round(cost, 2),
                "ice_i": ice_i,
                "ice_c": ice_c,
                "ice_e": ice_e,
                "ice_score": ice_i * ice_c * ice_e,
            })

    all_actions.sort(key=lambda x: x["ice_score"], reverse=True)
    owner_load = sorted(
        [{"owner": k, "deliveries": v, "concentrated": v >= 5} for k, v in owner_counts.items()],
        key=lambda x: x["deliveries"],
        reverse=True,
    )

    # 3. 7 Deterministic Consistency Checks
    amb_gap = c4["chosen_metrics"]["ambition_gap_pct"]
    amb_ok = (c4["ambition_plan_year"] == 0) or (amb_gap >= -10.0)

    b_vs_t = c7["summary"]["budget_vs_target_pct"]
    meta_orc_ok = abs(b_vs_t) <= 10.0

    cash_ok = (c7["summary"]["min_cash_balance"] >= 0) and (not c7["summary"]["trigger_in_plan"])

    capex = _num(s7.get("capex_year"))
    actions_fit = total_actions_cost <= capex if (total_actions_cost > 0 or capex > 0) else True

    people_ok = c5["verdict"]["code"] != "nao_cabe"

    tax_ok = not c6["b2b_das_warning"]

    owner_bottleneck_ok = (len(all_actions) == 0) or (socio_actions <= max(1, len(all_actions) // 3))

    consistency_checks = [
        {
            "key": "ambicao_meta",
            "title": "Ambição × Meta",
            "status": "OK" if amb_ok else "ATENÇÃO",
            "detail": (
                f"Meta escolhida está {abs(amb_gap):.1f}% {'acima' if amb_gap >= 0 else 'abaixo'} da ambição."
                if c4["ambition_plan_year"] > 0
                else "Ambição do ano ainda não informada na Etapa 03."
            ),
        },
        {
            "key": "meta_orcamento",
            "title": "Meta × Orçamento",
            "status": "OK" if meta_orc_ok else "ATENÇÃO",
            "detail": f"Receita orçada está {abs(b_vs_t):.1f}% {'acima' if b_vs_t >= 0 else 'abaixo'} da meta escolhida.",
        },
        {
            "key": "caixa",
            "title": "Caixa",
            "status": "OK" if cash_ok else "ATENÇÃO",
            "detail": (
                f"Menor caixa em {c7['summary']['min_cash_month_name']}: R$ {c7['summary']['min_cash_balance']:,.0f}."
                if cash_ok
                else f"Atenção: menor caixa em {c7['summary']['min_cash_month_name']} rompe o gatilho ou fica negativo."
            ),
        },
        {
            "key": "acoes_orcamento",
            "title": "5W2H × Orçamento",
            "status": "OK" if actions_fit else "ATENÇÃO",
            "detail": (
                f"Ações somam R$ {total_actions_cost:,.0f} vs R$ {capex:,.0f} de investimento previsto."
                if actions_fit
                else f"Faltam R$ {total_actions_cost - capex:,.0f} no orçamento de investimentos para cobrir as ações."
            ),
        },
        {
            "key": "pessoas_crescimento",
            "title": "Pessoas × Crescimento",
            "status": "OK" if people_ok else "ATENÇÃO",
            "detail": c5["verdict"]["label"],
        },
        {
            "key": "reforma_tributaria",
            "title": "Reforma Tributária",
            "status": "OK" if tax_ok else "ATENÇÃO",
            "detail": (
                f"Regime {c6['regime']} com carga estimada de {c7['tax_rate_plan_pct']:.1f}%."
                if tax_ok
                else "Maioria das vendas para CNPJ dentro do DAS: avaliar impacto comercial do Simples híbrido."
            ),
        },
        {
            "key": "dono_gargalo",
            "title": "Dono-gargalo",
            "status": "OK" if owner_bottleneck_ok else "ATENÇÃO",
            "detail": f"{socio_actions} de {len(all_actions)} ações do 1º trimestre estão concentradas no sócio.",
        },
    ]

    return {
        "pendencias": pendencias,
        "pendencias_count": len(pendencias),
        "consistency_checks": consistency_checks,
        "ice_ranking": all_actions,
        "owner_load": owner_load,
        "actions_budget_check": {
            "total_actions_cost": round(total_actions_cost, 2),
            "capex_budget": round(capex, 2),
            "fits_budget": actions_fit,
            "shortfall": round(max(0.0, total_actions_cost - capex), 2),
        },
    }

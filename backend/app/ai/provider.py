from __future__ import annotations
from datetime import datetime, timezone
from typing import Any, Dict, Optional
import httpx

from ..config import settings
from ..engine.calculations import compute_full_plan
from ..engine.consistency import compute_stage_10_analytics

CONCEPT_GLOSSARY = {
    "ebitda": (
        "**EBITDA** (Lucro antes de juros, impostos sobre o lucro, depreciação e amortização) mede a geração operacional "
        "do negócio: `Receita Bruta − Impostos sobre venda − Custo Variável − Despesas Fixas`. "
        "Atenção: EBITDA não é caixa livre, pois ainda não desconta parcelas de dívida, investimentos (CAPEX) nem distribuição aos sócios."
    ),
    "margem de contribuição": (
        "**Margem de Contribuição** é o que sobra da receita após pagar impostos sobre a venda e custos variáveis "
        "(mercadoria, insumos, comissões, frete, taxa de cartão). É esse valor que paga a estrutura fixa e gera lucro."
    ),
    "ciclo financeiro": (
        "**Ciclo Financeiro** = `PMR (Recebimento) + PME (Estoque) − PMP (Pagamento)`. "
        "Quanto maior em dias, mais capital de giro fica preso financiando a operação."
    ),
    "cbs": (
        "**CBS / IBS (Reforma Tributária - LC 214/2025):** em 2027 a CBS (referência 11,3%) substitui PIS/Cofins. "
        "Empresas do Simples que vendem muito para CNPJ devem avaliar o Simples híbrido para gerar crédito tributário aos clientes B2B."
    ),
    "okr": (
        "**OKR (Objectives and Key Results):** 3 Objetivos anuais claros, cada um medido por até 3 Resultados-Chave numéricos "
        "com um dono definido (evitando concentrar tudo no sócio)."
    ),
    "ice": (
        "**Score ICE** prioriza ações de 90 dias multiplicando **Impacto (1–10) × Confiança (1–10) × Facilidade (1–10)**."
    ),
}


def get_ai_status() -> Dict[str, Any]:
    return {
        "provider": settings.AI_PROVIDER,
        "model": settings.AI_MODEL or (
            "llama3.1" if settings.AI_PROVIDER == "ollama"
            else "gemini-2.0-flash" if settings.AI_PROVIDER == "gemini"
            else "gpt-4o-mini" if settings.AI_PROVIDER == "openai"
            else "motor-deterministico-local"
        ),
        "external_llm_enabled": settings.AI_PROVIDER != "none",
    }


def _build_plan_context_summary(company_name: str, plan_year: int, stage_data: Dict[str, Any]) -> str:
    comp = compute_full_plan(stage_data)
    s10 = compute_stage_10_analytics(stage_data, comp)
    c4 = comp["stage_04"]
    c5 = comp["stage_05"]
    c6 = comp["stage_06"]
    c7 = comp["stage_07"]
    return (
        f"Empresa: {company_name} | Ano do Plano: {plan_year}\n"
        f"Receita Base: R$ {c4['revenue_base']:,.2f} | Meta Escolhida ({c4['chosen_scenario']}): R$ {c4['chosen_metrics']['revenue_target']:,.2f}\n"
        f"Receita Orçada: R$ {c7['summary']['revenue_total']:,.2f} | EBITDA Orçado: R$ {c7['summary']['ebitda_total']:,.2f} ({c7['summary']['ebitda_margin_pct']:.1f}%)\n"
        f"Lucro Líquido: R$ {c7['summary']['net_income_total']:,.2f} | Menor Caixa: R$ {c7['summary']['min_cash_balance']:,.2f} ({c7['summary']['min_cash_month_name']})\n"
        f"Regime Tributário: {c6['regime']} ({c7['tax_rate_plan_pct']:.1f}%) | Motor de Receita: {c5['verdict']['label']}\n"
        f"Pendências: {s10['pendencias_count']} | Consistência: "
        + "; ".join(f"{c['title']}={c['status']}" for c in s10["consistency_checks"])
    )


async def _call_external_llm(system_prompt: str, user_prompt: str) -> Optional[str]:
    provider = settings.AI_PROVIDER
    if provider == "none":
        return None

    async with httpx.AsyncClient(timeout=45.0) as client:
        if provider == "ollama":
            model = settings.AI_MODEL or "llama3.1"
            url = f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/chat"
            resp = await client.post(
                url,
                json={
                    "model": model,
                    "stream": False,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                },
            )
            resp.raise_for_status()
            return resp.json().get("message", {}).get("content", "")

        if provider == "gemini" and settings.AI_API_KEY:
            model = settings.AI_MODEL or "gemini-2.0-flash"
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={settings.AI_API_KEY}"
            resp = await client.post(
                url,
                json={
                    "contents": [{"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}],
                },
            )
            resp.raise_for_status()
            data = resp.json()
            return data["candidates"][0]["content"]["parts"][0]["text"]

        if provider == "openai" and settings.AI_API_KEY:
            model = settings.AI_MODEL or "gpt-4o-mini"
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.AI_API_KEY}"},
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                },
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]

    return None


async def answer_question(company_name: str, plan_year: int, stage_data: Dict[str, Any], question: str) -> Dict[str, Any]:
    q_low = question.lower()
    # Instant conceptual check (zero cost even when LLM is active)
    for key, text in CONCEPT_GLOSSARY.items():
        if key in q_low and ("o que é" in q_low or "como calcula" in q_low or "significa" in q_low):
            return {
                "answer": text,
                "source": "glossario_local",
                "provider": settings.AI_PROVIDER,
            }

    context = _build_plan_context_summary(company_name, plan_year, stage_data)
    system_prompt = (
        "Você é o Maxx IA, consultor sênior de planejamento estratégico e finanças corporativas do Grupo Maxx. "
        "Responda em português do Brasil de forma objetiva, prática e fundamentada nos números reais do plano."
    )
    user_prompt = f"Contexto atual do plano:\n{context}\n\nPergunta do usuário:\n{question}"

    try:
        llm_reply = await _call_external_llm(system_prompt, user_prompt)
        if llm_reply:
            return {"answer": llm_reply, "source": settings.AI_PROVIDER, "provider": settings.AI_PROVIDER}
    except Exception as exc:
        fallback_note = f"(Aviso: provedor {settings.AI_PROVIDER} indisponível: {exc}. Exibindo leitura determinística local.)\n\n"
    else:
        fallback_note = ""

    # Deterministic smart response when AI_PROVIDER == none or unavailable
    answer = (
        f"{fallback_note}**Leitura Executiva do Plano ({company_name} · {plan_year}):**\n\n"
        f"{context}\n\n"
        f"💡 *Para ativar respostas generativas livres, configure `AI_PROVIDER=ollama` (local no servidor Linux), "
        f"`gemini` ou `openai` no arquivo `.env` do servidor.*"
    )
    return {"answer": answer, "source": "motor_deterministico", "provider": settings.AI_PROVIDER}


async def generate_plan_critique(company_name: str, plan_year: int, stage_data: Dict[str, Any]) -> Dict[str, Any]:
    comp = compute_full_plan(stage_data)
    s10 = compute_stage_10_analytics(stage_data, comp)
    context = _build_plan_context_summary(company_name, plan_year, stage_data)

    strong_points = [c["title"] + " — " + c["detail"] for c in s10["consistency_checks"] if c["status"] == "OK"]
    risk_points = [c["title"] + " — " + c["detail"] for c in s10["consistency_checks"] if c["status"] != "OK"]
    if s10["pendencias_count"] > 0:
        risk_points.append(f"Existem {s10['pendencias_count']} pendências de preenchimento no plano.")
    top_priorities = [
        f"{a['what']} (Dono: {a['who']} · ICE {a['ice_score']})"
        for a in s10["ice_ranking"][:3]
    ] or ["Definir ações prioritárias de Q1 na Etapa 09 com responsáveis distintos do sócio."]

    narrative = None
    if settings.AI_PROVIDER != "none":
        try:
            narrative = await _call_external_llm(
                "Você é um CFO e estrategista do Grupo Maxx. Faça uma crítica executiva objetiva (máx. 200 palavras) "
                "com 3 blocos: Onde o plano está forte, O que pode quebrar o plano e Prioridades dos primeiros 90 dias.",
                context,
            )
        except Exception:
            narrative = None

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "provider": settings.AI_PROVIDER if narrative else "motor_deterministico",
        "narrative": narrative,
        "strong_points": strong_points,
        "risk_points": risk_points,
        "top_priorities": top_priorities,
    }

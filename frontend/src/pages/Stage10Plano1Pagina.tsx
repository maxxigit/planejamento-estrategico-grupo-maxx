import React, { useState } from 'react'
import { FileDown, FileSpreadsheet, FileText, Sparkles, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react'
import type { PlanResponse } from '../types/plan'
import { StageHeader } from '../components/ui/FormControls'
import { api } from '../services/api'
import { fmtBRL, fmtNum, fmtPct } from '../utils/format'

export function Stage10Plano1Pagina({
  plan,
  onCompletePlan,
  onRefreshPlan,
  saving,
  onAskAi,
}: {
  plan: PlanResponse
  onCompletePlan: () => void
  onRefreshPlan: () => Promise<void>
  saving: boolean
  onAskAi: (prompt: string) => void
}) {
  const [loadingAi, setLoadingAi] = useState(false)
  const [downloading, setDownloading] = useState('')

  const s0 = plan.stage_data.stage_00 || {}
  const s1 = plan.stage_data.stage_01 || {}
  const s2 = plan.stage_data.stage_02 || {}
  const s3 = plan.stage_data.stage_03 || {}
  const s4 = plan.stage_data.stage_04 || {}
  const s7 = plan.stage_data.stage_07 || {}
  const s8 = plan.stage_data.stage_08 || {}
  const s9 = plan.stage_data.stage_09 || {}
  const c4 = plan.computed.stage_04
  const c7 = plan.computed.stage_07
  const a10 = plan.stage_10_analytics

  async function handleExport(kind: 'pdf' | 'excel' | 'template') {
    setDownloading(kind)
    try {
      const ext = kind === 'pdf' ? 'pdf' : 'xlsx'
      const fname = `Grupo_Maxx_${kind}_${plan.plan_year}.${ext}`
      await api.downloadFile(`/api/plans/${plan.id}/export/${kind}`, fname)
    } finally {
      setDownloading('')
    }
  }

  async function handleGenerateCritique() {
    setLoadingAi(true)
    try {
      await api.generateCritique(plan.id)
      await onRefreshPlan()
    } finally {
      setLoadingAi(false)
    }
  }

  return (
    <div className="space-y-6">
      <StageHeader
        code="10"
        tier="OPERACIONAL"
        title="Plano de 1 Página e Rotina"
        question="O compromisso"
        subtitle="Consolidação executiva do plano completo, auditoria de consistência, priorização ICE e exportações PDF + Excel."
        stageHelp="Esta é a visão executiva consolidada de todo o planejamento em 1 página. Revise as pendências em aberto, verifique as 7 regras automáticas de consistência, priorize os primeiros 90 dias pelo ranking ICE, baixe o PDF e o Excel e clique em 'Concluir o Plano' para liberar o acompanhamento mensal (Etapa 11)."
        onAskAi={onAskAi}
      />

      {/* Ações de Exportação */}
      <div className="maxx-card flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs">
          <div className="font-bold text-white uppercase">Exportar Compromisso {plan.plan_year}</div>
          <div className="text-[#808080]">Gera PDF executivo em 1 página ou planilha Excel completa com DRE e Fluxo de Caixa.</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => handleExport('pdf')} disabled={!!downloading} className="maxx-btn-primary text-xs">
            <FileDown className="w-4 h-4" /> {downloading === 'pdf' ? 'Gerando...' : 'BAIXAR PDF'}
          </button>
          <button onClick={() => handleExport('excel')} disabled={!!downloading} className="maxx-btn-secondary text-xs">
            <FileSpreadsheet className="w-4 h-4 text-[#F37021]" /> {downloading === 'excel' ? 'Gerando...' : 'BAIXAR EXCEL'}
          </button>
          <button onClick={() => handleExport('template')} disabled={!!downloading} className="maxx-btn-secondary text-xs">
            <FileText className="w-4 h-4" /> TEMPLATE EM BRANCO
          </button>
        </div>
      </div>

      {/* Pendências */}
      {a10.pendencias_count > 0 && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200">
          <div className="font-bold mb-1">
            {a10.pendencias_count} pendência(s) aberta(s) — o plano já está bom o suficiente para começar; complete quando puder:
          </div>
          <p className="text-amber-200/80">{a10.pendencias.join(' · ')}</p>
        </div>
      )}

      {/* O PLANO DE 1 PÁGINA (Contraste Executivo Grupo Maxx) */}
      <div className="rounded-2xl bg-[#FFFFFF] text-[#111111] p-6 shadow-2xl border-t-4 border-t-[#F37021] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#F3F3F3]">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#F37021]">
              PLANEJAMENTO ESTRATÉGICO GRUPO MAXX · PLANO DE 1 PÁGINA
            </div>
            <h2 className="text-2xl font-extrabold text-[#111111]">
              {plan.company_name.toUpperCase()} · {plan.plan_year}
            </h2>
          </div>
          <div className="text-right text-xs text-[#333333]">
            <div>Cenário oficial: <strong className="text-[#F37021]">{c4.chosen_scenario.toUpperCase()}</strong></div>
            <div>Origem base: {s0.data_source || 'Não informada'}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Bloco 1-4 */}
          <div className="p-4 rounded-xl bg-[#F3F3F3] space-y-2">
            <h3 className="font-extrabold uppercase text-[#F37021]">1 · Missão, Visão, Valores e Escolhas</h3>
            <p><strong>Missão:</strong> {s3.mission || '—'}</p>
            <p><strong>Visão:</strong> {s3.vision_long_term || '—'}</p>
            <p><strong>Valores:</strong> {s3.values || '—'}</p>
            <p><strong>Onde Jogar:</strong> {s3.where_to_play || '—'}</p>
            <p><strong>Como Vencer:</strong> {s3.how_to_win || '—'}</p>
            <p><strong>Não Faremos:</strong> {s3.renunciations || '—'}</p>
          </div>

          <div className="p-4 rounded-xl bg-[#F3F3F3] space-y-2">
            <h3 className="font-extrabold uppercase text-[#F37021]">2 · Diagnóstico & Decisões SWOT</h3>
            <p><strong>Onde trava:</strong> {s1.bottleneck_level} — {s1.daily_signal || '—'}</p>
            <p><strong>Alavancas:</strong> {(s1.selected_levers || []).join(', ') || '—'}</p>
            <p><strong>Atacar:</strong> {s2.tows?.attack || '—'}</p>
            <p><strong>Corrigir:</strong> {s2.tows?.fix || '—'}</p>
            <p><strong>Proteger:</strong> {s2.tows?.protect || '—'}</p>
          </div>

          <div className="p-4 rounded-xl bg-[#111111] text-white space-y-2">
            <h3 className="font-extrabold uppercase text-[#F37021]">3 · Orçamento, Caixa e Plano B</h3>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div><span className="text-[#808080] block text-[10px]">META ESCOLHIDA</span><strong>{fmtBRL(c4.chosen_metrics.revenue_target)}</strong></div>
              <div><span className="text-[#808080] block text-[10px]">ORÇADO {plan.plan_year}</span><strong className="text-[#F37021]">{fmtBRL(c7.summary.revenue_total)}</strong></div>
              <div><span className="text-[#808080] block text-[10px]">EBITDA ({fmtPct(c7.summary.ebitda_margin_pct)})</span><strong>{fmtBRL(c7.summary.ebitda_total)}</strong></div>
              <div><span className="text-[#808080] block text-[10px]">LUCRO LÍQUIDO</span><strong>{fmtBRL(c7.summary.net_income_total)}</strong></div>
            </div>
            <p className="pt-1 text-[#F3F3F3]">
              <strong>Menor Caixa ({c7.summary.min_cash_month_name}):</strong> {fmtBRL(c7.summary.min_cash_balance)}
            </p>
            <p className="text-[11px] text-[#F37021]">
              <strong>Plano B (&lt; {fmtBRL(s7.contingency_cash_threshold)}):</strong> {s7.contingency_plan || 'Pendente'}
            </p>
          </div>

          {/* OKRs e Metas de Indicadores */}
          <div className="p-4 rounded-xl border border-[#F3F3F3] md:col-span-2 space-y-3">
            <h3 className="font-extrabold uppercase text-[#F37021]">4 · Metas de Indicadores e OKRs {plan.plan_year}</h3>
            {(c4.chosen_indicators || []).length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {(c4.chosen_indicators || []).map((ind: any) => (
                  <div key={ind.code} className="p-2.5 rounded-lg bg-[#111111] text-white">
                    <div className="text-[10px] uppercase text-[#808080]">{ind.label}</div>
                    <div className="text-xs font-extrabold text-[#F37021] mt-0.5">
                      {ind.unit === 'count'
                        ? `${fmtNum(ind.target_value, 0)} un`
                        : ind.unit === 'percent'
                          ? fmtPct(ind.target_value, 1)
                          : fmtBRL(ind.target_value)}
                    </div>
                    <div className="text-[10px] text-[#F3F3F3]">{ind.growth_pct >= 0 ? '+' : ''}{fmtPct(ind.growth_pct)}</div>
                  </div>
                ))}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(s8.objectives || []).map((obj: any, i: number) => (
                <div key={i} className="p-3 rounded-lg bg-[#F3F3F3] space-y-1">
                  <div className="font-bold text-[#111111]">
                    0{i + 1} · {obj.goal_label ? `[${obj.goal_label}] ` : ''}{obj.title || '—'}
                  </div>
                  {(obj.krs || [])
                    .filter((k: any) => k.okr?.trim() || k.metric?.trim())
                    .map((k: any, ki: number) => (
                      <div key={ki} className="text-[11px] text-[#333333]">
                        • {k.okr ? <strong>{k.okr}: </strong> : null}
                        {k.metric} <span className="text-[#808080]">({k.owner || 'Sem dono'})</span>
                      </div>
                    ))}
                </div>
              ))}
            </div>
          </div>

          {/* Premissas & Rituais */}
          <div className="p-4 rounded-xl border border-[#F3F3F3] space-y-2">
            <h3 className="font-extrabold uppercase text-[#F37021]">5 · Premissas & Rituais</h3>
            {(s4.critical_premises || []).filter((p: any) => p.premise?.trim()).map((p: any, i: number) => (
              <div key={i} className="text-[11px]">• <strong>P{i + 1}:</strong> {p.premise}</div>
            ))}
            <div className="pt-2 border-t border-[#F3F3F3] space-y-1">
              {(s9.rituals || []).map((r: any) => (
                <div key={r.id} className="text-[11px] flex justify-between">
                  <span className="font-medium">{r.title}</span>
                  <span className={r.when?.trim() ? 'text-[#F37021] font-semibold' : 'text-[#808080]'}>{r.when || '[pendente]'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Análise Executiva: Consistência + ICE + Carga + IA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="maxx-card space-y-3">
          <h3 className="text-xs font-bold uppercase text-[#F37021]">1 · Consistência do Plano (7 Regras)</h3>
          <div className="space-y-2">
            {a10.consistency_checks.map((c) => (
              <div key={c.key} className="p-2.5 rounded-lg bg-[#111111] border border-[#333333] text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{c.title}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${c.status === 'OK' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                    {c.status}
                  </span>
                </div>
                <p className="text-[11px] text-[#808080] mt-1">{c.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="maxx-card space-y-3">
          <h3 className="text-xs font-bold uppercase text-[#F37021]">2 · Prioridades 90 Dias (Ranking ICE)</h3>
          {a10.ice_ranking.length === 0 ? (
            <p className="text-xs text-[#808080]">Preencha ações na Etapa 09 para gerar o ranking ICE.</p>
          ) : (
            <div className="space-y-2">
              {a10.ice_ranking.map((a, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-[#111111] border border-[#333333] text-xs flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-white">#{idx + 1} {a.what}</div>
                    <div className="text-[11px] text-[#808080]">{a.who} · I {a.ice_i} · C {a.ice_c} · F {a.ice_e}</div>
                  </div>
                  <span className="text-sm font-extrabold text-[#F37021]">{a.ice_score}</span>
                </div>
              ))}
            </div>
          )}

          <h3 className="text-xs font-bold uppercase text-[#F37021] pt-3 border-t border-[#333333]">3 · Quem Carrega o Plano</h3>
          <div className="space-y-1.5">
            {a10.owner_load.map((o) => (
              <div key={o.owner} className="flex items-center justify-between text-xs p-2 rounded bg-[#111111]">
                <span className="text-white">{o.owner}</span>
                <span className={o.concentrated ? 'text-amber-400 font-bold' : 'text-[#808080]'}>{o.deliveries} entregas</span>
              </div>
            ))}
          </div>
        </div>

        <div className="maxx-card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase text-[#F37021] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Crítica Executiva (IA Plugável)
            </h3>
            <button onClick={handleGenerateCritique} disabled={loadingAi} className="maxx-btn-secondary text-[11px] py-1 px-2.5">
              {loadingAi ? 'Gerando...' : plan.ai_critique ? 'Atualizar' : 'Gerar Análise'}
            </button>
          </div>
          {plan.ai_critique ? (
            <div className="space-y-3 text-xs">
              <div className="text-[10px] uppercase text-[#808080]">Fonte: {plan.ai_critique.provider}</div>
              {plan.ai_critique.narrative && (
                <div className="p-3 rounded-lg bg-[#111111] border border-[#F37021]/30 whitespace-pre-wrap text-[#F3F3F3]">
                  {plan.ai_critique.narrative}
                </div>
              )}
              <div>
                <div className="font-bold text-emerald-400 mb-1 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Pontos Fortes</div>
                {plan.ai_critique.strong_points.slice(0, 4).map((s, i) => <div key={i} className="text-[11px] text-[#F3F3F3]">• {s}</div>)}
              </div>
              <div>
                <div className="font-bold text-amber-400 mb-1 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> O que Pode Quebrar</div>
                {plan.ai_critique.risk_points.map((r, i) => <div key={i} className="text-[11px] text-[#F3F3F3]">• {r}</div>)}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#808080]">
              Clique em <strong>Gerar Análise</strong> para cruzar todos os números do plano (funciona localmente no motor determinístico ou via Ollama/Gemini/OpenAI).
            </p>
          )}
        </div>
      </div>

      {/* Liberar Forecast */}
      <div className="p-5 rounded-xl bg-[#1B1B1B] border border-[#F37021] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-xs">
          <div className="font-bold text-[#F37021] uppercase">Fechamento do Ciclo de Planejamento</div>
          <p className="text-[#F3F3F3]">Conclua o Plano de 1 Página para liberar o acompanhamento mensal <strong>Forecast vs Realizado (Etapa 11)</strong>.</p>
        </div>
        <button disabled={saving} onClick={onCompletePlan} className="maxx-btn-primary whitespace-nowrap">
          CONCLUIR O PLANO E LIBERAR O FORECAST <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

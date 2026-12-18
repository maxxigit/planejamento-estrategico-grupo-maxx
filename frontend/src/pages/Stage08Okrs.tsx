import React, { useState, useEffect } from 'react'
import { Plus, Check, Trash2, RefreshCw, Target } from 'lucide-react'
import type { PlanResponse } from '../types/plan'
import { StageHeader, StageFooter, SectionBox } from '../components/ui/FormControls'
import { fmtBRL, fmtNum, fmtPct } from '../utils/format'

export function Stage08Okrs({
  plan,
  onSave,
  saving,
  onAskAi,
}: {
  plan: PlanResponse
  onSave: (data: any, markCompleted?: boolean) => void
  saving: boolean
  onAskAi: (prompt: string) => void
}) {
  const [form, setForm] = useState<any>(plan.stage_data.stage_08 || { objectives: [] })
  const chosenIndicators: any[] = plan.computed.stage_04?.chosen_indicators || []

  useEffect(() => {
    setForm(plan.stage_data.stage_08 || { objectives: [] })
  }, [plan.id])

  function commit(next: any) {
    setForm(next)
    onSave(next, false)
  }

  function syncWithStage04Goals() {
    const existing: any[] = structuredClone(form.objectives || [])
    const byCode = new Map(existing.filter((o) => o.goal_code).map((o) => [o.goal_code, o]))
    const synced = chosenIndicators.map((ind) => {
      const prev = byCode.get(ind.code)
      if (prev) return { ...prev, goal_label: ind.label }
      return {
        goal_code: ind.code,
        goal_label: ind.label,
        title: `Atingir meta de ${ind.label} ${plan.plan_year}`,
        krs: [
          { okr: '', metric: '', owner: '' },
          { okr: '', metric: '', owner: '' },
          { okr: '', metric: '', owner: '' },
        ],
      }
    })
    const customExtras = existing.filter((o) => !o.goal_code)
    commit({ ...form, objectives: [...synced, ...customExtras] })
  }

  function updateObjective(objIdx: number, field: string, value: string) {
    const objectives = structuredClone(form.objectives || [])
    objectives[objIdx] = { ...objectives[objIdx], [field]: value }
    commit({ ...form, objectives })
  }

  function updateKr(objIdx: number, krIdx: number, field: 'okr' | 'metric' | 'owner', value: string) {
    const objectives = structuredClone(form.objectives || [])
    objectives[objIdx].krs[krIdx] = { ...objectives[objIdx].krs[krIdx], [field]: value }
    commit({ ...form, objectives })
  }

  function addKrRow(objIdx: number) {
    const objectives = structuredClone(form.objectives || [])
    objectives[objIdx].krs.push({ okr: '', metric: '', owner: '' })
    commit({ ...form, objectives })
  }

  function removeKrRow(objIdx: number, krIdx: number) {
    const objectives = structuredClone(form.objectives || [])
    if (objectives[objIdx].krs.length <= 1) return
    objectives[objIdx].krs.splice(krIdx, 1)
    commit({ ...form, objectives })
  }

  function addCustomObjective() {
    const objectives = structuredClone(form.objectives || [])
    objectives.push({
      goal_code: '',
      goal_label: 'Meta Adicional',
      title: '',
      krs: [
        { okr: '', metric: '', owner: '' },
        { okr: '', metric: '', owner: '' },
        { okr: '', metric: '', owner: '' },
      ],
    })
    commit({ ...form, objectives })
  }

  function removeObjective(objIdx: number) {
    const objectives = structuredClone(form.objectives || [])
    if (objectives.length <= 1) return
    objectives.splice(objIdx, 1)
    commit({ ...form, objectives })
  }

  const premises = (plan.stage_data.stage_04?.critical_premises || []).filter((p: any) => p.premise?.trim())

  function isAlreadyKr(text: string): boolean {
    return (form.objectives || []).some((o: any) =>
      (o.krs || []).some((k: any) =>
        `${k.okr || ''} ${k.metric || ''}`.trim().toLowerCase().includes(text.trim().toLowerCase()),
      ),
    )
  }

  function convertPremiseToKr(p: any) {
    const label = p.early_indicator?.trim() ? `${p.early_indicator} (${p.premise})` : p.premise
    const objectives = structuredClone(form.objectives || [])
    for (let i = 0; i < objectives.length; i++) {
      for (let j = 0; j < objectives[i].krs.length; j++) {
        if (!objectives[i].krs[j].metric?.trim()) {
          objectives[i].krs[j].metric = label
          commit({ ...form, objectives })
          return
        }
      }
    }
  }

  function findLinkedIndicator(goalCode?: string) {
    if (!goalCode) return null
    return chosenIndicators.find((i) => i.code === goalCode) || null
  }

  return (
    <div className="space-y-6">
      <StageHeader
        code="08"
        tier="OPERACIONAL"
        title="OKRs Vinculados às Metas"
        question="Como garantimos?"
        subtitle="Cada meta criada na Etapa 04 (Valor Ganho, Faturamento, Recebimento e Contratos) é desdobrada em 3 OKRs editáveis com métricas e donos claros."
        stageHelp="Cada indicador de meta da Etapa 04 já aparece como um quadro próprio com 3 OKRs editáveis. Preencha o objetivo/iniciativa, a métrica numérica ('de X para Y') e um dono específico (evite colocar tudo no sócio). Você também pode adicionar ou remover OKRs ou criar metas extras."
        onAskAi={onAskAi}
      />

      {/* Barra de sincronização e adição de objetivo */}
      <div className="maxx-card flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs">
          <div className="font-bold text-white uppercase flex items-center gap-1.5">
            <Target className="w-4 h-4 text-[#F37021]" /> Vínculo Automático com Metas da Etapa 04 ({plan.computed.stage_04?.chosen_scenario?.toUpperCase()})
          </div>
          <p className="text-[#808080] mt-0.5">
            3 OKRs para cada meta criada — todos os títulos, OKRs, métricas e responsáveis são 100% editáveis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={syncWithStage04Goals} className="maxx-btn-secondary text-xs">
            <RefreshCw className="w-3.5 h-3.5 text-[#F37021]" /> Sincronizar Metas ({chosenIndicators.length})
          </button>
          <button type="button" onClick={addCustomObjective} className="maxx-btn-secondary text-xs">
            <Plus className="w-3.5 h-3.5 text-[#F37021]" /> Adicionar Meta Extra
          </button>
        </div>
      </div>

      {premises.length > 0 && (
        <div className="maxx-card border-[#F37021]/40 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#F37021]">
            Premissas críticas da Etapa 04 → Transforme em OKR/KR com 1 clique
          </h2>
          <div className="space-y-2">
            {premises.map((p: any, idx: number) => {
              const used = isAlreadyKr(p.early_indicator || p.premise)
              return (
                <div key={idx} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#111111] border border-[#333333]">
                  <div className="text-xs">
                    <div className="font-semibold text-white">{p.premise}</div>
                    {p.early_indicator && <div className="text-[#808080]">Indicador: {p.early_indicator}</div>}
                  </div>
                  <button
                    type="button"
                    disabled={used}
                    onClick={() => convertPremiseToKr(p)}
                    className={used ? 'text-xs px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 font-semibold inline-flex items-center gap-1' : 'maxx-btn-secondary text-xs py-1.5'}
                  >
                    {used ? <><Check className="w-3.5 h-3.5" /> Já é um KR</> : <><Plus className="w-3.5 h-3.5 text-[#F37021]" /> Usar como KR</>}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Cards de Metas × 3 OKRs cada */}
      <div className="space-y-4">
        {(form.objectives || []).map((obj: any, objIdx: number) => {
          const linked = findLinkedIndicator(obj.goal_code)
          return (
            <div key={objIdx} className="maxx-card space-y-3.5 border-l-4 border-l-[#F37021]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="maxx-badge-orange">
                    META 0{objIdx + 1} · {(obj.goal_label || `Objetivo ${objIdx + 1}`).toUpperCase()}
                  </span>
                  {linked && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#111111] border border-[#333333] text-[#F3F3F3]">
                      Base:{' '}
                      {linked.unit === 'count'
                        ? fmtNum(linked.base_value, 0)
                        : linked.unit === 'percent'
                          ? fmtPct(linked.base_value, 1)
                          : fmtBRL(linked.base_value)}{' '}
                      →{' '}
                      <strong className="text-[#F37021]">
                        Meta {plan.plan_year}:{' '}
                        {linked.unit === 'count'
                          ? `${fmtNum(linked.target_value, 0)} un`
                          : linked.unit === 'percent'
                            ? fmtPct(linked.target_value, 1)
                            : fmtBRL(linked.target_value)}
                      </strong>{' '}
                      ({linked.growth_pct >= 0 ? '+' : ''}{fmtPct(linked.growth_pct)})
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addKrRow(objIdx)}
                    className="text-[11px] font-semibold text-[#F37021] hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> + OKR
                  </button>
                  {(form.objectives || []).length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeObjective(objIdx)}
                      className="text-[#808080] hover:text-red-400 p-1"
                      title="Remover meta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <textarea
                rows={2}
                className="maxx-textarea font-semibold text-sm min-h-[52px]"
                placeholder={`Objetivo estratégico vinculado a ${obj.goal_label || 'esta meta'}`}
                value={obj.title || ''}
                onChange={(e) => updateObjective(objIdx, 'title', e.target.value)}
              />

              <div className="space-y-2 pt-1">
                {(obj.krs || []).map((kr: any, krIdx: number) => (
                  <div key={krIdx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
                    <span className="text-[11px] font-bold text-[#F37021] md:col-span-1 pt-2">OKR {krIdx + 1}</span>
                    <textarea
                      rows={2}
                      className="maxx-textarea min-h-[52px] md:col-span-4"
                      placeholder="Objetivo / Iniciativa-chave (editável)"
                      value={kr.okr || ''}
                      onChange={(e) => updateKr(objIdx, krIdx, 'okr', e.target.value)}
                    />
                    <textarea
                      rows={2}
                      className="maxx-textarea min-h-[52px] md:col-span-4"
                      placeholder="Métrica / Resultado-Chave (de X para Y)"
                      value={kr.metric || ''}
                      onChange={(e) => updateKr(objIdx, krIdx, 'metric', e.target.value)}
                    />
                    <input
                      className="maxx-input text-xs md:col-span-2"
                      placeholder="Dono"
                      value={kr.owner || ''}
                      onChange={(e) => updateKr(objIdx, krIdx, 'owner', e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => removeKrRow(objIdx, krIdx)}
                      disabled={(obj.krs || []).length <= 1}
                      className="md:col-span-1 flex justify-center pt-2 text-[#808080] hover:text-red-400 disabled:opacity-25"
                      title="Remover OKR"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <StageFooter
        deliverable="Metas de indicadores desdobradas em 3 OKRs editáveis cada"
        feeds="Plano de Ação 5W2H (Etapa 09) e view analytics.vw_okrs_por_meta no Power BI"
        ctaLabel="CONCLUIR E SEGUIR PARA O 5W2H"
        onComplete={() => onSave(form, true)}
        saving={saving}
        completed={plan.completed_stages.includes(8)}
      />
    </div>
  )
}

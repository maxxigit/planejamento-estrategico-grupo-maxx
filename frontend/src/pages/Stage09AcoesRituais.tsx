import React, { useState, useEffect } from 'react'
import { CheckCircle2, AlertTriangle, CalendarClock } from 'lucide-react'
import type { PlanResponse } from '../types/plan'
import { StageHeader, StageFooter, SectionBox, FormattedNumberInput } from '../components/ui/FormControls'
import { fmtBRL } from '../utils/format'

export function Stage09AcoesRituais({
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
  const [form, setForm] = useState<any>(plan.stage_data.stage_09 || { actions_by_objective: [], rituals: [] })
  const budgetCheck = plan.stage_10_analytics.actions_budget_check
  const objectives = plan.stage_data.stage_08?.objectives || []
  const yearShort = String(plan.plan_year).slice(-2)

  useEffect(() => {
    const raw = plan.stage_data.stage_09 || { actions_by_objective: [], rituals: [] }
    const objCount = Math.max(1, (plan.stage_data.stage_08?.objectives || []).length)
    const groups = structuredClone(raw.actions_by_objective || [])
    while (groups.length < objCount) {
      groups.push([
        { what: '', who: '', when: '', where: '', how: '', cost: 0, ice_i: 7, ice_c: 7, ice_e: 7 },
        { what: '', who: '', when: '', where: '', how: '', cost: 0, ice_i: 7, ice_c: 7, ice_e: 7 },
        { what: '', who: '', when: '', where: '', how: '', cost: 0, ice_i: 7, ice_c: 7, ice_e: 7 },
      ])
    }
    setForm({ ...raw, actions_by_objective: groups.slice(0, objCount) })
  }, [plan.id, plan.stage_data.stage_08?.objectives?.length])

  function commit(next: any) {
    setForm(next)
    onSave(next, false)
  }

  function updateAction(objIdx: number, actIdx: number, field: string, value: any) {
    const groups = structuredClone(form.actions_by_objective || [])
    groups[objIdx][actIdx] = { ...groups[objIdx][actIdx], [field]: value }
    commit({ ...form, actions_by_objective: groups })
  }

  function updateRitual(rIdx: number, field: string, value: string) {
    const rituals = structuredClone(form.rituals || [])
    rituals[rIdx] = { ...rituals[rIdx], [field]: value }
    commit({ ...form, rituals })
  }

  const definedRituals = (form.rituals || []).filter((r: any) => r.when?.trim()).length

  return (
    <div className="space-y-6">
      <StageHeader
        code="09"
        tier="OPERACIONAL"
        title="Plano de Ação 5W2H e Rituais"
        question="Quem faz o quê?"
        subtitle="Desdobre até 3 ações por OKR no 1º trimestre validadas contra o orçamento de investimentos e defina a cadência de gestão."
        stageHelp="Aqui os OKRs viram execução nos primeiros 90 dias (Q1). Para cada meta vinculada, preencha até 3 ações no formato 5W2H com notas ICE (Impacto, Confiança e Facilidade de 1 a 10). O custo total das ações é validado automaticamente contra o orçamento de investimentos (CAPEX) da Etapa 07. No final, defina a agenda dos 5 rituais de gestão."
        onAskAi={onAskAi}
      />

      {/* Validação vs Orçamento CAPEX */}
      <div
        className={`p-4 rounded-xl border flex items-center gap-3 text-xs ${
          budgetCheck.fits_budget
            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            : 'bg-red-500/15 border-red-500/40 text-red-300'
        }`}
      >
        {budgetCheck.fits_budget ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertTriangle className="w-5 h-5 shrink-0" />}
        <div>
          Custo total das ações: <strong>{fmtBRL(budgetCheck.total_actions_cost)}</strong> · Investimento previsto no orçamento (Etapa 07):{' '}
          <strong>{fmtBRL(budgetCheck.capex_budget)}</strong> ·{' '}
          {budgetCheck.fits_budget
            ? 'Ações cabem no orçamento.'
            : `Faltam ${fmtBRL(budgetCheck.shortfall)} no orçamento para cobrir as ações.`}
        </div>
      </div>

      {/* 3 Tabelas 5W2H */}
      {(form.actions_by_objective || []).map((actions: any[], objIdx: number) => {
        const obj = objectives[objIdx] || {}
        return (
          <div key={objIdx} className="maxx-card space-y-3 overflow-x-auto">
            <div>
              <span className="maxx-badge-orange">
                META 0{objIdx + 1}{obj.goal_label ? ` · ${obj.goal_label.toUpperCase()}` : ''}
              </span>
              <h3 className="text-sm font-bold text-white mt-1">{obj.title || `Objetivo ${objIdx + 1}`}</h3>
              {obj.krs?.[0]?.metric && <p className="text-xs text-[#808080]">Por quê: {obj.krs[0].metric}</p>}
            </div>

            <table className="w-full text-xs text-left min-w-[820px]">
              <thead className="text-[#808080] border-b border-[#333333]">
                <tr>
                  <th className="py-2 pr-2">O quê (Ação)</th>
                  <th className="py-2 pr-2">Quem</th>
                  <th className="py-2 pr-2">Quando</th>
                  <th className="py-2 pr-2">Onde</th>
                  <th className="py-2 pr-2">Como</th>
                  <th className="py-2 pr-2">Quanto (R$)</th>
                  <th className="py-2 text-center">ICE (I/C/F)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#333333]/40">
                {actions.map((act: any, actIdx: number) => (
                  <tr key={actIdx} className="align-top">
                    <td className="py-2 pr-2 min-w-[180px]">
                      <textarea rows={2} className="maxx-textarea py-1.5 min-h-[48px]" placeholder={`Ação ${actIdx + 1}`} value={act.what || ''} onChange={(e) => updateAction(objIdx, actIdx, 'what', e.target.value)} />
                    </td>
                    <td className="py-2 pr-2">
                      <input className="maxx-input text-xs py-1.5" placeholder="Responsável" value={act.who || ''} onChange={(e) => updateAction(objIdx, actIdx, 'who', e.target.value)} />
                    </td>
                    <td className="py-2 pr-2">
                      <select className="maxx-input text-xs py-1.5" value={act.when || ''} onChange={(e) => updateAction(objIdx, actIdx, 'when', e.target.value)}>
                        <option value="">—</option>
                        <option value={`Jan/${yearShort}`}>Jan/{yearShort}</option>
                        <option value={`Fev/${yearShort}`}>Fev/{yearShort}</option>
                        <option value={`Mar/${yearShort}`}>Mar/{yearShort}</option>
                      </select>
                    </td>
                    <td className="py-2 pr-2">
                      <input className="maxx-input text-xs py-1.5" placeholder="Área" value={act.where || ''} onChange={(e) => updateAction(objIdx, actIdx, 'where', e.target.value)} />
                    </td>
                    <td className="py-2 pr-2 min-w-[200px]">
                      <textarea rows={2} className="maxx-textarea py-1.5 min-h-[48px]" placeholder="Passo a passo" value={act.how || ''} onChange={(e) => updateAction(objIdx, actIdx, 'how', e.target.value)} />
                    </td>
                    <td className="py-2 pr-2 min-w-[130px]">
                      <FormattedNumberInput mode="currency" prefix="R$" className="text-xs py-1.5 pl-8" value={act.cost || 0} onChange={(v) => updateAction(objIdx, actIdx, 'cost', v ?? 0)} />
                    </td>
                    <td className="py-2">
                      <div className="flex gap-1 justify-center">
                        {(['ice_i', 'ice_c', 'ice_e'] as const).map((k) => (
                          <input
                            key={k}
                            type="number"
                            min={1}
                            max={10}
                            className="maxx-input text-xs py-1 px-1 w-10 text-center"
                            value={act[k] ?? 7}
                            onChange={(e) => updateAction(objIdx, actIdx, k, Math.min(10, Math.max(1, Number(e.target.value))))}
                          />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}

      {/* 5 Rituais de Gestão */}
      <SectionBox
        step="RITUAIS"
        title="Rituais de Gestão · A cadência que tira o plano do papel"
        subtitle="Defina dia/horário, responsável e participantes de cada um dos 5 rituais."
        help="Sem cadência, o planejamento fica na gaveta. Preencha ao menos o campo 'Quando' de cada ritual — rituais sem agenda aparecem como pendência no Plano de 1 Página."
        onAskAi={onAskAi}
        action={<span className="maxx-badge-orange">{definedRituals} de 5 definidos</span>}
      >

        <div className="space-y-3">
          {(form.rituals || []).map((r: any, idx: number) => (
            <div key={r.id || idx} className="p-4 rounded-xl bg-[#111111] border border-[#333333] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#333333] text-[#F37021] mr-2">{r.level}</span>
                  <span className="text-sm font-bold text-white">{r.title}</span>
                </div>
                <span className="text-xs text-[#808080]">{r.cadence}</span>
              </div>
              <p className="text-xs text-[#808080]">
                <strong className="text-[#F3F3F3]">Pauta:</strong> {r.agenda} · <strong className="text-[#F3F3F3]">Sai com:</strong> {r.output}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                <input className="maxx-input text-xs" placeholder="Quando (ex.: Segundas 09h)" value={r.when || ''} onChange={(e) => updateRitual(idx, 'when', e.target.value)} />
                <input className="maxx-input text-xs" placeholder="Quem puxa" value={r.leader || ''} onChange={(e) => updateRitual(idx, 'leader', e.target.value)} />
                <input className="maxx-input text-xs" placeholder="Quem participa" value={r.participants || ''} onChange={(e) => updateRitual(idx, 'participants', e.target.value)} />
                <textarea rows={2} className="maxx-textarea py-1.5 min-h-[44px]" placeholder="Extra na pauta (opcional)" value={r.extra_agenda || ''} onChange={(e) => updateRitual(idx, 'extra_agenda', e.target.value)} />
              </div>
            </div>
          ))}
        </div>
      </SectionBox>

      <StageFooter
        deliverable="Plano 5W2H do 1º trimestre + 5 rituais de gestão"
        feeds="Plano de 1 Página (Etapa 10) e Priorização ICE"
        ctaLabel="SEGUIR PARA O PLANO DE 1 PÁGINA"
        onComplete={() => onSave(form, true)}
        saving={saving}
        completed={plan.completed_stages.includes(9)}
      />
    </div>
  )
}

import React, { useState, useEffect } from 'react'
import { Wand2, CheckCircle2, Plus, X } from 'lucide-react'
import type { PlanResponse } from '../types/plan'
import { StageHeader, StageFooter, NumberField, SectionBox, FormattedNumberInput } from '../components/ui/FormControls'
import { fmtBRL, fmtNum, fmtPct } from '../utils/format'

const SCENARIOS = [
  { key: 'piso', label: 'META PISO', subtitle: 'Sobrevivência e proteção de caixa' },
  { key: 'base', label: 'META BASE', subtitle: 'Compromisso oficial do orçamento' },
  { key: 'desafio', label: 'META DESAFIO', subtitle: 'Crescimento acelerado e apostas' },
]

export function Stage04Metas({
  plan,
  onSave,
  onSuggest,
  saving,
  onAskAi,
}: {
  plan: PlanResponse
  onSave: (data: any, markCompleted?: boolean) => void
  onSuggest: () => void
  saving: boolean
  onAskAi: (prompt: string) => void
}) {
  const [form, setForm] = useState<any>(plan.stage_data.stage_04 || {})
  const [newIndLabel, setNewIndLabel] = useState('')
  const [newIndUnit, setNewIndUnit] = useState<'currency' | 'count' | 'percent'>('currency')
  const [newIndBase, setNewIndBase] = useState<number>(0)
  const calc = plan.computed.stage_04

  useEffect(() => {
    setForm(plan.stage_data.stage_04 || {})
  }, [plan.id, plan.stage_data.stage_04])

  function commit(next: any) {
    setForm(next)
    onSave(next, false)
  }

  function updateIndicatorBase(code: string, value: number) {
    commit({
      ...form,
      indicators_base: {
        ...(form.indicators_base || {}),
        [code]: value,
      },
    })
  }

  function addCustomIndicator() {
    const label = newIndLabel.trim()
    if (!label) return
    const list: any[] = [...(form.custom_indicators || [])]
    const code = `custom_${Date.now().toString(36)}`
    list.push({ code, label, unit: newIndUnit, base_value: newIndBase || 0 })
    commit({ ...form, custom_indicators: list })
    setNewIndLabel('')
    setNewIndBase(0)
  }

  function updateCustomIndicator(idx: number, field: string, value: any) {
    const list = [...(form.custom_indicators || [])]
    list[idx] = { ...list[idx], [field]: value }
    commit({ ...form, custom_indicators: list })
  }

  function removeCustomIndicator(idx: number) {
    const list = [...(form.custom_indicators || [])]
    list.splice(idx, 1)
    commit({ ...form, custom_indicators: list })
  }

  function updateScenario(key: string, field: string, value: any) {
    commit({
      ...form,
      scenarios: {
        ...form.scenarios,
        [key]: { ...(form.scenarios?.[key] || {}), [field]: value },
      },
    })
  }

  function updateIndicatorGrowth(scenarioKey: string, indicatorCode: string, rawVal: string) {
    const parsed = rawVal === '' ? null : Number(rawVal)
    const sc = form.scenarios?.[scenarioKey] || {}
    commit({
      ...form,
      scenarios: {
        ...form.scenarios,
        [scenarioKey]: {
          ...sc,
          indicator_growth_pct: {
            ...(sc.indicator_growth_pct || {}),
            [indicatorCode]: parsed,
          },
        },
      },
    })
  }

  function updatePremise(idx: number, field: string, value: string) {
    const arr = [...(form.critical_premises || [])]
    arr[idx] = { ...arr[idx], [field]: value }
    commit({ ...form, critical_premises: arr })
  }

  const riskPills: string[] = []
  const protect = plan.stage_data.stage_02?.tows?.protect
  if (protect?.trim()) riskPills.push(protect.trim())
  Object.entries(plan.stage_data.stage_01?.lever_cards || {}).forEach(([k, v]: any) => {
    if (v?.risk?.trim()) riskPills.push(`${k}: ${v.risk.trim()}`)
  })

  function addRiskPill(text: string) {
    const arr = [...(form.critical_premises || [])]
    const emptyIdx = arr.findIndex((p: any) => !p.premise?.trim())
    if (emptyIdx >= 0) {
      arr[emptyIdx] = { ...arr[emptyIdx], premise: text }
      commit({ ...form, critical_premises: arr })
    }
  }

  function fmtIndicator(val: number, unit: string) {
    if (unit === 'count') return fmtNum(val, 0)
    if (unit === 'percent') return fmtPct(val, 1)
    return fmtBRL(val)
  }

  const customList: any[] = form.custom_indicators || []

  return (
    <div className="space-y-6">
      <StageHeader
        code="04"
        tier="ESTRATÉGICO"
        title="Metas em Cenários e Indicadores"
        question="Quanto é dado, quanto é aposta?"
        subtitle="Projete os indicadores da empresa (Valor Ganho, Faturamento, Recebimento, Contratos e outros indicadores próprios) nos cenários Piso, Base e Desafio com percentuais de crescimento editáveis."
        stageHelp="Preencha primeiro a linha de base dos indicadores da empresa (você pode adicionar novos indicadores base em R$, Quantidade ou %). Depois compare os 3 cenários (Piso, Base e Desafio) ajustando o % de crescimento de cada indicador. A meta escolhida alimenta o Motor de Receita, o Orçamento, os OKRs (Etapa 08) e o Power BI."
        onAskAi={onAskAi}
      />

      {/* QUADRO 1 · Linha de Base dos Indicadores da Empresa + Adicionar Novos */}
      <SectionBox
        step="QUADRO 1"
        title={`Indicadores Base da Empresa (${plan.base_year})`}
        subtitle={`Base realizada de ${plan.base_year} para projetar os percentuais variáveis de crescimento em ${plan.plan_year}.`}
        help="Faturamento puxa automaticamente da Ficha da Empresa (Etapa 00), mas todos os indicadores podem ser editados e você pode criar novos indicadores base próprios abaixo — eles entram automaticamente nos 3 cenários, nos OKRs e no Power BI."
        onAskAi={onAskAi}
        accent
        action={
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[10px] uppercase text-[#808080]">Ambição {plan.plan_year} (Etapa 03)</div>
              <div className="text-sm font-extrabold text-[#F37021]">{fmtBRL(calc.ambition_plan_year)}</div>
            </div>
            <button type="button" onClick={onSuggest} className="maxx-btn-secondary text-xs">
              <Wand2 className="w-4 h-4 text-[#F37021]" /> Sugerir Cenários
            </button>
          </div>
        }
      >
        {/* 4 Indicadores Padrão */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <NumberField
            label={`Valor Ganho (${plan.base_year})`}
            prefix="R$"
            value={form.indicators_base?.valor_ganho ?? 0}
            onChange={(v) => updateIndicatorBase('valor_ganho', v)}
          />
          <NumberField
            label={`Faturamento (${plan.base_year})`}
            prefix="R$"
            value={form.indicators_base?.faturamento ?? calc.revenue_base}
            onChange={(v) => updateIndicatorBase('faturamento', v)}
            help="Puxa automaticamente da Ficha da Empresa (Etapa 00), mas pode ser ajustado aqui."
            onAskAi={onAskAi}
          />
          <NumberField
            label={`Recebimento (${plan.base_year})`}
            prefix="R$"
            value={form.indicators_base?.recebimento ?? 0}
            onChange={(v) => updateIndicatorBase('recebimento', v)}
          />
          <NumberField
            label={`Contratos (${plan.base_year})`}
            suffix="un"
            value={form.indicators_base?.contratos ?? 0}
            onChange={(v) => updateIndicatorBase('contratos', v)}
          />
        </div>

        {/* Indicadores Adicionais da Empresa */}
        {customList.length > 0 && (
          <div className="pt-3 border-t border-[#2A2A2A] space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#F37021]">
              Indicadores Adicionais ({customList.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {customList.map((ci: any, idx: number) => (
                <div
                  key={ci.code || idx}
                  className="p-3 rounded-xl bg-[#121212] border border-[#333333] grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_120px_140px_28px] gap-2 items-center"
                >
                  <input
                    className="maxx-input text-xs py-2"
                    placeholder="Nome do indicador"
                    value={ci.label || ''}
                    onChange={(e) => updateCustomIndicator(idx, 'label', e.target.value)}
                  />
                  <select
                    className="maxx-input text-xs py-2 px-2"
                    value={ci.unit || 'currency'}
                    onChange={(e) => updateCustomIndicator(idx, 'unit', e.target.value)}
                  >
                    <option value="currency">R$ (Moeda)</option>
                    <option value="count">Quantidade</option>
                    <option value="percent">% (Percentual)</option>
                  </select>
                  <FormattedNumberInput
                    mode={ci.unit === 'currency' ? 'currency' : ci.unit === 'percent' ? 'percent' : 'integer'}
                    prefix={ci.unit === 'currency' ? 'R$' : undefined}
                    suffix={ci.unit === 'percent' ? '%' : ci.unit === 'count' ? 'un' : undefined}
                    className="text-xs py-2"
                    value={ci.base_value ?? 0}
                    onChange={(v) => updateCustomIndicator(idx, 'base_value', v ?? 0)}
                  />
                  <button
                    type="button"
                    onClick={() => removeCustomIndicator(idx)}
                    className="w-7 h-7 inline-flex items-center justify-center text-[#808080] hover:text-red-400 transition"
                    title="Remover indicador"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Barra para adicionar novo indicador base */}
        <div className="pt-3 border-t border-[#2A2A2A]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#808080] mb-2">
            + Adicionar novo indicador base para a empresa
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_160px_180px_auto] gap-2.5 items-center">
            <input
              className="maxx-input text-xs py-2.5"
              placeholder="Ex.: Ticket Médio, Margem Bruta, NPS, Leads Qualificados..."
              value={newIndLabel}
              onChange={(e) => setNewIndLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addCustomIndicator()
                }
              }}
            />
            <select
              className="maxx-input text-xs py-2.5"
              value={newIndUnit}
              onChange={(e) => setNewIndUnit(e.target.value as 'currency' | 'count' | 'percent')}
            >
              <option value="currency">R$ Monetário</option>
              <option value="count">Quantidade (un)</option>
              <option value="percent">Percentual (%)</option>
            </select>
            <FormattedNumberInput
              mode={newIndUnit === 'currency' ? 'currency' : newIndUnit === 'percent' ? 'percent' : 'integer'}
              prefix={newIndUnit === 'currency' ? 'R$' : undefined}
              suffix={newIndUnit === 'percent' ? '%' : newIndUnit === 'count' ? 'un' : undefined}
              placeholder={`Base ${plan.base_year}`}
              className="text-xs py-2.5"
              value={newIndBase}
              onChange={(v) => setNewIndBase(v ?? 0)}
            />
            <button
              type="button"
              disabled={!newIndLabel.trim()}
              onClick={addCustomIndicator}
              className="maxx-btn-primary text-xs py-2.5 px-4 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> Adicionar Indicador
            </button>
          </div>
        </div>
      </SectionBox>

      {/* QUADRO 2 · 3 Cenários com TODOS os indicadores (padrão + customizados) */}
      <SectionBox
        step="QUADRO 2"
        title="Cenários Comparativos (Piso, Base e Desafio)"
        subtitle="Edite o % de crescimento individual de cada indicador em cada cenário e escolha sua meta oficial."
        help="PISO é o cenário conservador que protege caixa e dívidas; BASE é o orçamento oficial que vai para a DRE; DESAFIO é o teto agressivo de crescimento. Todos os novos indicadores adicionados acima aparecem automaticamente aqui."
        onAskAi={onAskAi}
      >
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {SCENARIOS.map((sc) => {
            const d = form.scenarios?.[sc.key] || {}
            const c = calc.scenarios[sc.key]
            const chosen = form.chosen_scenario === sc.key
            return (
              <div
                key={sc.key}
                className={`maxx-card flex flex-col justify-between space-y-4 ${
                  chosen ? 'border-[#F37021] ring-1 ring-[#F37021]' : ''
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold text-white">{sc.label}</h3>
                      <p className="text-[11px] text-[#808080]">{sc.subtitle}</p>
                    </div>
                    {chosen && <span className="maxx-badge-orange">ESCOLHIDA</span>}
                  </div>

                  {/* Grade de Indicadores (4 padrão + customizados) */}
                  <div className="p-3 rounded-xl bg-[#111111] border border-[#333333] space-y-2.5">
                    <div className="grid grid-cols-12 text-[10px] font-bold uppercase text-[#808080] pb-1 border-b border-[#333333]">
                      <span className="col-span-4">Indicador</span>
                      <span className="col-span-4 text-center">% Cresc.</span>
                      <span className="col-span-4 text-right">Meta {plan.plan_year}</span>
                    </div>
                    {(c.indicators || []).map((ind: any) => {
                      const rawGrowth = d.indicator_growth_pct?.[ind.code]
                      const displayGrowth = rawGrowth !== undefined && rawGrowth !== null ? rawGrowth : ind.growth_pct
                      return (
                        <div key={ind.code} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                          <span
                            className={`col-span-4 font-semibold truncate ${ind.code === 'faturamento' ? 'text-[#F37021]' : 'text-white'}`}
                            title={ind.label}
                          >
                            {ind.label}
                          </span>
                          <div className="col-span-4">
                            <FormattedNumberInput
                              value={displayGrowth}
                              mode="percent"
                              suffix="%"
                              alignRight
                              className="text-xs py-1 pr-7"
                              onChange={(v) => updateIndicatorGrowth(sc.key, ind.code, v === null ? '' : String(v))}
                            />
                          </div>
                          <span className="col-span-4 text-right font-bold text-white truncate" title={fmtIndicator(ind.target_value, ind.unit)}>
                            {fmtIndicator(ind.target_value, ind.unit)}
                          </span>
                        </div>
                      )
                    })}
                  </div>

                  {/* Resumo EBITDA e Governança */}
                  <div className="p-3 rounded-xl bg-[#111111]/70 border border-[#333333] space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#808080]">EBITDA Alvo ({fmtPct(d.ebitda_margin_pct)})</span>
                      <strong className="text-[#F37021]">{fmtBRL(c.ebitda)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#808080]">Teto custos e despesas</span>
                      <strong className="text-white">{fmtBRL(c.cost_ceiling)}</strong>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1.5">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#333333] text-[#F3F3F3]">
                        {fmtPct(c.bet_growth_pct, 0)} aposta
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded ${c.covers_partners_and_debt ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>
                        {c.covers_partners_and_debt ? 'Fecha sócios + dívida' : 'Não cobre sócios + dívida'}
                      </span>
                    </div>
                  </div>

                  {/* Drivers Complementares */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <NumberField label="Volume (%)" suffix="%" value={d.volume_pct} onChange={(v) => updateScenario(sc.key, 'volume_pct', v)} />
                    <NumberField label="Preço (%)" suffix="%" value={d.price_pct} onChange={(v) => updateScenario(sc.key, 'price_pct', v)} />
                    <NumberField label="Frentes novas" prefix="R$" value={d.new_fronts} onChange={(v) => updateScenario(sc.key, 'new_fronts', v)} />
                    <NumberField label="Margem EBITDA" suffix="%" value={d.ebitda_margin_pct} onChange={(v) => updateScenario(sc.key, 'ebitda_margin_pct', v)} />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(['origin_volume', 'origin_price', 'origin_new'] as const).map((oKey, idx) => (
                      <select
                        key={oKey}
                        className="maxx-input text-[11px] px-2 py-1.5"
                        value={d[oKey] || ''}
                        onChange={(e) => updateScenario(sc.key, oKey, e.target.value)}
                      >
                        <option value="">{['Orig. Vol', 'Orig. Preço', 'Orig. Novas'][idx]}</option>
                        <option value="Histórico">Histórico</option>
                        <option value="Decisão">Decisão</option>
                        <option value="Aposta">Aposta</option>
                      </select>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => commit({ ...form, chosen_scenario: sc.key })}
                  className={chosen ? 'maxx-btn-primary w-full text-xs' : 'maxx-btn-secondary w-full text-xs'}
                >
                  {chosen ? <><CheckCircle2 className="w-4 h-4" /> META ESCOLHIDA</> : 'ESCOLHER ESTA META'}
                </button>
              </div>
            )
          })}
        </div>
      </SectionBox>

      {/* QUADRO 3 · 3 Premissas que derrubam */}
      <SectionBox
        step="QUADRO 3"
        title="As 3 Premissas que Derrubam a Meta Escolhida"
        subtitle="Mapeie os 3 maiores riscos do cenário escolhido e o indicador que avisa cedo."
        help="Essas premissas podem ser transformadas em OKRs com 1 clique na Etapa 08 e serão acompanhadas todo mês (No trilho / Atenção / Fora do trilho) na Etapa 11."
        onAskAi={onAskAi}
      >
        {riskPills.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {riskPills.map((r) => (
              <button key={r} type="button" onClick={() => addRiskPill(r)} className="text-xs px-3 py-1 rounded-full bg-[#111111] border border-[#F37021]/40 text-[#F3F3F3] hover:bg-[#F37021] transition">
                + {r}
              </button>
            ))}
          </div>
        )}
        <div className="space-y-3">
          {(form.critical_premises || []).map((p: any, idx: number) => (
            <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <textarea rows={2} className="maxx-textarea min-h-[56px]" placeholder={`Premissa crítica ${idx + 1}`} value={p.premise || ''} onChange={(e) => updatePremise(idx, 'premise', e.target.value)} />
              <textarea rows={2} className="maxx-textarea min-h-[56px]" placeholder="Indicador que avisa cedo (entra nos OKRs e Forecast)" value={p.early_indicator || ''} onChange={(e) => updatePremise(idx, 'early_indicator', e.target.value)} />
            </div>
          ))}
        </div>
      </SectionBox>

      <StageFooter
        deliverable="Metas de todos os indicadores da empresa + 3 premissas críticas"
        feeds="Motor de Receita (05), Orçamento (07), OKRs vinculados (08) e Power BI"
        onComplete={() => onSave(form, true)}
        saving={saving}
        completed={plan.completed_stages.includes(4)}
      />
    </div>
  )
}

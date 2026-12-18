import React, { useState, useEffect } from 'react'
import { AlertTriangle, Sparkles, CheckCircle2 } from 'lucide-react'
import type { PlanResponse } from '../types/plan'
import { StageHeader, StageFooter, NumberField, FieldLabel, SectionBox } from '../components/ui/FormControls'
import { fmtBRL, fmtPct } from '../utils/format'

export function Stage06Impostos({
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
  const [form, setForm] = useState<any>(plan.stage_data.stage_06 || {})
  const [showCalc, setShowCalc] = useState(true)
  const calc = plan.computed.stage_06

  useEffect(() => {
    setForm(plan.stage_data.stage_06 || {})
  }, [plan.id])

  function commit(next: any) {
    setForm(next)
    onSave(next, false)
  }

  function applyRate(mode: 'sem_repasse' | 'com_repasse', rate: number) {
    commit({ ...form, applied_mode: mode, applied_rate_pct: rate, applied: true })
  }

  return (
    <div className="space-y-6">
      <StageHeader
        code="06"
        tier="TÁTICO"
        title={`Impostos ${plan.plan_year} (Reforma Tributária CBS/IBS)`}
        question={`Quanto de imposto em ${plan.plan_year}?`}
        subtitle="Simule o impacto da CBS/IBS por regime tributário, avalie repasse para clientes CNPJ e aplique a carga efetiva na DRE."
        stageHelp="Simule como a Reforma Tributária (CBS/IBS) afeta a carga tributária no Simples Nacional (Dentro do DAS ou Híbrido), Lucro Presumido ou Lucro Real. Compare o cenário sem repasse vs. repassando a CBS aos clientes B2B e clique em 'Usar no Orçamento' para alimentar a DRE da Etapa 07. Sempre valide o número final com sua contabilidade."
        onAskAi={onAskAi}
      />

      <SectionBox
        step="QUADRO 1"
        title="Regime Tributário e Parâmetros da Simulação"
        subtitle="Configure o regime, o percentual de vendas para CNPJ e a alíquota atual."
        help="Se você não souber o percentual exato de compras que geram crédito de CBS, clique em 'Não sei · Estimar' para usar a referência do seu segmento."
        onAskAi={onAskAi}
      >
        <div>
          <FieldLabel label="Regime tributário" onAskAi={onAskAi} help="Vem da Ficha da Empresa, mas você pode simular os 3 regimes aqui." />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {['Simples Nacional', 'Lucro Presumido', 'Lucro Real'].map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => commit({ ...form, tax_regime: reg })}
                className={`py-2.5 px-4 rounded-xl text-xs font-bold border transition ${
                  form.tax_regime === reg
                    ? 'bg-[#F37021] border-[#F37021] text-white'
                    : 'bg-[#111111] border-[#333333] text-[#F3F3F3] hover:border-[#F37021]'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {form.tax_regime === 'Simples Nacional' && (
            <div>
              <FieldLabel label={`Em ${plan.plan_year}, CBS e IBS ficam dentro do DAS?`} />
              <select
                className="maxx-input"
                value={form.simples_mode || 'Dentro do DAS (Simples tradicional)'}
                onChange={(e) => commit({ ...form, simples_mode: e.target.value })}
              >
                <option value="Dentro do DAS (Simples tradicional)">Dentro do DAS (Simples tradicional)</option>
                <option value="Fora do DAS (Simples híbrido)">Fora do DAS (Simples híbrido)</option>
              </select>
            </div>
          )}
          <NumberField label="% das vendas para empresas (CNPJ)" suffix="%" value={form.b2b_sales_pct} onChange={(v) => commit({ ...form, b2b_sales_pct: v })} />
          <NumberField label={`Impostos sobre receita em ${plan.base_year}`} suffix="%" value={form.tax_rate_base_pct} onChange={(v) => commit({ ...form, tax_rate_base_pct: v })} />
        </div>

        <div>
          <FieldLabel label="Redução setorial da CBS e do IBS (LC 214/2025)" />
          <select
            className="maxx-input"
            value={form.sector_reduction || 'Sem redução'}
            onChange={(e) => commit({ ...form, sector_reduction: e.target.value })}
          >
            <option value="Sem redução">Sem redução</option>
            <option value="30% (profissão intelectual regulamentada)">30% (profissão intelectual regulamentada)</option>
            <option value="60% (saúde, educação, medicamentos e dispositivos)">60% (saúde, educação, medicamentos e dispositivos)</option>
            <option value="Regime específico (seguros, financeiro, planos de saúde, imóveis)">Regime específico (seguros, financeiro, imóveis)</option>
          </select>
        </div>

        <div className="pt-2 border-t border-[#333333]">
          <button type="button" onClick={() => setShowCalc((s) => !s)} className="text-xs font-semibold text-[#F37021] hover:underline">
            {showCalc ? 'Esconder parâmetros do cálculo' : 'Ver como o sistema calculou'}
          </button>

          {showCalc && (
            <div className="mt-3 p-4 rounded-xl bg-[#111111] border border-[#333333] space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <NumberField label={`Alíquota CBS ${plan.plan_year} (ref. TCU 11,3%)`} suffix="%" value={form.cbs_rate_pct} onChange={(v) => commit({ ...form, cbs_rate_pct: v })} />
                <NumberField label="% das compras que geram crédito" suffix="%" value={form.credit_purchases_pct ?? calc.credit_purchases_pct_used} onChange={(v) => commit({ ...form, credit_purchases_pct: v })} />
                <button
                  type="button"
                  onClick={() => commit({ ...form, credit_purchases_pct: calc.heuristic_credit_pct })}
                  className="maxx-btn-secondary text-xs h-[42px]"
                >
                  <Sparkles className="w-4 h-4 text-[#F37021]" /> Não sei · Estimar ({fmtPct(calc.heuristic_credit_pct, 0)})
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {['Serviços', 'Varejo', 'Indústria', 'Distribuição'].map((seg) => (
                  <button
                    key={seg}
                    type="button"
                    onClick={() => commit({ ...form, segment: seg, credit_purchases_pct: null })}
                    className={`text-xs px-3 py-1.5 rounded-lg border ${
                      form.segment === seg ? 'bg-[#F37021]/20 border-[#F37021] text-[#F37021] font-bold' : 'bg-[#1B1B1B] border-[#333333] text-[#808080]'
                    }`}
                  >
                    {seg}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#808080]">{calc.explanation}</p>
            </div>
          )}
        </div>
      </SectionBox>

      {calc.b2b_das_warning && (
        <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400" />
          <div>
            <strong>Atenção comercial B2B:</strong> {form.b2b_sales_pct}% das suas vendas são para CNPJ. Com tudo dentro do DAS, seu cliente aproveita menos crédito tributário comprando de você do que de um concorrente fora do Simples.
          </div>
        </div>
      )}

      {/* Resultados e Aplicação */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="maxx-card space-y-3 border-[#F37021]/40">
          <div className="text-xs font-bold uppercase text-[#808080]">Sem Repassar a CBS ao Cliente</div>
          <div className="text-3xl font-extrabold text-[#F37021]">
            {fmtPct(calc.rate_no_passthrough_pct)}
          </div>
          <div className="text-xs text-[#808080]">
            Faixa estimada: {fmtPct(calc.band_low_pct)} a {fmtPct(calc.band_high_pct)} · Diferença anual vs {plan.base_year}:{' '}
            <strong className="text-white">{calc.annual_diff_no_passthrough >= 0 ? '+' : ''}{fmtBRL(calc.annual_diff_no_passthrough)}</strong>
          </div>
          <button
            type="button"
            onClick={() => applyRate('sem_repasse', calc.rate_no_passthrough_pct)}
            className={form.applied && form.applied_mode === 'sem_repasse' ? 'maxx-btn-primary text-xs w-full' : 'maxx-btn-secondary text-xs w-full'}
          >
            {form.applied && form.applied_mode === 'sem_repasse' ? <><CheckCircle2 className="w-4 h-4" /> APLICADA NO ORÇAMENTO</> : 'USAR SEM REPASSE NO ORÇAMENTO'}
          </button>
        </div>

        <div className="maxx-card space-y-3">
          <div className="text-xs font-bold uppercase text-[#808080]">Repassando aos Clientes CNPJ ({form.b2b_sales_pct}%)</div>
          <div className="text-3xl font-extrabold text-white">
            {fmtPct(calc.rate_with_passthrough_pct)}
          </div>
          <div className="text-xs text-[#808080]">
            Diferença anual vs {plan.base_year}:{' '}
            <strong className="text-white">{calc.annual_diff_with_passthrough >= 0 ? '+' : ''}{fmtBRL(calc.annual_diff_with_passthrough)}</strong>
          </div>
          <button
            type="button"
            onClick={() => applyRate('com_repasse', calc.rate_with_passthrough_pct)}
            className={form.applied && form.applied_mode === 'com_repasse' ? 'maxx-btn-primary text-xs w-full' : 'maxx-btn-secondary text-xs w-full'}
          >
            {form.applied && form.applied_mode === 'com_repasse' ? <><CheckCircle2 className="w-4 h-4" /> APLICADA NO ORÇAMENTO</> : 'USAR COM REPASSE NO ORÇAMENTO'}
          </button>
        </div>
      </div>

      <StageFooter
        deliverable={`Carga tributária ${plan.plan_year} aplicada`}
        feeds="Linha de Impostos da DRE e Fluxo de Caixa (Etapa 07)"
        onComplete={() => onSave(form, true)}
        saving={saving}
        completed={plan.completed_stages.includes(6)}
      />
    </div>
  )
}

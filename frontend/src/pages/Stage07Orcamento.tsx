import React, { useState, useEffect } from 'react'
import { Lock, AlertTriangle, TrendingUp, Users } from 'lucide-react'
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import type { PlanResponse } from '../types/plan'
import { StageHeader, NumberField, FieldLabel, SectionBox, FormattedNumberInput } from '../components/ui/FormControls'
import { fmtBRL, fmtPct, MONTHS_PT } from '../utils/format'

const DRE_ROWS = [
  { code: 'receita_bruta', label: 'Receita bruta', bold: true },
  { code: 'impostos', label: '(−) Impostos sobre receita' },
  { code: 'custo_variavel', label: '(−) Custo variável' },
  { code: 'margem_contribuicao', label: '(=) Margem de contribuição', bold: true },
  { code: 'folha', label: '(−) Folha e encargos (time atual)' },
  { code: 'novas_contratacoes', label: '(−) Novas contratações' },
  { code: 'pro_labore', label: '(−) Pró-labore dos sócios' },
  { code: 'marketing', label: '(−) Marketing' },
  { code: 'outras_fixas', label: '(−) Outras despesas fixas' },
  { code: 'ebitda', label: '(=) EBITDA', bold: true, accent: true },
  { code: 'depreciacao', label: '(−) Depreciação' },
  { code: 'juros_divida', label: '(−) Juros da dívida' },
  { code: 'lair', label: '(=) Lucro antes do IR', bold: true },
  { code: 'ir_csll', label: '(−) IR/CSLL' },
  { code: 'lucro_liquido', label: '(=) Lucro líquido', bold: true, accent: true },
]

const CF_ROWS = [
  { code: 'saldo_inicial', label: 'Saldo inicial', bold: true },
  { code: 'recebimentos', label: '(+) Recebimentos de clientes' },
  { code: 'fornecedores_cv', label: '(−) Fornecedores e custo variável' },
  { code: 'impostos_caixa', label: '(−) Impostos (guia mês seguinte)' },
  { code: 'folha_total_caixa', label: '(−) Folha, contratações e pró-labore' },
  { code: 'mkt_fixas_caixa', label: '(−) Marketing e despesas fixas' },
  { code: 'ir_csll_caixa', label: '(−) IR/CSLL' },
  { code: 'parcelas_divida', label: '(−) Parcelas de dívida (juros + principal)' },
  { code: 'investimentos', label: '(−) Investimentos (CAPEX)' },
  { code: 'distribuicao_socios', label: '(−) Distribuição aos sócios' },
  { code: 'saldo_final', label: '(=) Saldo final de caixa', bold: true, accent: true },
  { code: 'caixa_minimo_seguranca', label: 'Caixa mínimo de segurança' },
]

export function Stage07Orcamento({
  plan,
  onSave,
  onLockBudget,
  saving,
  onAskAi,
}: {
  plan: PlanResponse
  onSave: (data: any, markCompleted?: boolean) => void
  onLockBudget: () => void
  saving: boolean
  onAskAi: (prompt: string) => void
}) {
  const [form, setForm] = useState<any>(plan.stage_data.stage_07 || {})
  const [tab, setTab] = useState<'dre' | 'caixa'>('dre')
  const calc = plan.computed.stage_07
  const revModel = plan.stage_data.stage_00?.revenue_model || ''
  const showRecurring = revModel === 'Misto' || revModel.includes('Recorrente')

  useEffect(() => {
    setForm(plan.stage_data.stage_07 || {})
  }, [plan.id])

  function commit(next: any) {
    setForm(next)
    onSave(next, false)
  }

  function updateDebt(idx: number, field: string, value: any) {
    const debts = [...(form.debts || [])]
    debts[idx] = { ...debts[idx], [field]: value }
    commit({ ...form, debts })
  }

  const chartData = MONTHS_PT.map((name, idx) => ({
    month: name,
    Receita: Math.round(calc.dre.months.receita_bruta[idx]),
    EBITDA: Math.round(calc.dre.months.ebitda[idx]),
    SaldoCaixa: Math.round(calc.cashflow.months.saldo_final[idx]),
  }))

  return (
    <div className="space-y-6">
      <StageHeader
        code="07"
        tier="TÁTICO"
        title="Orçamento e Caixa"
        question="Dá lucro? O caixa aguenta?"
        subtitle={`DRE mensal e Fluxo de Caixa ${plan.plan_year} com defasagem de capital de giro, coorte recorrente, dívidas Price e gatilho do Plano B.`}
        stageHelp="Aqui o plano estratégico vira dinheiro no caixa mês a mês. Preencha os custos fixos base, dívidas (calculadas pela Tabela Price), investimentos (CAPEX), distribuição de lucros e o Gatilho do Plano B. Teste o stress-test de -15% de receita e clique em 'Travar Orçamento' para gerar o snapshot oficial que será comparado no Forecast (Etapa 11) e no Power BI."
        onAskAi={onAskAi}
      />

      {/* KPIs Executivos */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="maxx-card p-4">
          <div className="text-[11px] uppercase text-[#808080]">Receita {plan.plan_year}</div>
          <div className="text-lg font-extrabold text-white mt-1">{fmtBRL(calc.summary.revenue_total)}</div>
          <div className="text-[11px] text-[#F37021]">{calc.summary.budget_vs_target_pct >= 0 ? '+' : ''}{fmtPct(calc.summary.budget_vs_target_pct)} vs meta</div>
        </div>
        <div className="maxx-card p-4">
          <div className="text-[11px] uppercase text-[#808080]">EBITDA</div>
          <div className="text-lg font-extrabold text-[#F37021] mt-1">{fmtBRL(calc.summary.ebitda_total)}</div>
          <div className="text-[11px] text-[#808080]">Margem {fmtPct(calc.summary.ebitda_margin_pct)}</div>
        </div>
        <div className="maxx-card p-4">
          <div className="text-[11px] uppercase text-[#808080]">Lucro Líquido</div>
          <div className="text-lg font-extrabold text-white mt-1">{fmtBRL(calc.summary.net_income_total)}</div>
        </div>
        <div className="maxx-card p-4">
          <div className="text-[11px] uppercase text-[#808080]">Menor Caixa ({calc.summary.min_cash_month_name})</div>
          <div className={`text-lg font-extrabold mt-1 ${calc.summary.min_cash_balance < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
            {fmtBRL(calc.summary.min_cash_balance)}
          </div>
        </div>
        <div className="maxx-card p-4 flex flex-col justify-between">
          <div className="text-[11px] uppercase text-[#808080]">Stress-Test</div>
          <label className="flex items-center gap-2 cursor-pointer mt-1">
            <input
              type="checkbox"
              className="accent-[#F37021] w-4 h-4"
              checked={Boolean(form.stress_test_minus_15)}
              onChange={(e) => commit({ ...form, stress_test_minus_15: e.target.checked })}
            />
            <span className="text-xs font-semibold text-white">Receita −15%?</span>
          </label>
        </div>
      </div>

      {/* 1. Base e Premissas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionBox
          step="QUADRO 1"
          title={`Estrutura Fixa Base (${plan.base_year}) e Sazonalidade`}
          help="Informe os custos fixos anuais da empresa. O motor aplica a inflação de custos automaticamente e distribui a receita pela sazonalidade escolhida."
          onAskAi={onAskAi}
        >
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Folha e encargos/ano" prefix="R$" value={form.payroll_base} onChange={(v) => commit({ ...form, payroll_base: v })} />
            <NumberField label="Pró-labore sócios/ano" prefix="R$" value={form.pro_labore_base} onChange={(v) => commit({ ...form, pro_labore_base: v })} />
            <NumberField label="Outras despesas fixas/ano" prefix="R$" value={form.other_fixed_base} onChange={(v) => commit({ ...form, other_fixed_base: v })} />
            <NumberField label="Marketing/ano" prefix="R$" value={form.marketing_base} onChange={(v) => commit({ ...form, marketing_base: v })} />
            <NumberField label="Depreciação/ano" prefix="R$" value={form.depreciation_year} onChange={(v) => commit({ ...form, depreciation_year: v })} />
            <NumberField label="Inflação de custos" suffix="%" value={form.cost_inflation_pct} onChange={(v) => commit({ ...form, cost_inflation_pct: v })} />
          </div>
          <div>
            <FieldLabel label="Sazonalidade da receita" />
            <div className="grid grid-cols-3 gap-2">
              {['Estável', 'Forte no fim do ano', 'Forte no 1º semestre'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => commit({ ...form, seasonality: s })}
                  className={`py-2 px-2 rounded-lg text-[11px] font-semibold border ${
                    form.seasonality === s ? 'bg-[#F37021] border-[#F37021] text-white' : 'bg-[#111111] border-[#333333] text-[#808080]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </SectionBox>

        <SectionBox
          step="QUADRO 2"
          title="Investimentos, Sócios e Plano B"
          help="O CAPEX informado aqui valida automaticamente o custo total das ações 5W2H da Etapa 09. O Gatilho de Contingência monitora o caixa real todo mês na Etapa 11."
          onAskAi={onAskAi}
        >
          <div className="grid grid-cols-2 gap-3">
            <NumberField label={`CAPEX / Investimentos ${plan.plan_year}`} prefix="R$" value={form.capex_year} onChange={(v) => commit({ ...form, capex_year: v })} />
            <div>
              <FieldLabel label="Mês do investimento" />
              <select className="maxx-input" value={form.capex_month || 4} onChange={(e) => commit({ ...form, capex_month: Number(e.target.value) })}>
                {MONTHS_PT.map((m, idx) => <option key={m} value={idx + 1}>{m}</option>)}
              </select>
            </div>
            <NumberField label="Distribuição de lucros/ano" prefix="R$" value={form.profit_distribution_year} onChange={(v) => commit({ ...form, profit_distribution_year: v })} />
            <NumberField label="Caixa mínimo (meses fixo)" suffix="m" value={form.min_safety_cash_months} onChange={(v) => commit({ ...form, min_safety_cash_months: v })} />
          </div>
          <div className="p-3.5 rounded-xl bg-[#111111] border border-[#F37021]/40 space-y-2.5">
            <div className="text-xs font-bold uppercase text-[#F37021] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> Gatilho de Contingência (Plano B)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <NumberField label="Se caixa cair abaixo de" prefix="R$" value={form.contingency_cash_threshold} onChange={(v) => commit({ ...form, contingency_cash_threshold: v })} />
              <div className="md:col-span-2">
                <FieldLabel label="Então eu faço (ação imediata)" />
                <textarea rows={2} className="maxx-textarea min-h-[58px]" placeholder="Ex.: Congelar contratações e cortar 30% de marketing" value={form.contingency_plan || ''} onChange={(e) => commit({ ...form, contingency_plan: e.target.value })} />
              </div>
            </div>
          </div>
        </SectionBox>
      </div>

      {/* Coorte Recorrente (se Misto ou Recorrente) */}
      {showRecurring && (
        <div className="maxx-card space-y-3">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h2 className="text-sm font-bold uppercase text-[#F37021]">3 · Carteira Recorrente (MRR e Churn)</h2>
            {calc.cohort.enabled && (
              <div className="text-xs text-[#F3F3F3] flex gap-4">
                <span>Clientes Dez/{plan.plan_year}: <strong>{calc.cohort.customers_dec}</strong></span>
                <span>MRR Dez: <strong className="text-[#F37021]">{fmtBRL(calc.cohort.mrr_dec)}</strong></span>
                <span>Receita Recorrente/Ano: <strong>{fmtBRL(calc.cohort.recurring_revenue_year)}</strong></span>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <NumberField label={`Clientes ativos dez/${plan.base_year}`} value={form.recurring?.active_customers_dec} onChange={(v) => commit({ ...form, recurring: { ...form.recurring, active_customers_dec: v } })} />
            <NumberField label="Mensalidade média" prefix="R$" value={form.recurring?.avg_monthly_fee} onChange={(v) => commit({ ...form, recurring: { ...form.recurring, avg_monthly_fee: v } })} />
            <NumberField label="Churn mensal" suffix="%" value={form.recurring?.monthly_churn_pct} onChange={(v) => commit({ ...form, recurring: { ...form.recurring, monthly_churn_pct: v } })} />
            <NumberField label="Novos clientes/mês" value={form.recurring?.new_customers_month} onChange={(v) => commit({ ...form, recurring: { ...form.recurring, new_customers_month: v } })} />
            <NumberField label={`Reajuste ${plan.plan_year}`} suffix="%" value={form.recurring?.fee_readjustment_pct} onChange={(v) => commit({ ...form, recurring: { ...form.recurring, fee_readjustment_pct: v } })} />
          </div>
        </div>
      )}

      {/* Dívidas & Crescimento do Time */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="maxx-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase text-[#F37021]">4 · Dívidas (Tabela Price)</h2>
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
              <input type="checkbox" className="accent-[#F37021]" checked={Boolean(form.has_debts)} onChange={(e) => commit({ ...form, has_debts: e.target.checked })} />
              Empresa possui dívidas?
            </label>
          </div>
          {form.has_debts && (
            <div className="space-y-2">
              {(form.debts || []).map((d: any, idx: number) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input className="maxx-input text-xs col-span-4" placeholder="Nome dívida" value={d.name || ''} onChange={(e) => updateDebt(idx, 'name', e.target.value)} />
                  <div className="col-span-3">
                    <FormattedNumberInput mode="currency" prefix="R$" className="text-xs py-1.5 pl-8" value={d.balance || 0} onChange={(v) => updateDebt(idx, 'balance', v ?? 0)} />
                  </div>
                  <div className="col-span-2">
                    <FormattedNumberInput mode="percent" suffix="%" className="text-xs py-1.5 pr-6" value={d.monthly_rate_pct || 0} onChange={(v) => updateDebt(idx, 'monthly_rate_pct', v ?? 0)} />
                  </div>
                  <div className="col-span-1">
                    <FormattedNumberInput mode="integer" className="text-xs py-1.5 px-1 text-center" value={d.remaining_installments || 0} onChange={(v) => updateDebt(idx, 'remaining_installments', v ?? 0)} />
                  </div>
                  <div className="col-span-2 text-right text-xs font-bold text-[#F37021]">
                    {fmtBRL(calc.debts[idx]?.pmt || 0)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="maxx-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase text-[#F37021] flex items-center gap-1.5">
              <Users className="w-4 h-4" /> 5 · Crescimento do Time
            </h2>
            <span className="text-xs text-[#808080]">Time projetado: <strong className="text-white">{calc.hiring.projected_headcount} pessoas</strong></span>
          </div>
          {calc.hiring.events.length > 0 ? (
            <div className="space-y-1.5">
              {calc.hiring.events.map((ev: any, idx: number) => (
                <div key={idx} className="flex justify-between text-xs p-2 rounded-lg bg-[#111111] border border-[#333333]">
                  <span className="text-white font-medium">{MONTHS_PT[ev.month - 1]}: {ev.role}</span>
                  <span className="text-[#F37021] font-bold">{fmtBRL(ev.monthly_cost)}/mês</span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-[#808080]">Impacto anual: <strong className="text-white">{fmtBRL(calc.hiring.total_cost_year)}</strong></span>
                <button
                  type="button"
                  onClick={() => commit({ ...form, apply_hiring_to_budget: !form.apply_hiring_to_budget })}
                  className={form.apply_hiring_to_budget ? 'maxx-btn-primary text-xs py-1.5' : 'maxx-btn-secondary text-xs py-1.5'}
                >
                  {form.apply_hiring_to_budget ? 'APLICADO À DRE E CAIXA' : 'APLICAR À DRE E AO CAIXA'}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#808080]">Nenhuma contratação adicional disparada pelas regras de escala.</p>
          )}
        </div>
      </div>

      {/* Gráfico Receita / EBITDA / Saldo de Caixa */}
      <div className="maxx-card">
        <h3 className="text-xs font-bold uppercase text-[#F37021] mb-3 flex items-center gap-1.5">
          <TrendingUp className="w-4 h-4" /> Evolução Mensal: Receita, EBITDA e Saldo de Caixa ({plan.plan_year})
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid stroke="#333333" strokeDasharray="3 3" />
              <XAxis dataKey="month" stroke="#808080" fontSize={11} />
              <YAxis stroke="#808080" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
              <Tooltip contentStyle={{ backgroundColor: '#111111', borderColor: '#333333', fontSize: 12 }} formatter={(v: any) => fmtBRL(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Receita" fill="#333333" radius={[4, 4, 0, 0]} />
              <Bar dataKey="EBITDA" fill="#F37021" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="SaldoCaixa" name="Saldo Caixa" stroke="#FFFFFF" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabelas DRE e Fluxo de Caixa */}
      <div className="maxx-card space-y-4">
        <div className="flex gap-2 border-b border-[#333333] pb-3">
          <button type="button" onClick={() => setTab('dre')} className={tab === 'dre' ? 'maxx-btn-primary text-xs py-1.5' : 'maxx-btn-secondary text-xs py-1.5'}>
            DRE {plan.plan_year} (12 Meses)
          </button>
          <button type="button" onClick={() => setTab('caixa')} className={tab === 'caixa' ? 'maxx-btn-primary text-xs py-1.5' : 'maxx-btn-secondary text-xs py-1.5'}>
            Fluxo de Caixa {plan.plan_year} (12 Meses)
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="text-[#808080] border-b border-[#333333]">
              <tr>
                <th className="py-2 text-left sticky left-0 bg-[#1B1B1B] min-w-[210px]">Conta</th>
                {MONTHS_PT.map((m) => <th key={m} className="py-2 px-1.5">{m}</th>)}
                <th className="py-2 px-2 text-[#F37021]">TOTAL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#333333]/40">
              {(tab === 'dre' ? DRE_ROWS : CF_ROWS).map((row) => {
                const src = tab === 'dre' ? calc.dre : calc.cashflow
                return (
                  <tr key={row.code} className={row.bold ? 'bg-[#111111]/60 font-bold' : ''}>
                    <td className={`py-2 text-left sticky left-0 bg-[#1B1B1B] ${row.accent ? 'text-[#F37021]' : row.bold ? 'text-white' : 'text-[#F3F3F3]'}`}>
                      {row.label}
                    </td>
                    {src.months[row.code].map((val: number, idx: number) => (
                      <td key={idx} className={`py-2 px-1.5 ${row.accent ? 'text-[#F37021]' : ''}`}>
                        {Math.round(val).toLocaleString('pt-BR')}
                      </td>
                    ))}
                    <td className="py-2 px-2 font-extrabold text-[#F37021]">
                      {Math.round(src.totals[row.code]).toLocaleString('pt-BR')}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trava do Orçamento */}
      <div className="p-5 rounded-xl bg-[#1B1B1B] border border-[#F37021]/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-xs space-y-1">
          <div className="font-bold text-[#F37021] uppercase">Snapshot Imutável para Forecast & Power BI</div>
          <p className="text-[#F3F3F3]">
            Ao travar o orçamento, o sistema grava um snapshot oficial no PostgreSQL (`budget_snapshots` + `fact_budget_monthly`) que será comparado mês a mês na Etapa 11.
          </p>
        </div>
        <button type="button" disabled={saving} onClick={onLockBudget} className="maxx-btn-primary whitespace-nowrap">
          <Lock className="w-4 h-4" />
          {plan.budget_locked ? 'ATUALIZAR TRAVA DO ORÇAMENTO' : 'TRAVAR ORÇAMENTO E SEGUIR'}
        </button>
      </div>
    </div>
  )
}

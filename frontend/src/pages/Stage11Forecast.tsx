import React, { useState, useEffect } from 'react'
import { AlertOctagon, BarChart3 } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import type { PlanResponse } from '../types/plan'
import { StageHeader, NumberField, SectionBox, FormattedNumberInput } from '../components/ui/FormControls'
import { fmtBRL, fmtPct, MONTHS_PT } from '../utils/format'

const FIELD_MAP: Record<string, string> = {
  receita_bruta: 'revenue',
  impostos: 'taxes',
  custo_variavel: 'variable_cost',
  folha_prolabore: 'payroll_prolabore',
  marketing: 'marketing',
  outras_fixas: 'other_fixed',
}

export function Stage11Forecast({
  plan,
  onSave,
  onAskAi,
}: {
  plan: PlanResponse
  onSave: (data: any, markCompleted?: boolean) => void
  onAskAi: (prompt: string) => void
}) {
  const [form, setForm] = useState<any>(plan.stage_data.stage_11 || { months: {} })
  const [activeMonth, setActiveMonth] = useState<number>(1)
  const calc = plan.computed.stage_11

  useEffect(() => {
    setForm(plan.stage_data.stage_11 || { months: {} })
  }, [plan.id])

  const monthInput = form.months?.[String(activeMonth)] || { premise_status: ['', '', ''] }
  const monthReport = calc.months[activeMonth - 1]
  const premises = plan.stage_data.stage_04?.critical_premises || []

  function updateMonthField(field: string, value: any) {
    const next = {
      ...form,
      months: {
        ...form.months,
        [String(activeMonth)]: {
          ...monthInput,
          [field]: value,
        },
      },
    }
    setForm(next)
    onSave(next, false)
  }

  function updatePremiseStatus(idx: number, val: string) {
    const arr = [...(monthInput.premise_status || ['', '', ''])]
    arr[idx] = val
    updateMonthField('premise_status', arr)
  }

  const chartData = calc.months.map((m: any) => {
    const revLine = m.lines.find((l: any) => l.code === 'receita_bruta')
    const ebLine = m.lines.find((l: any) => l.code === 'ebitda')
    return {
      month: m.month_name,
      Orcado: Math.round(revLine?.budgeted || 0),
      Realizado: revLine?.actual != null ? Math.round(revLine.actual) : 0,
      EBITDA_Real: ebLine?.actual != null ? Math.round(ebLine.actual) : 0,
    }
  })

  function badgeClass(status: string) {
    if (status === 'No plano') return 'bg-emerald-500/20 text-emerald-300'
    if (status === 'Atenção') return 'bg-amber-500/20 text-amber-300'
    if (status === 'Fora do plano') return 'bg-red-500/20 text-red-300'
    return 'bg-[#333333] text-[#808080]'
  }

  return (
    <div className="space-y-6">
      <StageHeader
        code="11"
        tier="PÓS-EVENTO"
        title="Forecast vs Realizado"
        question="Todo mês, até o dia 10"
        subtitle="Lance a DRE realizada do mês contra o orçamento travado, monitore desvios no semáforo, gatilho de caixa e projeção YTD."
        stageHelp="Todo mês até o dia 10, selecione o mês e digite os valores realizados da DRE e o saldo final de caixa. O sistema calcula automaticamente os desvios no semáforo (No plano / Atenção / Fora do plano), dispara alerta se o caixa romper o gatilho do Plano B, atualiza a projeção revisada do ano e alimenta a view analytics.vw_dre_orcado_vs_realizado no Power BI."
        onAskAi={onAskAi}
      />

      {/* KPIs YTD + Reprojeção (Diferencial de Engenharia de Dados) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="maxx-card p-4">
          <div className="text-[11px] uppercase text-[#808080]">Meses Lançados</div>
          <div className="text-xl font-extrabold text-[#F37021] mt-1">{calc.launched_months} de 12</div>
        </div>
        <div className="maxx-card p-4">
          <div className="text-[11px] uppercase text-[#808080]">Receita YTD Real</div>
          <div className="text-lg font-extrabold text-white mt-1">{fmtBRL(calc.ytd.actual_revenue)}</div>
          <div className="text-[11px] text-[#808080]">Desvio: {fmtPct(calc.ytd.revenue_variance_pct)}</div>
        </div>
        <div className="maxx-card p-4">
          <div className="text-[11px] uppercase text-[#808080]">EBITDA YTD Real</div>
          <div className="text-lg font-extrabold text-white mt-1">{fmtBRL(calc.ytd.actual_ebitda)}</div>
          <div className="text-[11px] text-[#808080]">Desvio: {fmtPct(calc.ytd.ebitda_variance_pct)}</div>
        </div>
        <div className="maxx-card p-4">
          <div className="text-[11px] uppercase text-[#808080]">Fechamento Reprojetado</div>
          <div className="text-lg font-extrabold text-[#F37021] mt-1">{fmtBRL(calc.ytd.reprojected_year_revenue)}</div>
          <div className="text-[10px] text-[#808080]">Real YTD + Orçado futuro</div>
        </div>
        <div className="maxx-card p-4">
          <div className="text-[11px] uppercase text-[#808080]">EBITDA Ano Reprojetado</div>
          <div className="text-lg font-extrabold text-white mt-1">{fmtBRL(calc.ytd.reprojected_year_ebitda)}</div>
        </div>
      </div>

      {/* Seletor de Mês */}
      <div className="flex flex-wrap gap-2">
        {MONTHS_PT.map((label, idx) => {
          const m = idx + 1
          const hasData = calc.months[idx].has_data
          return (
            <button
              key={m}
              type="button"
              onClick={() => setActiveMonth(m)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                activeMonth === m
                  ? 'bg-[#F37021] border-[#F37021] text-white'
                  : 'bg-[#1B1B1B] border-[#333333] text-[#F3F3F3] hover:border-[#F37021]'
              }`}
            >
              {label} {hasData && '●'}
            </button>
          )
        })}
      </div>

      {/* Alerta Gatilho de Caixa */}
      {monthReport.trigger_fired && (
        <div className="p-4 rounded-xl bg-red-500/20 border-2 border-red-500 flex items-start gap-3 text-xs text-red-200">
          <AlertOctagon className="w-6 h-6 shrink-0 text-red-400" />
          <div>
            <div className="font-extrabold uppercase text-sm text-white">
              GATILHO DISPAROU: SALDO ABAIXO DE {fmtBRL(monthReport.trigger_threshold)}
            </div>
            <p className="mt-1">
              <strong>Plano B combinado:</strong> {monthReport.contingency_plan || 'Acione imediatamente o plano de contingência definido na Etapa 07.'}
            </p>
          </div>
        </div>
      )}

      {/* Leitura do Mês */}
      <div className="maxx-card border-l-4 border-l-[#F37021] text-xs">
        <span className="font-bold uppercase text-[#F37021]">Leitura de {monthReport.month_name}: </span>
        <span className="text-[#F3F3F3]">{monthReport.reading}</span>
      </div>

      {/* Tabela DRE Realizado vs Orçado */}
      <div className="maxx-card overflow-x-auto">
        <h3 className="text-xs font-bold uppercase text-[#F37021] mb-3">
          DRE Realizada vs Orçamento Travado · {monthReport.month_name}/{plan.plan_year}
        </h3>
        <table className="w-full text-xs text-left">
          <thead className="text-[#808080] border-b border-[#333333]">
            <tr>
              <th className="py-2">Linha da DRE</th>
              <th className="py-2 text-right">Orçado</th>
              <th className="py-2 text-right">Realizado (R$)</th>
              <th className="py-2 text-right">Desvio (%)</th>
              <th className="py-2 text-center">Semáforo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#333333]/50">
            {monthReport.lines.map((ln: any) => {
              const fieldKey = FIELD_MAP[ln.code]
              const isEbitda = ln.code === 'ebitda'
              return (
                <tr key={ln.code} className={isEbitda ? 'bg-[#111111] font-extrabold' : ''}>
                  <td className={`py-2.5 ${isEbitda ? 'text-[#F37021]' : 'text-white'}`}>{ln.label}</td>
                  <td className="py-2.5 text-right text-[#F3F3F3]">{fmtBRL(ln.budgeted)}</td>
                  <td className="py-2.5 text-right w-44">
                    {isEbitda ? (
                      <span className="text-[#F37021]">{fmtBRL(ln.actual)}</span>
                    ) : (
                      <FormattedNumberInput
                        mode="currency"
                        prefix="R$"
                        allowNull
                        alignRight
                        placeholder="0,00"
                        className="text-xs py-1.5 pl-9"
                        value={monthInput[fieldKey] ?? null}
                        onChange={(v) => updateMonthField(fieldKey, v)}
                      />
                    )}
                  </td>
                  <td className="py-2.5 text-right">
                    {ln.variance_pct != null ? `${ln.variance_pct > 0 ? '+' : ''}${fmtPct(ln.variance_pct)}` : '—'}
                  </td>
                  <td className="py-2.5 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${badgeClass(ln.status)}`}>
                      {ln.status}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="text-[11px] text-[#808080] mt-3">
          Semáforo: <strong>No plano</strong> (até 5% desfavorável) · <strong>Atenção</strong> (5% a 15%) · <strong>Fora do plano</strong> (&gt;15%). Se Impostos ficar vazio, o EBITDA estima automaticamente pela alíquota travada.
        </p>
      </div>

      {/* Caixa e Premissas do Mês */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="maxx-card space-y-3">
          <h3 className="text-xs font-bold uppercase text-[#F37021]">Caixa no Fim de {monthReport.month_name}</h3>
          <NumberField
            label="Saldo de caixa realizado"
            prefix="R$"
            value={monthInput.ending_cash}
            onChange={(v) => updateMonthField('ending_cash', v)}
            help={`Comparado automaticamente com o gatilho do Plano B (${fmtBRL(monthReport.trigger_threshold)}).`}
          />
        </div>
        <div className="maxx-card space-y-3">
          <h3 className="text-xs font-bold uppercase text-[#F37021]">Premissas que Derrubam a Meta</h3>
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center">
              <span className="col-span-7 text-xs text-[#F3F3F3] truncate">
                {premises[i]?.premise || `Premissa crítica ${i + 1}`}
              </span>
              <select
                className="maxx-input text-xs py-1.5 col-span-5"
                value={monthInput.premise_status?.[i] || ''}
                onChange={(e) => updatePremiseStatus(i, e.target.value)}
              >
                <option value="">Escolha…</option>
                <option value="No trilho">No trilho</option>
                <option value="Atenção">Atenção</option>
                <option value="Fora do trilho">Fora do trilho</option>
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Gráfico Orçado vs Realizado */}
      <div className="maxx-card">
        <h3 className="text-xs font-bold uppercase text-[#F37021] mb-3 flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4" /> Receita Orçada vs Realizada ({plan.plan_year})
        </h3>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid stroke="#333333" strokeDasharray="3 3" />
              <XAxis dataKey="month" stroke="#808080" fontSize={11} />
              <YAxis stroke="#808080" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
              <Tooltip contentStyle={{ backgroundColor: '#111111', borderColor: '#333333', fontSize: 12 }} formatter={(v: any) => fmtBRL(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Orcado" name="Orçado" fill="#333333" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Realizado" name="Realizado" fill="#F37021" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

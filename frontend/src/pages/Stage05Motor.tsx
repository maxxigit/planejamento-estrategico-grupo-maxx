import React, { useState, useEffect } from 'react'
import { AlertTriangle, CheckCircle2, Users } from 'lucide-react'
import type { PlanResponse } from '../types/plan'
import { StageHeader, StageFooter, NumberField, FieldLabel, SectionBox } from '../components/ui/FormControls'
import { fmtBRL, fmtNum } from '../utils/format'

export function Stage05Motor({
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
  const [form, setForm] = useState<any>(plan.stage_data.stage_05 || {})
  const calc = plan.computed.stage_05

  useEffect(() => {
    setForm(plan.stage_data.stage_05 || {})
  }, [plan.id])

  function update(field: string, value: any) {
    const next = { ...form, [field]: value }
    setForm(next)
    onSave(next, false)
  }

  const verdictStyle =
    calc.verdict.code === 'cabe'
      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
      : calc.verdict.code === 'cabe_contratando'
        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
        : 'bg-red-500/15 border-red-500/40 text-red-300'

  return (
    <div className="space-y-6">
      <StageHeader
        code="05"
        tier="TÁTICO"
        title="Motor de Receita e Capacidade"
        question="A meta cabe na operação?"
        subtitle="Funil reverso da meta + capacidade comercial, entrega operacional e agenda dos sócios mês a mês."
        stageHelp="Esta etapa testa se a meta escolhida na Etapa 04 cabe na sua operação atual. O sistema calcula quantas vendas novas e quantos leads serão necessários, verifica se os vendedores e a equipe de entrega suportam o volume e alerta se a agenda do dono vai estourar. As contratações necessárias vão direto para o Orçamento (Etapa 07)."
        onAskAi={onAskAi}
      />

      {/* Veredito */}
      <div className={`p-5 rounded-xl border flex items-start gap-3 ${verdictStyle}`}>
        {calc.verdict.code === 'cabe' ? <CheckCircle2 className="w-6 h-6 shrink-0" /> : <AlertTriangle className="w-6 h-6 shrink-0" />}
        <div>
          <div className="text-sm font-extrabold uppercase">{calc.verdict.label}</div>
          <p className="text-xs mt-1 opacity-90">{calc.verdict.reason}</p>
        </div>
      </div>

      {/* KPIs do Funil Reverso */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: `Meta ${plan.plan_year}`, val: fmtBRL(calc.chosen_target) },
          { label: 'Vem da Base Atual', val: fmtBRL(calc.revenue_from_base) },
          { label: 'Precisa Vender (Novo)', val: fmtBRL(calc.revenue_new_needed), hi: true },
          { label: 'Vendas Novas / Ano', val: fmtNum(calc.new_sales_year, 0) },
          { label: 'Leads / Mês Pico', val: `${fmtNum(calc.leads_peak_month, 0)} (${calc.leads_vs_now}× hoje)` },
        ].map((k) => (
          <div key={k.label} className="maxx-card p-4">
            <div className="text-[11px] uppercase text-[#808080]">{k.label}</div>
            <div className={`text-lg font-extrabold mt-1 ${k.hi ? 'text-[#F37021]' : 'text-white'}`}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Entradas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionBox
          step="QUADRO 1"
          title="Funil Reverso da Meta"
          help="Informe quanto da receita do ano anterior se repete com clientes atuais e os parâmetros comerciais (ticket, conversão e leads/mês hoje) para calcular quantos leads novos a meta exige."
          onAskAi={onAskAi}
        >
          <div className="grid grid-cols-2 gap-3">
            <NumberField label={`% receita ${plan.base_year} que se repete`} suffix="%" value={form.repeat_base_pct} onChange={(v) => update('repeat_base_pct', v)} />
            <NumberField label="Ticket da venda nova" prefix="R$" value={form.new_sale_ticket} onChange={(v) => update('new_sale_ticket', v)} />
            <NumberField label="Conversão lead → venda" suffix="%" value={form.lead_conversion_pct} onChange={(v) => update('lead_conversion_pct', v)} />
            <NumberField label="Leads por mês hoje" value={form.current_leads_month} onChange={(v) => update('current_leads_month', v)} />
          </div>
        </SectionBox>

        <SectionBox
          step="QUADRO 2"
          title="Equipe, Entrega e Agenda do Dono"
          help="Dimensiona se a equipe comercial e operacional atual entrega a meta (descontando reajuste de preço) e checa se o dono vira gargalo no mês de pico."
          onAskAi={onAskAi}
        >
          <div className="grid grid-cols-4 gap-2">
            <NumberField label="Comercial" value={form.team_commercial} onChange={(v) => update('team_commercial', v)} />
            <NumberField label="Operação" value={form.team_operations} onChange={(v) => update('team_operations', v)} />
            <NumberField label="Admin" value={form.team_admin} onChange={(v) => update('team_admin', v)} />
            <NumberField label="Liderança" value={form.team_leadership} onChange={(v) => update('team_leadership', v)} />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <NumberField label="Closers" value={form.closers_count} onChange={(v) => update('closers_count', v)} />
            <NumberField label="Vendas/vendedor/mês" value={form.sales_per_closer_month} onChange={(v) => update('sales_per_closer_month', v)} />
            <div>
              <FieldLabel label="Folga operação" />
              <select className="maxx-input" value={form.ops_slack_pct ?? 10} onChange={(e) => update('ops_slack_pct', Number(e.target.value))}>
                <option value={0}>0% · no limite</option>
                <option value={10}>10%</option>
                <option value={20}>20%</option>
                <option value={30}>30% ou mais</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2.5 items-end">
            <NumberField label="Horas dono/mês hoje" suffix="h" value={form.owner_hours_now} onChange={(v) => update('owner_hours_now', v)} />
            <NumberField label={`Limite dono ${plan.plan_year}`} suffix="h" value={form.owner_hours_limit} onChange={(v) => update('owner_hours_limit', v)} />
            <div className="p-2.5 rounded-lg bg-[#111111] border border-[#333333] text-xs">
              <span className="text-[#808080] block">Pico estimado</span>
              <strong className="text-[#F37021] text-sm">{calc.owner_hours_peak} h/mês</strong>
            </div>
          </div>
        </SectionBox>
      </div>

      {/* Funil por Canal */}
      {calc.channel_funnel.length > 0 && (
        <div className="maxx-card overflow-x-auto">
          <h3 className="text-xs font-bold uppercase text-[#F37021] mb-3">Funil Reverso por Canal (do Diagnóstico)</h3>
          <table className="w-full text-xs text-left">
            <thead className="text-[#808080] border-b border-[#333333]">
              <tr>
                <th className="py-2">Canal</th>
                <th className="py-2 text-right">Receita Nova</th>
                <th className="py-2 text-right">Vendas/Ano</th>
                <th className="py-2 text-right">Leads/Mês</th>
                <th className="py-2 text-right">Vs Hoje</th>
                <th className="py-2 text-right">Mídia/Mês</th>
              </tr>
            </thead>
            <tbody>
              {calc.channel_funnel.map((c: any) => (
                <tr key={c.channel} className="border-b border-[#333333]/50">
                  <td className="py-2 font-semibold text-white">{c.channel}</td>
                  <td className="py-2 text-right">{fmtBRL(c.new_revenue)}</td>
                  <td className="py-2 text-right">{c.sales_year}</td>
                  <td className="py-2 text-right">{c.leads_month}</td>
                  <td className="py-2 text-right text-[#F37021] font-semibold">{c.vs_now}×</td>
                  <td className="py-2 text-right">{fmtBRL(c.media_month)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tabela Mês a Mês */}
      <div className="maxx-card overflow-x-auto">
        <h3 className="text-xs font-bold uppercase text-[#F37021] mb-3">Capacidade Comercial e de Entrega Mês a Mês</h3>
        <table className="w-full text-xs text-right">
          <thead className="text-[#808080] border-b border-[#333333]">
            <tr>
              <th className="py-2 text-left">Indicador</th>
              {calc.monthly.map((m: any) => <th key={m.month} className="py-2 px-1.5">{m.month_name}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#333333]/50">
            <tr><td className="py-2 text-left text-white font-medium">Vendas novas</td>{calc.monthly.map((m: any) => <td key={m.month} className="px-1.5">{m.new_sales}</td>)}</tr>
            <tr><td className="py-2 text-left text-[#808080]">Capacidade comercial</td>{calc.monthly.map((m: any) => <td key={m.month} className="px-1.5">{m.commercial_capacity}</td>)}</tr>
            <tr><td className="py-2 text-left text-white font-medium">Leads necessários</td>{calc.monthly.map((m: any) => <td key={m.month} className="px-1.5">{m.leads}</td>)}</tr>
            <tr><td className="py-2 text-left text-white font-medium">Receita a entregar (R$ mil base)</td>{calc.monthly.map((m: any) => <td key={m.month} className="px-1.5 text-[#F37021] font-semibold">{m.revenue_to_deliver_k}</td>)}</tr>
            <tr><td className="py-2 text-left text-[#808080]">Capacidade de entrega (R$ mil)</td>{calc.monthly.map((m: any) => <td key={m.month} className="px-1.5">{m.delivery_capacity_k}</td>)}</tr>
            <tr><td className="py-2 text-left text-[#808080]">Pessoas na operação</td>{calc.monthly.map((m: any) => <td key={m.month} className="px-1.5">{m.ops_people}</td>)}</tr>
          </tbody>
        </table>
      </div>

      <StageFooter
        deliverable="Veredito da meta + contratações necessárias"
        feeds="Sugestão de time e folha no Orçamento (Etapa 07)"
        onComplete={() => onSave(form, true)}
        saving={saving}
        completed={plan.completed_stages.includes(5)}
      />
    </div>
  )
}

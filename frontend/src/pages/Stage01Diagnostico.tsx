import React, { useState, useEffect } from 'react'
import { Check } from 'lucide-react'
import type { PlanResponse } from '../types/plan'
import { FieldLabel, NumberField, StageHeader, StageFooter, SectionBox } from '../components/ui/FormControls'
import { fmtBRL, fmtPct, fmtNum } from '../utils/format'

const LENS_CONFIG = [
  {
    key: 'cliente_produto',
    title: 'CLIENTE E PRODUTO',
    questions: [
      'O que o cliente compra e o que de fato recebe?',
      'Por que ele renova (ou volta a comprar) e por que sai?',
      'A sua oferta leva o cliente ao próximo nível?',
    ],
  },
  {
    key: 'financeiro',
    title: 'FINANCEIRO',
    questions: [
      'A operação gera caixa ou depende de venda nova para pagar as contas?',
      'Quais custos sustentam receita e quais são só estrutura?',
      'Os dados são confiáveis para decidir?',
    ],
  },
  {
    key: 'comercial',
    title: 'COMERCIAL',
    questions: [
      'Quais canais trazem cliente e a que custo?',
      'O posicionamento atrai o cliente certo?',
      'Quanto da venda depende de uma pessoa ou de um evento?',
    ],
  },
  {
    key: 'operacao_pessoas',
    title: 'OPERAÇÃO E PESSOAS',
    questions: [
      'A entrega aguenta 30% a mais de venda sem o dono entrar?',
      'Os processos que mais pesam estão escritos e alguém mede o resultado?',
      'Quanto da operação depende de uma ou duas pessoas-chave?',
      'Quanto custa o erro: retrabalho, devolução, garantia, cliente perdido?',
    ],
  },
]

const LEVER_SIDE_EFFECTS: Record<string, string> = {
  ticket: 'Conversão cai pela elasticidade e impostos/comissões sobem junto com o preço. O custo por unidade não muda.',
  conversao: 'Mais vendas no ano sem custo extra de mídia. Confira se o time comercial e entrega dão conta.',
  frequencia: 'Mesmos clientes comprando mais vezes. Exige pós-venda, CS e relacionamento ativo.',
  leads: 'Mais volume no topo do funil, já descontando o custo adicional por lead (mídia/prospecção).',
  custo_variavel: 'Ganho direto na margem de contribuição sem exigir mais vendas. Exige renegociação ou eficiência.',
  despesas_fixas: 'Alívio imediato no EBITDA e no ponto de equilíbrio, sem afetar volume comercial.',
  churn: 'Menos clientes saindo preserva receita recorrente e margem acumulada ao longo do ano.',
}

export function Stage01Diagnostico({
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
  const [form, setForm] = useState<any>(plan.stage_data.stage_01 || {})
  const calc = plan.computed.stage_01

  useEffect(() => {
    setForm(plan.stage_data.stage_01 || {})
  }, [plan.id])

  function commit(next: any) {
    setForm(next)
    onSave(next, false)
  }

  function updateLens(key: string, field: string, value: string) {
    commit({
      ...form,
      lenses: {
        ...form.lenses,
        [key]: { ...(form.lenses?.[key] || {}), [field]: value },
      },
    })
  }

  function updateChannel(idx: number, field: string, value: any) {
    const channels = [...(form.channels || [])]
    channels[idx] = { ...channels[idx], [field]: value }
    commit({ ...form, channels })
  }

  function updateLeverInput(field: string, value: number) {
    commit({
      ...form,
      levers_inputs: { ...(form.levers_inputs || {}), [field]: value },
    })
  }

  function toggleLever(code: string) {
    const current: string[] = form.selected_levers || []
    let nextSel: string[]
    if (current.includes(code)) {
      nextSel = current.filter((c) => c !== code)
    } else {
      if (current.length >= 3) return
      nextSel = [...current, code]
    }
    commit({ ...form, selected_levers: nextSel })
  }

  function updateLeverCard(code: string, field: string, value: string) {
    commit({
      ...form,
      lever_cards: {
        ...(form.lever_cards || {}),
        [code]: { ...(form.lever_cards?.[code] || {}), [field]: value },
      },
    })
  }

  const maxDelta = Math.max(1, ...calc.levers.map((l: any) => Math.max(0, l.profit_delta || 0)))
  const pmr = form.cycle?.pmr_days ?? 30
  const pme = form.cycle?.pme_days ?? 0
  const pmp = form.cycle?.pmp_days ?? 15

  return (
    <div className="space-y-6">
      <StageHeader
        code="01"
        tier="ESTRATÉGICO"
        title="Diagnóstico 360°"
        question="Onde estamos?"
        subtitle="Quatro lentes, funil por canal, simulação de alavancas de lucro com efeitos colaterais e ciclo financeiro."
        stageHelp="Aqui você encontra onde a empresa realmente trava antes de definir metas. Preencha as 4 lentes (o que funciona e o que trava vai direto para a SWOT), cadastre seus canais comerciais, simule as 7 alavancas de lucro para escolher as 3 mais fortes e informe os prazos do ciclo financeiro (que entram automaticamente no Fluxo de Caixa)."
        onAskAi={onAskAi}
      />

      {/* A · QUATRO LENTES (4 colunas lado a lado com perguntas-guia e textareas com scroll/resize) */}
      <SectionBox
        step="A · QUATRO LENTES"
        title="Funciona → Trava → Causa-raiz → Implicação"
        subtitle="Olhe a empresa por 4 perspectivas para separar sintoma de causa-raiz. Arraste o canto inferior direito dos campos para ampliar."
        help="O que você escrever em 'Funciona' e 'Trava' pode ser importado com 1 clique para Forças e Fraquezas na Etapa 02 (SWOT)."
        onAskAi={onAskAi}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {LENS_CONFIG.map((lens) => {
            const l = form.lenses?.[lens.key] || {}
            return (
              <div
                key={lens.key}
                className="rounded-2xl bg-[#121212] border border-[#2E2E2E] p-4 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#F37021]">
                    {lens.title}
                  </h3>
                  <ul className="space-y-1.5 text-[11px] text-[#B8B8B8] leading-snug min-h-[118px]">
                    {lens.questions.map((q) => (
                      <li key={q} className="flex gap-1.5">
                        <span className="text-[#F37021] shrink-0">•</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Funciona</label>
                    <textarea
                      rows={3}
                      className="maxx-textarea min-h-[76px]"
                      placeholder="O que está rodando bem?"
                      value={l.works || ''}
                      onChange={(e) => updateLens(lens.key, 'works', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Trava</label>
                    <textarea
                      rows={3}
                      className="maxx-textarea min-h-[76px]"
                      placeholder="Onde está o gargalo real?"
                      value={l.blocks || ''}
                      onChange={(e) => updateLens(lens.key, 'blocks', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Causa-raiz</label>
                    <textarea
                      rows={3}
                      className="maxx-textarea min-h-[76px]"
                      placeholder="Por que isso acontece?"
                      value={l.root_cause || ''}
                      onChange={(e) => updateLens(lens.key, 'root_cause', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">
                      Implicação para {plan.plan_year}
                    </label>
                    <textarea
                      rows={3}
                      className="maxx-textarea min-h-[76px]"
                      placeholder={`O que muda no plano de ${plan.plan_year}?`}
                      value={l.implication || ''}
                      onChange={(e) => updateLens(lens.key, 'implication', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-[#2A2A2A]">
          <div>
            <FieldLabel
              label="Olhando as quatro lentes: em que nível a empresa trava hoje?"
              help="Classifica se o gargalo principal está na direção (Estratégico), no plano/recursos (Tático) ou na rotina diária (Operacional)."
              onAskAi={onAskAi}
            />
            <select
              className="maxx-input"
              value={form.bottleneck_level || 'Tático'}
              onChange={(e) => commit({ ...form, bottleneck_level: e.target.value })}
            >
              <option value="Estratégico">Estratégico: falta direção (para onde ir e o que não fazer)</option>
              <option value="Tático">Tático: falta plano e alocação de recursos</option>
              <option value="Operacional">Operacional: falta rotina e execução</option>
            </select>
          </div>
          <div>
            <FieldLabel label="Qual o sinal disso no dia a dia?" />
            <textarea
              rows={3}
              className="maxx-textarea min-h-[80px]"
              placeholder="Ex.: o plano do ano não sai da gaveta e todo mês apagamos incêndio"
              value={form.daily_signal || ''}
              onChange={(e) => commit({ ...form, daily_signal: e.target.value })}
            />
          </div>
        </div>
      </SectionBox>

      {/* B · FUNIL POR CANAL (3 cards lado a lado igual ao print) */}
      <SectionBox
        step="B · FUNIL POR CANAL (ATÉ 3)"
        title="Desempenho Comercial por Canal"
        subtitle="Por mês. A média de todos os canais esconde o canal que dá prejuízo."
        help="Estes canais seguem automaticamente para o Motor de Receita (Etapa 05), que calcula quantos leads e quanta mídia cada canal precisa para bater a meta."
        onAskAi={onAskAi}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {(form.channels || []).map((ch: any, idx: number) => {
            const c = calc.channels[idx] || {}
            return (
              <div key={idx} className="rounded-2xl bg-[#121212] border border-[#2E2E2E] p-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#F37021] mb-1.5">Canal {idx + 1}</label>
                  <input
                    className="maxx-input text-xs"
                    placeholder="Ex.: Inbound, Outbound, Indicação..."
                    value={ch.name || ''}
                    onChange={(e) => updateChannel(idx, 'name', e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <NumberField label="% da receita" suffix="%" value={ch.revenue_pct} onChange={(v) => updateChannel(idx, 'revenue_pct', v)} />
                  <NumberField label="Leads por mês" value={ch.leads_month} onChange={(v) => updateChannel(idx, 'leads_month', v)} />
                  <NumberField label="Conversão" suffix="%" value={ch.conversion_pct} onChange={(v) => updateChannel(idx, 'conversion_pct', v)} />
                  <NumberField label="Ticket" prefix="R$" value={ch.ticket} onChange={(v) => updateChannel(idx, 'ticket', v)} />
                </div>
                <NumberField label="Mídia por mês" prefix="R$" value={ch.media_month} onChange={(v) => updateChannel(idx, 'media_month', v)} />

                <div className="pt-3 border-t border-[#2A2A2A] grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="text-[#808080] block">Vendas/mês</span>
                    <strong className="text-white text-xs">{fmtNum(c.sales_month, 1)}</strong>
                  </div>
                  <div>
                    <span className="text-[#808080] block">Custo/venda</span>
                    <strong className="text-white text-xs">{fmtBRL(c.cost_per_sale)}</strong>
                  </div>
                  <div>
                    <span className="text-[#808080] block">Receita p/ R$ 1</span>
                    <strong className="text-[#F37021] text-xs">{fmtBRL(c.roas, 2)}</strong>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </SectionBox>

      {/* C · ALAVANCAS DE LUCRO (2 quadros FUNIL E PREÇO + CUSTOS + Barras Horizontais) */}
      <SectionBox
        step="C · ALAVANCAS DE LUCRO"
        title="Simulador de Lucro Operacional (+10% com efeitos colaterais)"
        subtitle="Compare o ganho real de cada alavanca já descontando elasticidade e custos variáveis."
        help="O simulador testa +10% em cada alavanca de receita e -10% em cada alavanca de custo/churn, mostrando em barras horizontais onde está o maior ganho real de lucro operacional."
        onAskAi={onAskAi}
        action={
          <span className="maxx-badge-orange">
            Escolha as 3 prioritárias · {(form.selected_levers || []).length} de 3
          </span>
        }
      >
        {/* 2 quadros de entrada: FUNIL E PREÇO | CUSTOS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#121212] border border-[#2E2E2E] p-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#F37021]">FUNIL E PREÇO</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumberField label="Leads por ano" value={form.levers_inputs?.leads_year} onChange={(v) => updateLeverInput('leads_year', v)} help="Total de oportunidades/leads gerados ao longo de 12 meses." onAskAi={onAskAi} />
              <NumberField label="Conversão" suffix="%" value={form.levers_inputs?.conversion_pct} onChange={(v) => updateLeverInput('conversion_pct', v)} help="% de leads que viram venda fechada." onAskAi={onAskAi} />
              <NumberField label="Ticket médio" prefix="R$" value={form.levers_inputs?.avg_ticket} onChange={(v) => updateLeverInput('avg_ticket', v)} help="Valor médio de cada venda ou contrato anual." onAskAi={onAskAi} />
              <NumberField label="Compras por cliente ao ano" value={form.levers_inputs?.purchases_per_year} onChange={(v) => updateLeverInput('purchases_per_year', v)} help="Frequência média de recompra anual por cliente." onAskAi={onAskAi} />
              <NumberField label="Clientes perdidos no ano (churn)" suffix="%" value={form.levers_inputs?.churn_pct} onChange={(v) => updateLeverInput('churn_pct', v)} />
              <NumberField label="Queda de conversão a cada +10% de preço" suffix="%" value={form.levers_inputs?.price_elasticity_drop_pct} onChange={(v) => updateLeverInput('price_elasticity_drop_pct', v)} help="Elasticidade de preço: quanto a taxa de fechamento cai ao subir preço em 10% (padrão 5%)." onAskAi={onAskAi} />
            </div>
          </div>

          <div className="rounded-2xl bg-[#121212] border border-[#2E2E2E] p-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#F37021]">CUSTOS</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumberField label="Impostos e comissões (% do preço)" suffix="%" value={form.levers_inputs?.taxes_commissions_pct} onChange={(v) => updateLeverInput('taxes_commissions_pct', v)} help="Percentual sobre a venda que cresce proporcionalmente ao preço." onAskAi={onAskAi} />
              <NumberField label="Custo variável por venda" prefix="R$" value={form.levers_inputs?.variable_cost_unit} onChange={(v) => updateLeverInput('variable_cost_unit', v)} help="Custo direto de entrega, insumo ou mercadoria por venda." onAskAi={onAskAi} />
              <NumberField label="Custo por lead" prefix="R$" value={form.levers_inputs?.cost_per_lead} onChange={(v) => updateLeverInput('cost_per_lead', v)} help="Investimento médio de mídia/prospecção dividido pelos leads gerados." onAskAi={onAskAi} />
              <NumberField label="Despesas fixas no ano (com folha)" prefix="R$" value={form.levers_inputs?.fixed_expenses_year} onChange={(v) => updateLeverInput('fixed_expenses_year', v)} help="Estrutura fixa anual completa (folha, pró-labore, aluguel, software, administrativo)." onAskAi={onAskAi} />
            </div>
          </div>
        </div>

        {/* 3 cards de baseline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#121212] border border-[#2E2E2E] p-4">
            <div className="text-xs text-[#808080]">Receita</div>
            <div className="text-xl font-extrabold text-white mt-1">{fmtBRL(calc.baseline.revenue, 2)}</div>
          </div>
          <div className="rounded-xl bg-[#121212] border border-[#2E2E2E] p-4">
            <FieldLabel label="Margem de contribuição" help="(Ticket − impostos/comissões − custo variável unitário) ÷ Ticket." onAskAi={onAskAi} />
            <div className="text-xl font-extrabold text-white">{fmtPct(calc.baseline.contribution_margin_pct)}</div>
          </div>
          <div className="rounded-xl bg-[#121212] border border-[#2E2E2E] p-4">
            <FieldLabel label="Lucro operacional" help="Margem de contribuição total − investimento em leads − despesas fixas no ano." onAskAi={onAskAi} />
            <div className="text-xl font-extrabold text-[#F37021]">{fmtBRL(calc.baseline.operating_profit, 2)}</div>
          </div>
        </div>

        {/* Lista horizontal de barras (igual ao print 3) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs pt-1">
            <span className="font-extrabold uppercase tracking-wider text-[#F3F3F3]">
              ALAVANCAS +10% · JÁ COM OS EFEITOS COLATERAIS
            </span>
            <span className="text-[#808080]">
              Escolha as 3 prioritárias · <strong className="text-white">{(form.selected_levers || []).length} de 3</strong>
            </span>
          </div>

          {calc.levers.map((lv: any) => {
            const active = (form.selected_levers || []).includes(lv.code)
            const barWidth = Math.max(4, Math.min(100, Math.round((Math.max(0, lv.profit_delta) / maxDelta) * 100)))
            return (
              <button
                key={lv.code}
                type="button"
                onClick={() => toggleLever(lv.code)}
                className={`w-full text-left p-4 rounded-xl border transition grid grid-cols-1 lg:grid-cols-12 gap-3 items-center ${
                  active
                    ? 'bg-[#F37021]/10 border-[#F37021]'
                    : 'bg-[#121212] border-[#2E2E2E] hover:border-[#808080]'
                }`}
              >
                {/* Checkbox + Título + Descrição */}
                <div className="lg:col-span-5 flex items-start gap-3">
                  <div
                    className={`w-5 h-5 rounded-full mt-0.5 flex items-center justify-center shrink-0 border ${
                      active ? 'bg-[#F37021] border-[#F37021] text-[#111111]' : 'border-[#666666] bg-transparent'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{lv.label}</span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#262626] text-[#B8B8B8]">
                        {lv.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#808080] leading-snug">
                      {LEVER_SIDE_EFFECTS[lv.code] || ''}
                    </p>
                  </div>
                </div>

                {/* Barra horizontal proporcional */}
                <div className="lg:col-span-5">
                  <div className="w-full h-3 rounded-full bg-[#242424] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        active ? 'bg-[#F37021]' : 'bg-[#F37021]/60'
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>

                {/* Valor + % */}
                <div className="lg:col-span-2 text-right">
                  <span className="text-sm font-extrabold text-white">
                    +{fmtBRL(lv.profit_delta)} · <span className="text-[#F37021]">+{fmtPct(lv.profit_delta_pct)}</span>
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Efeito composto + Volume tolerável */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 rounded-xl bg-[#F37021]/10 border border-[#F37021]/45">
          <div>
            <div className="text-[11px] font-bold uppercase text-[#F37021]">As Escolhidas Juntas (Efeito Composto)</div>
            <div className="text-xl font-extrabold text-white mt-0.5">
              +{fmtBRL(calc.combined.profit_delta)} · +{fmtPct(calc.combined.profit_delta_pct)}
            </div>
            <p className="text-[11px] text-[#B8B8B8] mt-0.5">Vão como premissas de melhoria para o orçamento.</p>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-[#F37021]">Quanto Volume Posso Perder?</div>
            <div className="text-xl font-extrabold text-white mt-0.5">até {fmtPct(calc.combined.max_volume_loss_pct)}</div>
            <p className="text-[11px] text-[#B8B8B8] mt-0.5">
              Com +10% de preço, você pode vender até {fmtPct(calc.combined.max_volume_loss_pct)} menos e manter o mesmo lucro.
            </p>
          </div>
        </div>
      </SectionBox>

      {/* D · FICHA DE CADA ALAVANCA ESCOLHIDA (3 cards lado a lado igual ao print 4) */}
      {(form.selected_levers || []).length > 0 && (
        <SectionBox
          step="D · FICHA DE CADA ALAVANCA ESCOLHIDA"
          title="Responsabilidade, Premissa e Risco"
          subtitle="Transforme cada alavanca em compromisso real com dono (não o sócio) e risco mapeado."
          help="Os riscos preenchidos aqui aparecem automaticamente como sugestões de 'Premissas que derrubam a meta' na Etapa 04."
          onAskAi={onAskAi}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(form.selected_levers || []).map((code: string) => {
              const meta = calc.levers.find((l: any) => l.code === code)
              const card = form.lever_cards?.[code] || {}
              const complete = Boolean(card.premise?.trim() && card.origin?.trim() && card.owner?.trim() && card.risk?.trim())
              return (
                <div key={code} className="rounded-2xl bg-[#121212] border border-[#2E2E2E] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-1">
                    <h3 className="text-sm font-extrabold text-[#F37021]">{meta?.label || code}</h3>
                    <span
                      className={`text-[11px] font-bold ${
                        complete ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {complete ? 'Ficha completa' : 'Falta preencher'}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">
                      Premissa: o que precisa acontecer
                    </label>
                    <textarea
                      rows={3}
                      className="maxx-textarea min-h-[76px]"
                      placeholder="Descreva o que precisa ser verdade para capturar esse ganho..."
                      value={card.premise || ''}
                      onChange={(e) => updateLeverCard(code, 'premise', e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Origem</label>
                      <select
                        className="maxx-input text-xs py-2"
                        value={card.origin || ''}
                        onChange={(e) => updateLeverCard(code, 'origin', e.target.value)}
                      >
                        <option value="">Escolha…</option>
                        <option value="Histórico">Histórico</option>
                        <option value="Decisão">Decisão</option>
                        <option value="Aposta">Aposta</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Dono (não é o sócio)</label>
                      <input
                        className="maxx-input text-xs py-2"
                        placeholder="Ex.: Diretor Comercial"
                        value={card.owner || ''}
                        onChange={(e) => updateLeverCard(code, 'owner', e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Risco</label>
                    <textarea
                      rows={2}
                      className="maxx-textarea min-h-[56px]"
                      placeholder="O que pode dar errado? (segue para Metas)"
                      value={card.risk || ''}
                      onChange={(e) => updateLeverCard(code, 'risk', e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Depende de</label>
                    <textarea
                      rows={2}
                      className="maxx-textarea min-h-[56px]"
                      placeholder="Qual condição ou recurso precisa existir antes?"
                      value={card.depends_on || ''}
                      onChange={(e) => updateLeverCard(code, 'depends_on', e.target.value)}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </SectionBox>
      )}

      {/* E · CICLO FINANCEIRO E CAIXA (com pílulas visuais da fórmula igual ao print 4) */}
      <SectionBox
        step="E · CICLO FINANCEIRO E CAIXA"
        title="Capital de Giro e Geração Real de Caixa"
        subtitle="Prazos médios que determinam quanto dinheiro fica preso financiando a operação."
        help="Ciclo Financeiro = PMR + PME − PMP. O sistema aplica exatamente esses prazos na defasagem mensal de recebimentos e pagamentos do Fluxo de Caixa (Etapa 07)."
        onAskAi={onAskAi}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <NumberField
            label="Prazo médio de recebimento"
            suffix="dias"
            value={pmr}
            onChange={(v) => commit({ ...form, cycle: { ...form.cycle, pmr_days: v } })}
            help="Dias médios entre vender/faturar e o dinheiro cair na conta."
            onAskAi={onAskAi}
          />
          <NumberField
            label="Prazo médio de estoque"
            suffix="dias"
            value={pme}
            onChange={(v) => commit({ ...form, cycle: { ...form.cycle, pme_days: v } })}
            help="Dias médios que mercadorias ou insumos ficam parados em estoque (0 para serviços puros)."
            onAskAi={onAskAi}
          />
          <NumberField
            label="Prazo médio de pagamento"
            suffix="dias"
            value={pmp}
            onChange={(v) => commit({ ...form, cycle: { ...form.cycle, pmp_days: v } })}
            help="Dias médios que você leva para pagar fornecedores e custos variáveis."
            onAskAi={onAskAi}
          />
        </div>

        {/* Pílulas visuais da fórmula */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold">
          <span className="px-3 py-1.5 rounded-lg bg-[#121212] border border-[#333333] text-white">
            Recebe em {fmtNum(pmr, 0)} dias
          </span>
          <span className="text-[#808080]">+</span>
          <span className="px-3 py-1.5 rounded-lg bg-[#121212] border border-[#333333] text-white">
            Estoque {fmtNum(pme, 0)} dias
          </span>
          <span className="text-[#808080]">−</span>
          <span className="px-3 py-1.5 rounded-lg bg-[#121212] border border-[#333333] text-white">
            Paga em {fmtNum(pmp, 0)} dias
          </span>
          <span className="text-[#808080]">=</span>
          <span className="px-3.5 py-1.5 rounded-lg bg-[#F37021] text-[#111111] font-extrabold">
            {fmtNum(calc.cycle.cycle_days, 0)} dias
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-xl bg-[#121212] border border-[#333333] p-4">
            <FieldLabel
              label="Capital de giro preso no ciclo"
              help="Faturamento base ÷ 360 × dias do ciclo financeiro. Esse efeito já entra automaticamente no fluxo de caixa do orçamento."
              onAskAi={onAskAi}
            />
            <div className="text-2xl font-extrabold text-[#F37021] mt-1">
              {fmtBRL(calc.cycle.working_capital_locked)}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/35 p-4">
            <FieldLabel
              label={`Caixa de ${plan.base_year} depois de sócios e dívida`}
              help="EBITDA do ano base − retiradas dos sócios − parcelas de dívida pagas (da Etapa 00)."
              onAskAi={onAskAi}
            />
            <div className="text-2xl font-extrabold text-emerald-400 mt-1">
              {fmtBRL(calc.cycle.cash_after_partners_debt)}
            </div>
          </div>
        </div>
      </SectionBox>

      <StageFooter
        deliverable="Onde trava + 3 alavancas com dono + ciclo e caixa"
        feeds="SWOT (Etapa 02), Metas (04), Motor (05) e Fluxo de Caixa (07)"
        onComplete={() => onSave(form, true)}
        saving={saving}
        completed={plan.completed_stages.includes(1)}
      />
    </div>
  )
}

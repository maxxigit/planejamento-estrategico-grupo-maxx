import React, { useState, useEffect } from 'react'
import { Building2, Plus, CheckCircle2 } from 'lucide-react'
import type { CompanySummary, PlanResponse } from '../types/plan'
import { FieldLabel, NumberField, StageHeader, StageFooter, SectionBox } from '../components/ui/FormControls'
import { api } from '../services/api'

export function Stage00Ficha({
  plan,
  companies,
  onSwitchCompanyPlan,
  onRefreshCompanies,
  onSave,
  saving,
  onAskAi,
}: {
  plan: PlanResponse
  companies: CompanySummary[]
  onSwitchCompanyPlan: (planId: number) => void
  onRefreshCompanies: () => Promise<void>
  onSave: (data: any, markCompleted?: boolean) => void
  saving: boolean
  onAskAi: (prompt: string) => void
}) {
  const [form, setForm] = useState<any>(plan.stage_data.stage_00 || {})
  const [secondName, setSecondName] = useState('')
  const [creatingSecond, setCreatingSecond] = useState(false)

  useEffect(() => {
    setForm(plan.stage_data.stage_00 || {})
  }, [plan.id])

  function update(field: string, value: any) {
    const next = { ...form, [field]: value }
    setForm(next)
    onSave(next, false)
  }

  async function handleAddSecondCompany() {
    const clean = secondName.trim()
    if (!clean) return
    setCreatingSecond(true)
    try {
      const res = await api.createCompany({
        name: clean,
        cnpj: '',
        business_model: form.business_model || 'Serviços B2B',
        is_group_member: true,
        plan_year: plan.plan_year,
      })
      setSecondName('')
      await onRefreshCompanies()
      onSwitchCompanyPlan(res.plan_id)
    } finally {
      setCreatingSecond(false)
    }
  }

  return (
    <div className="space-y-5">
      <StageHeader
        code="00"
        tier="ESTRATÉGICO"
        title="Ficha da Empresa"
        question="De onde partimos?"
        subtitle={`Os números que mostram a foto real de ${plan.base_year}: a linha de base matemática de todo o plano ${plan.plan_year}.`}
        stageHelp={`Esta é a linha de base de todo o planejamento. Os números de ${plan.base_year} informados aqui alimentam automaticamente o Diagnóstico 360°, as Metas em Cenários, o cálculo de Impostos e a DRE/Fluxo de Caixa. Se não tiver um dado exato agora, pode usar uma estimativa gerencial e atualizar depois.`}
        onAskAi={onAskAi}
      />

      {/* Bloco das 2 Empresas do Grupo no mesmo ambiente com filtro */}
      <div className="maxx-card border-[#F37021]/40 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#F37021]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Empresas do Grupo Maxx (Preenchimento independente pelo filtro)
            </h2>
          </div>
          <span className="text-[11px] text-[#808080]">
            Cada empresa salva seus próprios números e consolida automaticamente no Power BI
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {companies.map((c, idx) => {
            const targetPlan = c.plans.find((p) => p.plan_year === plan.plan_year) || c.plans[0]
            if (!targetPlan) return null
            const active = c.id === plan.company_id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => !active && onSwitchCompanyPlan(targetPlan.id)}
                className={`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
                  active
                    ? 'bg-[#F37021]/15 border-[#F37021]'
                    : 'bg-[#111111] border-[#333333] hover:border-[#F37021]'
                }`}
              >
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#F37021]">Empresa {idx + 1} do Grupo</div>
                  <div className="text-sm font-bold text-white">{c.name}</div>
                  <div className="text-[11px] text-[#808080]">
                    Ciclo {targetPlan.plan_year} · {targetPlan.completed_count}/11 etapas concluídas
                  </div>
                </div>
                {active ? (
                  <span className="maxx-badge-orange">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Ativa no filtro
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-[#F37021]">Selecionar →</span>
                )}
              </button>
            )
          })}

          {companies.length < 2 && (
            <div className="p-3.5 rounded-xl bg-[#111111] border border-dashed border-[#F37021]/50 space-y-2">
              <div className="text-[10px] font-bold uppercase text-[#F37021]">Adicionar 2ª Empresa do Grupo</div>
              <div className="flex gap-2">
                <input
                  className="maxx-input text-xs py-2"
                  placeholder="Nome da 2ª empresa do Grupo Maxx"
                  value={secondName}
                  onChange={(e) => setSecondName(e.target.value)}
                />
                <button
                  type="button"
                  disabled={creatingSecond || !secondName.trim()}
                  onClick={handleAddSecondCompany}
                  className="maxx-btn-primary text-xs py-2 px-3 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" /> {creatingSecond ? 'Criando...' : 'Adicionar'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <SectionBox
        step="QUADRO 1"
        title="Identificação e Modelo de Negócio"
        subtitle="Dados estruturais da unidade selecionada no filtro do Grupo Maxx."
        help="O modelo de negócio e o regime tributário ajustam automaticamente as regras da Reforma Tributária (Etapa 06) e a projeção de receita na Etapa 07."
        onAskAi={onAskAi}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <FieldLabel label="Nome da empresa" help="Nome da empresa como você quer ver no topo do planejamento, no PDF e no Power BI." onAskAi={onAskAi} />
            <input
              className="maxx-input"
              value={form.company_name || ''}
              onChange={(e) => update('company_name', e.target.value)}
              placeholder="Ex.: Grupo Maxx Operações Ltda."
            />
          </div>
          <div>
            <FieldLabel label="Modelo de negócio" help="Define referências setoriais de crédito tributário e estrutura operacional." onAskAi={onAskAi} />
            <select
              className="maxx-input"
              value={form.business_model || 'Serviços B2B'}
              onChange={(e) => update('business_model', e.target.value)}
            >
              {plan.business_models.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel label="Faz parte de um grupo?" help="Indica se a unidade pertence ao consolidado do Grupo Maxx." onAskAi={onAskAi} />
            <select
              className="maxx-input"
              value={form.is_group_member || 'Sim'}
              onChange={(e) => update('is_group_member', e.target.value)}
            >
              <option value="Sim">Sim</option>
              <option value="Não">Não</option>
            </select>
          </div>
        </div>
      </SectionBox>

      <SectionBox
        step="QUADRO 2"
        title={`Números Financeiros Base (${plan.base_year})`}
        subtitle="Fotografia financeira anual que ancora cenários, margem, caixa e endividamento."
        help="Use os valores acumulados do ano anterior (ou projeção fechada até dezembro). A diferença entre EBITDA, retiradas e dívidas revela quanto realmente sobrou no caixa."
        onAskAi={onAskAi}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <NumberField
            label={`Faturamento ${plan.base_year}`}
            prefix="R$"
            value={form.revenue_base}
            onChange={(v) => update('revenue_base', v)}
            help="Receita bruta anual antes de impostos e custos (ou projeção até dezembro)."
            onAskAi={onAskAi}
          />
          <NumberField
            label="Margem de contribuição"
            suffix="%"
            value={form.contribution_margin_pct}
            onChange={(v) => update('contribution_margin_pct', v)}
            help="% que sobra após impostos sobre venda e custos variáveis (mercadoria, comissão, frete, cartão)."
            onAskAi={onAskAi}
          />
          <NumberField
            label={`EBITDA ${plan.base_year}`}
            prefix="R$"
            value={form.ebitda_base}
            onChange={(v) => update('ebitda_base', v)}
            help="Lucro operacional antes de juros, IR/CSLL, depreciação e amortização. Atenção: EBITDA não é caixa livre."
            onAskAi={onAskAi}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <NumberField
            label="Caixa atual"
            prefix="R$"
            value={form.current_cash}
            onChange={(v) => update('current_cash', v)}
            help="Dinheiro em conta + aplicações com liquidez imediata hoje."
            onAskAi={onAskAi}
          />
          <NumberField
            label="Dívida total"
            prefix="R$"
            value={form.total_debt}
            onChange={(v) => update('total_debt', v)}
            help="Saldo devedor de empréstimos e financiamentos (exclui contas a pagar rotineiras de fornecedores)."
            onAskAi={onAskAi}
          />
          <NumberField
            label={`Retiradas dos sócios em ${plan.base_year}`}
            prefix="R$"
            value={form.partner_withdrawals}
            onChange={(v) => update('partner_withdrawals', v)}
            help="Soma de pró-labore + distribuição de lucros no ano."
            onAskAi={onAskAi}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <NumberField
            label={`Parcelas de dívida pagas em ${plan.base_year}`}
            prefix="R$"
            value={form.debt_payments_base}
            onChange={(v) => update('debt_payments_base', v)}
            help="Total pago em parcelas de empréstimos/financiamentos ao longo do ano."
            onAskAi={onAskAi}
          />
          <div>
            <FieldLabel label="Regime tributário" help="Muda como os impostos (CBS/IBS e IR/CSLL) entram na DRE." onAskAi={onAskAi} />
            <select
              className="maxx-input"
              value={form.tax_regime || 'Simples Nacional'}
              onChange={(e) => update('tax_regime', e.target.value)}
            >
              <option value="Simples Nacional">Simples Nacional</option>
              <option value="Lucro Presumido">Lucro Presumido</option>
              <option value="Lucro Real">Lucro Real</option>
            </select>
          </div>
          <div>
            <FieldLabel label="De onde vêm esses números?" help="Registra o nível de confiabilidade da linha de base para o Plano de 1 Página." onAskAi={onAskAi} />
            <select
              className="maxx-input"
              value={form.data_source || ''}
              onChange={(e) => update('data_source', e.target.value)}
            >
              <option value="">Escolha…</option>
              <option value="DRE fechada pela contabilidade">DRE fechada pela contabilidade</option>
              <option value="Gerencial (controle interno)">Gerencial (controle interno)</option>
              <option value="Estimativa">Estimativa</option>
            </select>
          </div>
        </div>
      </SectionBox>

      <SectionBox
        step="QUADRO 3"
        title="Operação, Receita e Autoavaliação"
        subtitle="Porte comercial/operacional e percepção qualitativa do ano anterior."
        help="Estes dados dimensionam o Motor de Receita (Etapa 05) e ativam a modelagem de carteira recorrente/churn no Orçamento (Etapa 07)."
        onAskAi={onAskAi}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <NumberField
            label="Ticket médio"
            prefix="R$"
            value={form.avg_ticket}
            onChange={(v) => update('avg_ticket', v)}
            help="Faturamento dividido pelo número de vendas no ano."
            onAskAi={onAskAi}
          />
          <NumberField
            label="Clientes ativos"
            value={form.active_customers}
            onChange={(v) => update('active_customers', v)}
            help="Clientes distintos que compraram nos últimos 12 meses."
            onAskAi={onAskAi}
          />
          <NumberField
            label="Pessoas no time"
            value={form.team_size}
            onChange={(v) => update('team_size', v)}
            help="CLT, PJ fixo e sócios atuantes na operação."
            onAskAi={onAskAi}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div>
            <FieldLabel
              label="Modelo de receita"
              help="Para Recorrente ou Misto, o orçamento da Etapa 07 projeta receita por carteira de clientes e churn."
              onAskAi={onAskAi}
            />
            <select
              className="maxx-input"
              value={form.revenue_model || ''}
              onChange={(e) => update('revenue_model', e.target.value)}
            >
              <option value="">Escolha…</option>
              <option value="Venda avulsa">Venda avulsa</option>
              <option value="Recorrente (assinatura, mensalidade, contrato)">Recorrente (assinatura, mensalidade, contrato)</option>
              <option value="Misto">Misto</option>
            </select>
          </div>
          {form.revenue_model === 'Misto' && (
            <NumberField
              label="% da receita que é recorrente"
              suffix="%"
              value={form.recurring_pct}
              onChange={(v) => update('recurring_pct', v)}
            />
          )}
          <NumberField
            label={`Nota de 0 a 10 para ${plan.base_year}`}
            value={form.base_year_score}
            onChange={(v) => update('base_year_score', Math.min(10, Math.max(0, v)))}
            help="Sua nota sincera para o desempenho da empresa no ano anterior."
            onAskAi={onAskAi}
          />
        </div>

        <div>
          <FieldLabel label="Por que essa nota?" help="Registre em 1 ou 2 frases o principal acerto e a principal dor do último ano." onAskAi={onAskAi} />
          <textarea
            rows={3}
            className="maxx-textarea min-h-[76px]"
            placeholder="Resumo executivo do que marcou o último ano..."
            value={form.score_justification || ''}
            onChange={(e) => update('score_justification', e.target.value)}
          />
        </div>
      </SectionBox>

      <StageFooter
        deliverable={`Linha de base ${plan.base_year}`}
        feeds={`Diagnóstico 360°, Impostos ${plan.plan_year} e Orçamento`}
        onComplete={() => onSave(form, true)}
        saving={saving}
        completed={plan.completed_stages.includes(0)}
      />
    </div>
  )
}

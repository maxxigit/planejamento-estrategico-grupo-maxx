import React, { useState, useEffect } from 'react'
import type { PlanResponse } from '../types/plan'
import { FieldLabel, NumberField, StageHeader, StageFooter, SectionBox } from '../components/ui/FormControls'

export function Stage03Visao({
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
  const [form, setForm] = useState<any>(plan.stage_data.stage_03 || {})

  useEffect(() => {
    setForm(plan.stage_data.stage_03 || {})
  }, [plan.id])

  function update(field: string, value: any) {
    const next = { ...form, [field]: value }
    setForm(next)
    onSave(next, false)
  }

  const horizonYear = plan.plan_year + 3

  return (
    <div className="space-y-6">
      <StageHeader
        code="03"
        tier="ESTRATÉGICO"
        title="Missão, Visão, Valores e Escolhas"
        question="Aonde queremos chegar?"
        subtitle="Defina Missão, Visão e Valores da empresa, escolha onde jogar, como vencer e — principalmente — o que renuncia fazer."
        stageHelp="Nesta etapa você consolida a identidade da empresa (Missão, Visão e Valores) e define o norte estratégico antes de cravar números. Seja específico em 'Onde jogar' (segmentos/produtos prioritários), 'Como vencer' (seu diferencial real) e 'Renúncias' (o que o time deve dizer NÃO para manter foco)."
        onAskAi={onAskAi}
      />

      {/* QUADRO 1 · MISSÃO, VISÃO E VALORES */}
      <SectionBox
        step="QUADRO 1"
        title="Identidade Estratégica · Missão, Visão e Valores"
        subtitle="A base cultural que orienta todas as decisões e metas do Grupo Maxx."
        help="Missão responde 'por que existimos hoje'; Visão responde 'onde queremos estar em 3 anos'; Valores definem 'como agimos e decidimos no dia a dia'."
        onAskAi={onAskAi}
        accent
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <FieldLabel
              label="Missão"
              help="A razão de existir da empresa hoje: o que entrega, para quem entrega e qual impacto gera no cliente."
              onAskAi={onAskAi}
            />
            <textarea
              rows={3}
              className="maxx-textarea min-h-[88px]"
              placeholder="Ex.: Entregar soluções eficientes e confiáveis que aceleram os resultados dos nossos clientes..."
              value={form.mission || ''}
              onChange={(e) => update('mission', e.target.value)}
            />
          </div>

          <div>
            <FieldLabel
              label="Valores"
              help="Princípios inegociáveis que guiam decisões, contratações e postura da equipe no dia a dia."
              onAskAi={onAskAi}
            />
            <textarea
              rows={3}
              className="maxx-textarea min-h-[88px]"
              placeholder="Ex.: Transparência, foco no cliente, disciplina em números, integridade e execução com dono..."
              value={form.values || ''}
              onChange={(e) => update('values', e.target.value)}
            />
          </div>

          <div className="lg:col-span-2">
            <FieldLabel
              label={`Visão ${horizonYear} em uma frase`}
              help="Onde a empresa estará daqui a 3 anos em posicionamento, porte e relevância."
              onAskAi={onAskAi}
            />
            <textarea
              rows={2}
              className="maxx-textarea min-h-[68px]"
              placeholder={`Ex.: Ser referência regional no setor até ${horizonYear}, com receita previsível e margem saudável.`}
              value={form.vision_long_term || ''}
              onChange={(e) => update('vision_long_term', e.target.value)}
            />
          </div>

          <div className="lg:col-span-2">
            <FieldLabel
              label="Propósito (opcional)"
              help="Impacto mais amplo que a empresa gera na sociedade, clientes e colaboradores."
              onAskAi={onAskAi}
            />
            <textarea
              rows={2}
              className="maxx-textarea min-h-[58px]"
              placeholder="Opcional: causa maior que move o negócio..."
              value={form.purpose || ''}
              onChange={(e) => update('purpose', e.target.value)}
            />
          </div>
        </div>
      </SectionBox>

      {/* QUADRO 2 · ESCOLHAS ESTRATÉGICAS */}
      <SectionBox
        step="QUADRO 2"
        title={`Escolhas Estratégicas de ${plan.plan_year}`}
        subtitle="Defina foco, diferencial competitivo e renúncias claras."
        help="Empresas sem renúncias dispersam caixa e equipe. Escreva claramente quais perfis de cliente, produtos ou projetos ficarão de fora neste ciclo."
        onAskAi={onAskAi}
      >
        <div className="space-y-4">
          <div>
            <FieldLabel
              label={`Onde jogar: público, produtos e canais de ${plan.plan_year}`}
              help="Quais segmentos de clientes, linhas de serviço/produto e regiões serão prioridade."
              onAskAi={onAskAi}
            />
            <textarea rows={3} className="maxx-textarea min-h-[80px]" value={form.where_to_play || ''} onChange={(e) => update('where_to_play', e.target.value)} />
          </div>
          <div>
            <FieldLabel
              label="Como vencer: diferencial que sustenta preço e renovação"
              help="Por que o cliente escolhe e renova com sua empresa sem exigir desconto."
              onAskAi={onAskAi}
            />
            <textarea rows={3} className="maxx-textarea min-h-[80px]" value={form.how_to_win || ''} onChange={(e) => update('how_to_win', e.target.value)} />
          </div>
          <div>
            <FieldLabel
              label={`Renúncias: o que NÃO faremos em ${plan.plan_year}`}
              help="Projetos, clientes ou frentes que consomem energia mas não trazem retorno estratégico."
              onAskAi={onAskAi}
            />
            <textarea rows={3} className="maxx-textarea min-h-[80px]" value={form.renunciations || ''} onChange={(e) => update('renunciations', e.target.value)} />
          </div>
        </div>
      </SectionBox>

      {/* QUADRO 3 · AMBIÇÃO FINANCEIRA */}
      <SectionBox
        step="QUADRO 3"
        title="Ambição em Número"
        subtitle="Quantifique a ambição de curto e longo prazo para ancorar a Etapa 04."
        help={`A Ambição de ${plan.plan_year} será comparada automaticamente com os cenários Piso, Base e Desafio na Etapa 04 e auditada na Consistência do Plano (Etapa 10).`}
        onAskAi={onAskAi}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <NumberField
            label={`Ambição ${horizonYear} · Receita`}
            prefix="R$"
            value={form.ambition_long_term_revenue}
            onChange={(v) => update('ambition_long_term_revenue', v)}
          />
          <NumberField
            label={`Ambição ${plan.plan_year} · Receita`}
            prefix="R$"
            value={form.ambition_plan_year_revenue}
            onChange={(v) => update('ambition_plan_year_revenue', v)}
            help="Referência de ambição que será comparada contra os cenários Piso, Base e Desafio na Etapa 04."
            onAskAi={onAskAi}
          />
        </div>
      </SectionBox>

      <StageFooter
        deliverable="Missão, Visão, Valores, renúncias e ambição em número"
        feeds="Metas em Cenários (04) e Plano de 1 Página (10)"
        onComplete={() => onSave(form, true)}
        saving={saving}
        completed={plan.completed_stages.includes(3)}
      />
    </div>
  )
}

export interface UserProfile {
  id: number
  name: string
  email: string
  role: string
}

export interface PlanSummaryItem {
  id: number
  plan_year: number
  base_year: number
  status: string
  completed_count: number
  budget_locked: boolean
}

export interface CompanySummary {
  id: number
  name: string
  cnpj: string
  business_model: string
  plans: PlanSummaryItem[]
}

export interface AiStatus {
  provider: string
  model: string
  external_llm_enabled: boolean
}

export interface PlanResponse {
  id: number
  company_id: number
  company_name: string
  plan_year: number
  base_year: number
  status: string
  completed_stages: number[]
  budget_locked: boolean
  budget_locked_at: string | null
  stage_data: Record<string, any>
  computed: Record<string, any>
  stage_10_analytics: {
    pendencias: string[]
    pendencias_count: number
    consistency_checks: Array<{
      key: string
      title: string
      status: string
      detail: string
    }>
    ice_ranking: Array<{
      objective_num: number
      what: string
      who: string
      when: string
      cost: number
      ice_i: number
      ice_c: number
      ice_e: number
      ice_score: number
    }>
    owner_load: Array<{
      owner: string
      deliveries: number
      concentrated: boolean
    }>
    actions_budget_check: {
      total_actions_cost: number
      capex_budget: number
      fits_budget: boolean
      shortfall: number
    }
  }
  ai_critique: {
    generated_at: string
    provider: string
    narrative: string | null
    strong_points: string[]
    risk_points: string[]
    top_priorities: string[]
  } | null
  business_models: string[]
}

export const STAGE_METADATA = [
  { num: 0, code: '00', title: 'Ficha da Empresa', question: 'De onde partimos?', tier: 'ESTRATÉGICO', deliverable: 'Linha de base financeira e operacional' },
  { num: 1, code: '01', title: 'Diagnóstico 360°', question: 'Onde estamos?', tier: 'ESTRATÉGICO', deliverable: 'Onde trava + 3 alavancas com dono + ciclo e caixa' },
  { num: 2, code: '02', title: 'SWOT e Riscos', question: 'O que só nós temos?', tier: 'ESTRATÉGICO', deliverable: 'Decisões TOWS: Atacar, Corrigir e Proteger' },
  { num: 3, code: '03', title: 'Visão e Escolhas', question: 'Aonde queremos chegar?', tier: 'ESTRATÉGICO', deliverable: 'Visão, renúncias e ambição em número' },
  { num: 4, code: '04', title: 'Metas em Cenários', question: 'Quanto é dado, quanto é aposta?', tier: 'ESTRATÉGICO', deliverable: 'Meta escolhida + 3 premissas que derrubam' },
  { num: 5, code: '05', title: 'Motor de Receita e Capacidade', question: 'A meta cabe na operação?', tier: 'TÁTICO', deliverable: 'Veredito da meta + contratações necessárias' },
  { num: 6, code: '06', title: 'Impostos (Reforma CBS/IBS)', question: 'Quanto de imposto no ciclo?', tier: 'TÁTICO', deliverable: 'Carga tributária estimada aplicada na DRE' },
  { num: 7, code: '07', title: 'Orçamento e Caixa', question: 'Dá lucro? O caixa aguenta?', tier: 'TÁTICO', deliverable: 'Orçamento travado + menor saldo + gatilho Plano B' },
  { num: 8, code: '08', title: 'OKRs', question: 'Como garantimos?', tier: 'OPERACIONAL', deliverable: '3 Objetivos e KRs críticos com donos' },
  { num: 9, code: '09', title: 'Plano de Ação e Rituais', question: 'Quem faz o quê?', tier: 'OPERACIONAL', deliverable: '5W2H do 1º trimestre + 5 rituais de gestão' },
  { num: 10, code: '10', title: 'Plano de 1 Página e Rotina', question: 'O compromisso', tier: 'OPERACIONAL', deliverable: 'Plano executivo em PDF + Excel + Consistência' },
  { num: 11, code: '11', title: 'Forecast vs Realizado', question: 'Todo mês, até o dia 10', tier: 'PÓS-EVENTO', deliverable: 'Desvios, semáforo, YTD e gatilho mês a mês' },
] as const

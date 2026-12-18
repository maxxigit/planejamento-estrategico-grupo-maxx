import type { AiStatus, CompanySummary, PlanResponse, UserProfile } from '../types/plan'

const TOKEN_KEY = 'grupo_maxx_token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(path, { ...options, headers })
  if (!res.ok) {
    let msg = `Erro ${res.status}`
    try {
      const err = await res.json()
      msg = err.detail || msg
    } catch {
      // ignore
    }
    throw new Error(msg)
  }
  return res.json()
}

export const api = {
  register: (payload: { name: string; company_name: string; second_company_name?: string; email: string; password: string; plan_year: number }) =>
    request<{ access_token: string; user: UserProfile; default_company_id: number; default_plan_id: number }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ access_token: string; user: UserProfile; default_company_id: number; default_plan_id: number }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: UserProfile; companies: CompanySummary[]; ai: AiStatus }>('/api/auth/me'),

  createCompany: (payload: { name: string; cnpj: string; business_model: string; is_group_member: boolean; plan_year: number }) =>
    request<{ company_id: number; plan_id: number }>('/api/companies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createPlanYear: (payload: { company_id: number; plan_year: number }) =>
    request<{ plan_id: number }>('/api/companies/plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getPlan: (planId: number) => request<PlanResponse>(`/api/plans/${planId}`),

  saveStage: (planId: number, stageNum: number, data: Record<string, any>, markCompleted = false) =>
    request<PlanResponse>(`/api/plans/${planId}/stages/${stageNum}`, {
      method: 'PUT',
      body: JSON.stringify({ data, mark_completed: markCompleted }),
    }),

  suggestScenarios: (planId: number) =>
    request<PlanResponse>(`/api/plans/${planId}/suggest-scenarios`, { method: 'POST' }),

  lockBudget: (planId: number) =>
    request<PlanResponse>(`/api/plans/${planId}/lock-budget`, { method: 'POST' }),

  completePlan: (planId: number) =>
    request<PlanResponse>(`/api/plans/${planId}/complete-plan`, { method: 'POST' }),

  askAi: (planId: number, question: string, stage?: number) =>
    request<{ answer: string; source: string; provider: string }>('/api/ai/ask', {
      method: 'POST',
      body: JSON.stringify({ plan_id: planId, question, stage }),
    }),

  generateCritique: (planId: number) =>
    request<PlanResponse['ai_critique']>('/api/ai/critique', {
      method: 'POST',
      body: JSON.stringify({ plan_id: planId }),
    }),

  async downloadFile(url: string, filename: string) {
    const token = getToken()
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) throw new Error('Falha ao baixar arquivo.')
    const blob = await res.blob()
    const objUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = objUrl
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(objUrl)
  },
}

import React, { useEffect, useState, useRef, useCallback } from 'react'
import type { AiStatus, CompanySummary, PlanResponse, UserProfile } from './types/plan'
import { api, getToken, setToken } from './services/api'
import { AuthScreen } from './components/AuthScreen'
import { Layout } from './components/Layout'
import { CompanyManagerModal } from './components/CompanyManagerModal'
import { AiDrawer } from './components/AiDrawer'
import { TrilhaPage } from './pages/TrilhaPage'
import { Stage00Ficha } from './pages/Stage00Ficha'
import { Stage01Diagnostico } from './pages/Stage01Diagnostico'
import { Stage02Swot } from './pages/Stage02Swot'
import { Stage03Visao } from './pages/Stage03Visao'
import { Stage04Metas } from './pages/Stage04Metas'
import { Stage05Motor } from './pages/Stage05Motor'
import { Stage06Impostos } from './pages/Stage06Impostos'
import { Stage07Orcamento } from './pages/Stage07Orcamento'
import { Stage08Okrs } from './pages/Stage08Okrs'
import { Stage09AcoesRituais } from './pages/Stage09AcoesRituais'
import { Stage10Plano1Pagina } from './pages/Stage10Plano1Pagina'
import { Stage11Forecast } from './pages/Stage11Forecast'

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [companies, setCompanies] = useState<CompanySummary[]>([])
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null)
  const [plan, setPlan] = useState<PlanResponse | null>(null)
  const [activeView, setActiveView] = useState<'trilha' | number>('trilha')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [companyModalOpen, setCompanyModalOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | undefined>(undefined)

  const debounceRef = useRef<number | null>(null)

  const loadPlan = useCallback(async (planId: number) => {
    const p = await api.getPlan(planId)
    setPlan(p)
  }, [])

  const refreshCompanies = useCallback(async () => {
    const me = await api.me()
    setCompanies(me.companies)
  }, [])

  const handleSwitchCompanyPlan = useCallback(
    async (planId: number) => {
      const nextPlan = await api.getPlan(planId)
      setPlan(nextPlan)
      setActiveView((prev) => {
        if (prev === 'trilha' || prev === 0) return prev
        const done = new Set(nextPlan.completed_stages)
        const unlocked = prev === 11 ? done.has(10) : done.has(prev - 1) || done.has(prev)
        return unlocked ? prev : 0
      })
    },
    [],
  )

  const loadSession = useCallback(async (preferredPlanId?: number | null) => {
    if (!getToken()) {
      setLoading(false)
      return
    }
    try {
      const me = await api.me()
      setUser(me.user)
      setCompanies(me.companies)
      setAiStatus(me.ai)
      const fallbackPlanId = me.companies[0]?.plans[0]?.id ?? null
      const targetPlanId = preferredPlanId || fallbackPlanId
      if (targetPlanId) {
        await loadPlan(targetPlanId)
      }
    } catch {
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [loadPlan])

  useEffect(() => {
    loadSession()
  }, [loadSession])

  function isStageUnlocked(stageNum: number): boolean {
    if (!plan) return false
    if (stageNum === 0) return true
    const done = new Set(plan.completed_stages)
    if (stageNum === 11) return done.has(10)
    return done.has(stageNum - 1) || done.has(stageNum)
  }

  const handleSaveStage = useCallback(
    (stageNum: number, data: Record<string, any>, markCompleted = false) => {
      if (!plan) return
      if (debounceRef.current) window.clearTimeout(debounceRef.current)

      const runSave = async () => {
        setSaving(true)
        try {
          const updated = await api.saveStage(plan.id, stageNum, data, markCompleted)
          setPlan(updated)
          if (stageNum === 0 || markCompleted) {
            refreshCompanies().catch(() => {})
          }
          if (markCompleted && stageNum < 10) {
            setActiveView(stageNum + 1)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }
        } finally {
          setSaving(false)
        }
      }

      if (markCompleted) {
        runSave()
      } else {
        debounceRef.current = window.setTimeout(runSave, 550)
      }
    },
    [plan],
  )

  function handleAskAi(prompt: string) {
    setAiInitialPrompt(prompt)
    setAiOpen(true)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111111] flex items-center justify-center text-[#F37021] font-bold">
        Carregando Planejamento Estratégico Grupo Maxx...
      </div>
    )
  }

  if (!user || !plan) {
    return (
      <AuthScreen
        onAuthenticated={(planId) => {
          setLoading(true)
          loadSession(planId)
        }}
      />
    )
  }

  return (
    <>
      <Layout
        user={user}
        companies={companies}
        plan={plan}
        activeView={activeView}
        onSelectView={(v) => {
          setActiveView(v)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onSwitchCompanyPlan={handleSwitchCompanyPlan}
        isStageUnlocked={isStageUnlocked}
        saving={saving}
        onOpenCompanyModal={() => setCompanyModalOpen(true)}
        onOpenAi={() => setAiOpen(true)}
        onLogout={() => {
          setToken(null)
          setUser(null)
          setPlan(null)
        }}
      >
        {activeView === 'trilha' && (
          <TrilhaPage plan={plan} isStageUnlocked={isStageUnlocked} onGoToStage={(n) => setActiveView(n)} />
        )}
        {activeView === 0 && (
          <Stage00Ficha
            plan={plan}
            companies={companies}
            onSwitchCompanyPlan={handleSwitchCompanyPlan}
            onRefreshCompanies={refreshCompanies}
            saving={saving}
            onAskAi={handleAskAi}
            onSave={(d, done) => handleSaveStage(0, d, done)}
          />
        )}
        {activeView === 1 && (
          <Stage01Diagnostico plan={plan} saving={saving} onAskAi={handleAskAi} onSave={(d, done) => handleSaveStage(1, d, done)} />
        )}
        {activeView === 2 && (
          <Stage02Swot plan={plan} saving={saving} onAskAi={handleAskAi} onSave={(d, done) => handleSaveStage(2, d, done)} />
        )}
        {activeView === 3 && (
          <Stage03Visao plan={plan} saving={saving} onAskAi={handleAskAi} onSave={(d, done) => handleSaveStage(3, d, done)} />
        )}
        {activeView === 4 && (
          <Stage04Metas
            plan={plan}
            saving={saving}
            onAskAi={handleAskAi}
            onSave={(d, done) => handleSaveStage(4, d, done)}
            onSuggest={async () => {
              setSaving(true)
              try {
                const updated = await api.suggestScenarios(plan.id)
                setPlan(updated)
              } finally {
                setSaving(false)
              }
            }}
          />
        )}
        {activeView === 5 && (
          <Stage05Motor plan={plan} saving={saving} onAskAi={handleAskAi} onSave={(d, done) => handleSaveStage(5, d, done)} />
        )}
        {activeView === 6 && (
          <Stage06Impostos plan={plan} saving={saving} onAskAi={handleAskAi} onSave={(d, done) => handleSaveStage(6, d, done)} />
        )}
        {activeView === 7 && (
          <Stage07Orcamento
            plan={plan}
            saving={saving}
            onAskAi={handleAskAi}
            onSave={(d, done) => handleSaveStage(7, d, done)}
            onLockBudget={async () => {
              setSaving(true)
              try {
                const updated = await api.lockBudget(plan.id)
                setPlan(updated)
                setActiveView(8)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              } finally {
                setSaving(false)
              }
            }}
          />
        )}
        {activeView === 8 && (
          <Stage08Okrs plan={plan} saving={saving} onAskAi={handleAskAi} onSave={(d, done) => handleSaveStage(8, d, done)} />
        )}
        {activeView === 9 && (
          <Stage09AcoesRituais plan={plan} saving={saving} onAskAi={handleAskAi} onSave={(d, done) => handleSaveStage(9, d, done)} />
        )}
        {activeView === 10 && (
          <Stage10Plano1Pagina
            plan={plan}
            saving={saving}
            onAskAi={handleAskAi}
            onRefreshPlan={() => loadPlan(plan.id)}
            onCompletePlan={async () => {
              setSaving(true)
              try {
                const updated = await api.completePlan(plan.id)
                setPlan(updated)
                setActiveView(11)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              } finally {
                setSaving(false)
              }
            }}
          />
        )}
        {activeView === 11 && (
          <Stage11Forecast plan={plan} onAskAi={handleAskAi} onSave={(d, done) => handleSaveStage(11, d, done)} />
        )}
      </Layout>

      {companyModalOpen && (
        <CompanyManagerModal
          companies={companies}
          activePlanId={plan.id}
          onSelectPlan={async (id) => {
            await loadPlan(id)
            setActiveView('trilha')
          }}
          onRefresh={async () => {
            const me = await api.me()
            setCompanies(me.companies)
          }}
          onClose={() => setCompanyModalOpen(false)}
        />
      )}

      <AiDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        planId={plan.id}
        aiStatus={aiStatus}
        initialPrompt={aiInitialPrompt}
        onClearInitialPrompt={() => setAiInitialPrompt(undefined)}
      />
    </>
  )
}

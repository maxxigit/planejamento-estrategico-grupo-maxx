import React from 'react'
import {
  Map,
  CheckCircle2,
  Lock,
  Building2,
  LogOut,
  Sparkles,
  Check,
  Loader2,
  Menu,
  X,
} from 'lucide-react'
import { STAGE_METADATA, type CompanySummary, type PlanResponse, type UserProfile } from '../types/plan'

export function Layout({
  user,
  companies,
  plan,
  activeView,
  onSelectView,
  onSwitchCompanyPlan,
  isStageUnlocked,
  saving,
  onOpenCompanyModal,
  onOpenAi,
  onLogout,
  children,
}: {
  user: UserProfile
  companies: CompanySummary[]
  plan: PlanResponse
  activeView: 'trilha' | number
  onSelectView: (view: 'trilha' | number) => void
  onSwitchCompanyPlan: (planId: number) => void
  isStageUnlocked: (stageNum: number) => boolean
  saving: boolean
  onOpenCompanyModal: () => void
  onOpenAi: () => void
  onLogout: () => void
  children: React.ReactNode
}) {
  const [mobileMenu, setMobileMenu] = React.useState(false)
  const completedSet = new Set(plan.completed_stages)
  const completedCount = plan.completed_stages.filter((n) => n <= 10).length
  const progressPct = Math.min(100, Math.round((completedCount / 11) * 100))

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#111111] border-r border-[#333333]">
      <div className="p-5 border-b border-[#333333]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F37021] text-white font-extrabold text-lg flex items-center justify-center shadow">
            M
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold tracking-wider text-white truncate">GRUPO MAXX</div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#F37021]">
              PLANEJAMENTO {plan.plan_year}
            </div>
          </div>
        </div>
      </div>

      <div className="p-3">
        <button
          onClick={() => { onSelectView('trilha'); setMobileMenu(false) }}
          className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition ${
            activeView === 'trilha'
              ? 'bg-[#F37021] border-[#F37021] text-white'
              : 'bg-[#1B1B1B] border-[#333333] text-[#F3F3F3] hover:border-[#F37021]'
          }`}
        >
          <Map className="w-4 h-4" /> Trilha do Planejamento
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
        {STAGE_METADATA.map((st) => {
          const unlocked = isStageUnlocked(st.num)
          const done = completedSet.has(st.num)
          const active = activeView === st.num
          return (
            <React.Fragment key={st.num}>
              {st.num === 11 && (
                <div className="pt-3 pb-1 px-2 text-[10px] font-bold uppercase tracking-widest text-[#808080]">
                  Pós-Evento · Mensal
                </div>
              )}
              <button
                disabled={!unlocked}
                onClick={() => { onSelectView(st.num); setMobileMenu(false) }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition ${
                  active
                    ? 'bg-[#F37021]/20 border border-[#F37021] text-white'
                    : unlocked
                      ? 'hover:bg-[#1B1B1B] text-[#F3F3F3] border border-transparent'
                      : 'opacity-45 cursor-not-allowed text-[#808080] border border-transparent'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                    done
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : active
                        ? 'bg-[#F37021] text-white'
                        : 'bg-[#333333] text-[#808080]'
                  }`}
                >
                  {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : unlocked ? st.code : <Lock className="w-3 h-3" />}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold text-[#808080]">ETAPA {st.code}</div>
                  <div className="text-xs font-semibold truncate">{st.title}</div>
                </div>
              </button>
            </React.Fragment>
          )
        })}
      </nav>

      <div className="p-3 border-t border-[#333333] space-y-2">
        <button
          onClick={onOpenCompanyModal}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1B1B1B] hover:bg-[#333333] text-xs font-semibold text-[#F3F3F3] transition"
        >
          <Building2 className="w-4 h-4 text-[#F37021]" /> Empresas / Anos
        </button>
        <div className="flex items-center justify-between px-2 pt-1">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">{user.name}</div>
            <div className="text-[10px] text-[#808080] truncate">{user.email}</div>
          </div>
          <button onClick={onLogout} className="text-[#808080] hover:text-red-400 p-1" title="Sair">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#111111] text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Sidebar */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/70" onClick={() => setMobileMenu(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-[#111111]/95 backdrop-blur border-b border-[#333333] px-4 md:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileMenu((m) => !m)} className="lg:hidden text-[#F3F3F3]">
              {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm md:text-base font-extrabold uppercase tracking-tight text-white truncate">
                  {plan.company_name}
                </span>
                <span className="maxx-badge-orange">{plan.plan_year}</span>
              </div>
              <div className="flex items-center gap-3 mt-1">
                <div className="w-32 md:w-48 h-1.5 bg-[#333333] rounded-full overflow-hidden">
                  <div className="h-full bg-[#F37021] transition-all duration-300" style={{ width: `${progressPct}%` }} />
                </div>
                <span className="text-[11px] font-semibold text-[#808080]">{completedCount} de 11 etapas</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-end">
            {/* Filtro rápido de empresas do grupo no mesmo ambiente */}
            <div className="flex items-center bg-[#1B1B1B] border border-[#333333] rounded-xl p-1 gap-1">
              {companies.map((c) => {
                const matchingPlan = c.plans.find((p) => p.plan_year === plan.plan_year) || c.plans[0]
                if (!matchingPlan) return null
                const isActive = c.id === plan.company_id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => !isActive && onSwitchCompanyPlan(matchingPlan.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition truncate max-w-[160px] ${
                      isActive
                        ? 'bg-[#F37021] text-white shadow'
                        : 'text-[#808080] hover:text-white'
                    }`}
                    title={`Filtrar preenchimento: ${c.name}`}
                  >
                    {c.name}
                  </button>
                )
              })}
              {companies.length < 2 && (
                <button
                  type="button"
                  onClick={onOpenCompanyModal}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#F37021] hover:bg-[#333333] transition"
                >
                  + 2ª Empresa
                </button>
              )}
            </div>

            <div className="text-xs font-medium flex items-center gap-1.5 text-[#808080]">
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F37021]" /> Salvando...
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Salvo
                </>
              )}
            </div>
            <button onClick={onOpenCompanyModal} className="hidden sm:inline-flex maxx-btn-secondary text-xs py-1.5 px-3">
              <Building2 className="w-3.5 h-3.5 text-[#F37021]" /> Gerenciar
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto pb-24">{children}</main>
      </div>

      {/* Floating Maxx IA Button */}
      <button
        onClick={onOpenAi}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 bg-[#1B1B1B] hover:bg-[#F37021] border-2 border-[#F37021] text-white px-4 py-2.5 rounded-full shadow-2xl font-bold text-xs transition"
      >
        <Sparkles className="w-4 h-4 text-[#F37021] group-hover:text-white" /> MAXX IA
      </button>
    </div>
  )
}

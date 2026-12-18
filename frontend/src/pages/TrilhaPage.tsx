import React, { useState } from 'react'
import { CheckCircle2, Lock, ArrowRight, Compass, Layers, Target } from 'lucide-react'
import { STAGE_METADATA, type PlanResponse } from '../types/plan'

export function TrilhaPage({
  plan,
  isStageUnlocked,
  onGoToStage,
}: {
  plan: PlanResponse
  isStageUnlocked: (stageNum: number) => boolean
  onGoToStage: (stageNum: number) => void
}) {
  const [selectedStage, setSelectedStage] = useState<number>(0)
  const completedSet = new Set(plan.completed_stages)

  const tiers = [
    { key: 'ESTRATÉGICO', label: 'Camada Estratégica (00–04)', icon: Compass, stages: STAGE_METADATA.filter((s) => s.tier === 'ESTRATÉGICO') },
    { key: 'TÁTICO', label: 'Camada Tática e Financeira (05–07)', icon: Layers, stages: STAGE_METADATA.filter((s) => s.tier === 'TÁTICO') },
    { key: 'OPERACIONAL', label: 'Camada Operacional e Pós-Evento (08–11)', icon: Target, stages: STAGE_METADATA.filter((s) => s.tier === 'OPERACIONAL' || s.tier === 'PÓS-EVENTO') },
  ]

  const currentMeta = STAGE_METADATA.find((s) => s.num === selectedStage) || STAGE_METADATA[0]
  const unlocked = isStageUnlocked(currentMeta.num)

  return (
    <div className="space-y-6">
      <div className="maxx-card border-l-4 border-l-[#F37021]">
        <span className="maxx-badge-orange mb-2">TRILHA DO PLANEJAMENTO · {plan.plan_year}</span>
        <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
          PLANEJAMENTO ESTRATÉGICO {plan.plan_year}
        </h1>
        <p className="text-sm text-[#808080] mt-2 max-w-3xl">
          Do estratégico ao operacional: cada parada gera os insumos matemáticos da próxima. Ao concluir a trilha você
          sai com o <strong className="text-white">Plano de 1 Página, DRE, Fluxo de Caixa, OKRs e Forecast Mensal</strong>{' '}
          integrados ao PostgreSQL e ao Power BI do Grupo Maxx.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {tiers.map((tier) => {
          const Icon = tier.icon
          return (
            <div key={tier.key} className="maxx-card flex flex-col">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#333333]">
                <Icon className="w-4 h-4 text-[#F37021]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-white">{tier.label}</h2>
              </div>
              <div className="space-y-2.5 flex-1">
                {tier.stages.map((st) => {
                  const done = completedSet.has(st.num)
                  const open = isStageUnlocked(st.num)
                  const active = selectedStage === st.num
                  return (
                    <button
                      key={st.num}
                      onClick={() => setSelectedStage(st.num)}
                      className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-[#F37021]/15 border-[#F37021]'
                          : 'bg-[#111111] border-[#333333] hover:border-[#808080]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                            done
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                              : open
                                ? 'bg-[#F37021] text-white'
                                : 'bg-[#333333] text-[#808080]'
                          }`}
                        >
                          {done ? <CheckCircle2 className="w-4 h-4" /> : open ? st.code : <Lock className="w-3.5 h-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {st.code} · {st.title}
                          </div>
                          <div className="text-[11px] text-[#808080] truncate">{st.question}</div>
                        </div>
                      </div>
                      {open && (
                        <span
                          onClick={(e) => {
                            e.stopPropagation()
                            onGoToStage(st.num)
                          }}
                          className="text-[11px] font-semibold text-[#F37021] hover:underline shrink-0"
                        >
                          Abrir
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Painel de detalhe da parada selecionada */}
      <div className="maxx-card bg-[#111111] border-[#F37021]/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="maxx-badge-orange">ETAPA {currentMeta.code}</span>
            <span className="text-xs text-[#808080] uppercase font-semibold">{currentMeta.tier}</span>
          </div>
          <h3 className="text-xl font-bold text-white">
            {currentMeta.title} — <span className="text-[#F37021]">{currentMeta.question}</span>
          </h3>
          <p className="text-xs text-[#F3F3F3]">
            <strong className="text-[#808080] uppercase">Você sai com:</strong> {currentMeta.deliverable}
          </p>
          {!unlocked && (
            <p className="text-xs text-amber-400">
              Conclua a etapa anterior (ou a Etapa 10 para liberar o Forecast) para destravar esta parada.
            </p>
          )}
        </div>
        <button
          disabled={!unlocked}
          onClick={() => onGoToStage(currentMeta.num)}
          className="maxx-btn-primary shrink-0"
        >
          IR PARA ESTA PARADA <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

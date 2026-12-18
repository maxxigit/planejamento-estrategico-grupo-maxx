import React, { useState, useEffect } from 'react'
import { Download, Plus, X, Shield, Zap, Wrench } from 'lucide-react'
import type { PlanResponse } from '../types/plan'
import { StageHeader, StageFooter, SectionBox, FieldLabel } from '../components/ui/FormControls'

const PRESET_OPPS = [
  'IA e automação de processos',
  'Demanda por serviços recorrentes',
  'Reforma: clientes empresa buscam fornecedor que gera crédito',
  'Concorrentes saindo do mercado',
  'Novos canais digitais',
]

const PRESET_THREATS = [
  'Reforma: carga maior em serviço para consumidor final',
  'Juros altos e crédito caro',
  'Incerteza econômica e cenário eleitoral',
  'Custo e escassez de mão de obra',
  'Guerra de preço e pressão de margem',
]

interface PlotPoint {
  code: string
  text: string
  origin: string
  evidence: number
  impact: number
  kind: 'strength' | 'weakness'
}

function CartesianPlane({ points, planYear }: { points: PlotPoint[]; planYear: number }) {
  const [hovered, setHovered] = useState<PlotPoint | null>(null)

  const coordBuckets: Record<string, number> = {}
  const positioned = points.map((pt) => {
    const key = `${pt.evidence}-${pt.impact}`
    const slot = coordBuckets[key] || 0
    coordBuckets[key] = slot + 1
    const baseLeft = 10 + ((pt.evidence - 1) / 4) * 80
    const baseBottom = 10 + ((pt.impact - 1) / 4) * 80
    const offsetX = slot === 0 ? 0 : (slot % 2 === 1 ? 1 : -1) * Math.ceil(slot / 2) * 3.8
    const offsetY = slot === 0 ? 0 : (slot % 2 === 1 ? 1 : -1) * Math.ceil(slot / 2) * 3.8
    return {
      ...pt,
      leftPct: Math.min(92, Math.max(8, baseLeft + offsetX)),
      bottomPct: Math.min(92, Math.max(8, baseBottom + offsetY)),
    }
  })

  return (
    <div className="rounded-2xl bg-[#121212] border border-[#333333] p-5 flex flex-col justify-between h-full min-h-[380px] overflow-hidden">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-extrabold uppercase tracking-wider text-[#F37021]">
          PLANO CARTESIANO
        </span>
        <div className="flex items-center gap-3 text-[10px] text-[#808080]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F37021]" /> Forças
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F3F3F3]" /> Fraquezas
          </span>
        </div>
      </div>

      {/* Área do gráfico com eixo Y dedicado em coluna vertical limpa */}
      <div className="flex-1 flex flex-col min-h-[280px]">
        <div className="flex-1 flex items-stretch gap-2 min-h-[250px]">
          {/* Eixo Y vertical sem recorte */}
          <div className="w-5 flex items-center justify-center shrink-0 select-none">
            <span
              className="text-[10px] font-bold uppercase tracking-widest text-[#808080] whitespace-nowrap"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
            >
              IMPACTO NO LUCRO {planYear} →
            </span>
          </div>

          {/* Caixa do Plano Cartesiano */}
          <div className="relative flex-1 border-l border-b border-[#4A4A4A] bg-[#161616] rounded-tr-lg overflow-hidden">
            {/* Quadrante superior direito: VAI PARA O TOWS */}
            <div className="absolute right-0 top-0 w-1/2 h-1/2 bg-[#F37021]/10 border-l border-b border-dashed border-[#F37021]/50 flex justify-end items-start p-2.5 pointer-events-none">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F37021]">
                VAI PARA O TOWS
              </span>
            </div>

            {/* Grade de referência */}
            {[25, 50, 75].map((pct) => (
              <React.Fragment key={pct}>
                <div
                  className="absolute top-0 bottom-0 border-l border-[#232323] pointer-events-none"
                  style={{ left: `${pct}%` }}
                />
                <div
                  className="absolute left-0 right-0 border-t border-[#232323] pointer-events-none"
                  style={{ bottom: `${pct}%` }}
                />
              </React.Fragment>
            ))}

            {/* Rótulo quadrante inferior esquerdo */}
            <div className="absolute left-3 bottom-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#808080] pointer-events-none">
              OPINIÃO · BAIXO IMPACTO
            </div>

            {/* Bolinhas rotuladas */}
            {positioned.map((pt) => {
              const isStrength = pt.kind === 'strength'
              return (
                <button
                  key={pt.code}
                  type="button"
                  onMouseEnter={() => setHovered(pt)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(pt)}
                  onBlur={() => setHovered(null)}
                  style={{
                    left: `${pt.leftPct}%`,
                    bottom: `${pt.bottomPct}%`,
                  }}
                  className={`absolute -translate-x-1/2 translate-y-1/2 w-8 h-8 rounded-full text-[11px] font-extrabold flex items-center justify-center shadow-lg transition-transform hover:scale-110 hover:z-30 border-2 ${
                    isStrength
                      ? 'bg-[#F37021] text-[#111111] border-[#111111]'
                      : 'bg-[#F3F3F3] text-[#111111] border-[#111111]'
                  }`}
                  title={`${pt.code}: ${pt.text} (E${pt.evidence} · I${pt.impact})`}
                >
                  {pt.code}
                </button>
              )
            })}

            {positioned.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-[#808080] px-6 text-center">
                Preencha Forças e Fraquezas ao lado para visualizar sua posição aqui.
              </div>
            )}
          </div>
        </div>

        {/* Eixo X inferior */}
        <div className="flex justify-end pt-2 pl-7 select-none">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#808080]">
            EVIDÊNCIA (TENHO DADO?) →
          </span>
        </div>
      </div>

      {/* Detalhe do ponto focado */}
      <div className="mt-3 min-h-[30px] px-3 py-1.5 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-[11px] text-[#F3F3F3] flex items-center justify-between gap-2">
        {hovered ? (
          <>
            <span className="truncate">
              <strong className="text-[#F37021]">{hovered.code}:</strong> {hovered.text}
            </span>
            <span className="text-[#808080] shrink-0 font-semibold">
              E{hovered.evidence} · I{hovered.impact}
            </span>
          </>
        ) : (
          <span className="text-[#808080] truncate">
            Passe o mouse sobre uma bolinha (F1, Fr1…) para ver o detalhe.
          </span>
        )}
      </div>
    </div>
  )
}

export function Stage02Swot({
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
  const [form, setForm] = useState<any>(plan.stage_data.stage_02 || {})
  const [showScores, setShowScores] = useState(true)
  const [customOpp, setCustomOpp] = useState('')
  const [customThreat, setCustomThreat] = useState('')

  useEffect(() => {
    setForm(plan.stage_data.stage_02 || {})
  }, [plan.id])

  function commit(next: any) {
    setForm(next)
    onSave(next, false)
  }

  function importFromDiagnostic() {
    const lenses = plan.stage_data.stage_01?.lenses || {}
    const names: Record<string, string> = {
      cliente_produto: 'Cliente e produto',
      financeiro: 'Financeiro',
      comercial: 'Comercial',
      operacao_pessoas: 'Operação e pessoas',
    }
    const strengths: any[] = []
    const weaknesses: any[] = []
    Object.entries(lenses).forEach(([k, v]: any) => {
      if (v?.works?.trim()) strengths.push({ text: v.works.trim(), origin: names[k], evidence: 4, impact: 4 })
      if (v?.blocks?.trim()) weaknesses.push({ text: v.blocks.trim(), origin: names[k], evidence: 4, impact: 4 })
    })
    while (strengths.length < 2) strengths.push({ text: '', origin: '', evidence: 3, impact: 3 })
    while (weaknesses.length < 2) weaknesses.push({ text: '', origin: '', evidence: 3, impact: 3 })
    commit({ ...form, strengths, weaknesses })
  }

  function updateList(key: 'strengths' | 'weaknesses', idx: number, field: string, value: any) {
    const arr = [...(form[key] || [])]
    arr[idx] = { ...arr[idx], [field]: value }
    commit({ ...form, [key]: arr })
  }

  function addListItem(key: 'strengths' | 'weaknesses') {
    const arr = [...(form[key] || []), { text: '', origin: '', evidence: 3, impact: 3 }]
    commit({ ...form, [key]: arr })
  }

  function removeListItem(key: 'strengths' | 'weaknesses', idx: number) {
    const arr = [...(form[key] || [])]
    if (arr.length <= 1) return
    arr.splice(idx, 1)
    commit({ ...form, [key]: arr })
  }

  function toggleChip(key: 'opportunities' | 'threats', label: string) {
    const list: string[] = form[key] || []
    if (list.includes(label)) {
      commit({ ...form, [key]: list.filter((x) => x !== label) })
    } else if (list.length < 3) {
      commit({ ...form, [key]: [...list, label] })
    }
  }

  function addCustom(key: 'opportunities' | 'threats', val: string, clear: () => void) {
    const t = val.trim()
    const list: string[] = form[key] || []
    if (!t || list.length >= 3 || list.includes(t)) return
    commit({ ...form, [key]: [...list, t] })
    clear()
  }

  const strengthsList: any[] = form.strengths || []
  const weaknessesList: any[] = form.weaknesses || []
  const filledStrengths = strengthsList.filter((s: any) => s.text?.trim())
  const filledWeaknesses = weaknessesList.filter((w: any) => w.text?.trim())
  const selectedOpps: string[] = form.opportunities || []
  const selectedThreats: string[] = form.threats || []

  const plotPoints: PlotPoint[] = [
    ...strengthsList
      .map((s: any, idx: number) => ({
        code: `F${idx + 1}`,
        text: (s.text || '').trim(),
        origin: s.origin || '',
        evidence: Number(s.evidence || 3),
        impact: Number(s.impact || 3),
        kind: 'strength' as const,
      }))
      .filter((p) => p.text),
    ...weaknessesList
      .map((w: any, idx: number) => ({
        code: `Fr${idx + 1}`,
        text: (w.text || '').trim(),
        origin: w.origin || '',
        evidence: Number(w.evidence || 3),
        impact: Number(w.impact || 3),
        kind: 'weakness' as const,
      }))
      .filter((p) => p.text),
  ]

  return (
    <div className="space-y-6">
      <StageHeader
        code="02"
        tier="ESTRATÉGICO"
        title="SWOT e Riscos"
        question="O que só nós temos?"
        subtitle="Organize forças e fraquezas internas com notas no Plano Cartesiano, olhe para fora e tome as 3 decisões TOWS."
        stageHelp="A SWOT só gera resultado quando vira decisão. Em 3 movimentos: (1) Liste Forças e Fraquezas internas e dê notas de Evidência (E) e Impacto (I) vendo cada item se mover ao vivo no Plano Cartesiano ao lado; (2) Marque até 3 Oportunidades e 3 Ameaças externas; (3) Cruze tudo na Matriz TOWS para decidir o que Atacar, Corrigir e Proteger."
        onAskAi={onAskAi}
      />

      {/* 1 · FORÇAS E FRAQUEZAS + PLANO CARTESIANO LADO A LADO */}
      <SectionBox
        step="1 · FORÇAS E FRAQUEZAS"
        title="Olhar para Dentro"
        help="Dê notas de 1 a 5 para Evidência (E: tenho dados reais?) e Impacto (I: quanto isso mexe no lucro?). Itens com E ≥ 3 e I ≥ 3 entram automaticamente no quadrante 'VAI PARA O TOWS' no Plano Cartesiano ao lado."
        onAskAi={onAskAi}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={importFromDiagnostic}
              className="maxx-btn-primary rounded-full text-xs py-2 px-4"
            >
              <Download className="w-3.5 h-3.5" /> TRAZER DO DIAGNÓSTICO
            </button>
            <button
              type="button"
              onClick={() => setShowScores((s) => !s)}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#111111] border border-[#444444] hover:border-[#F37021] text-[#F3F3F3] transition"
            >
              {showScores ? 'Esconder notas' : 'Dar notas (E × I)'}
            </button>
          </div>
        }
      >
        <div className={`grid grid-cols-1 ${showScores ? 'lg:grid-cols-12' : ''} gap-5 items-stretch`}>
          {/* Coluna Esquerda: FORÇAS em cima + FRAQUEZAS embaixo */}
          <div className={`${showScores ? 'lg:col-span-7' : ''} space-y-4 min-w-0`}>
            {([
              {
                key: 'strengths' as const,
                title: `FORÇAS (${filledStrengths.length})`,
                prefix: 'F',
                badgeClass: 'bg-[#F37021] text-[#111111]',
                placeholder: 'Descreva uma força real da empresa...',
              },
              {
                key: 'weaknesses' as const,
                title: `FRAQUEZAS (${filledWeaknesses.length})`,
                prefix: 'Fr',
                badgeClass: 'bg-[#F3F3F3] text-[#111111]',
                placeholder: 'Descreva uma fraqueza ou gargalo interno...',
              },
            ]).map((cfg) => {
              const items: any[] = form[cfg.key] || []
              return (
                <div
                  key={cfg.key}
                  className="rounded-2xl bg-[#121212] border border-[#333333] p-4 md:p-5 space-y-3 overflow-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#F37021]">
                      {cfg.title}
                    </h3>
                    <span className="text-[11px] text-[#808080]">
                      Achado de origem {showScores ? '· E = evidência · I = impacto (1 a 5)' : ''}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {items.map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className={
                          showScores
                            ? 'grid grid-cols-1 md:grid-cols-[32px_minmax(0,1fr)_148px_64px_64px_28px] gap-2 items-center'
                            : 'grid grid-cols-1 md:grid-cols-[32px_minmax(0,1fr)_170px_28px] gap-2 items-center'
                        }
                      >
                        {/* Bolinha circular F1 / Fr1 */}
                        <span
                          className={`w-8 h-8 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center shrink-0 ${cfg.badgeClass}`}
                        >
                          {cfg.prefix}
                          {idx + 1}
                        </span>

                        {/* Textarea expansível com scroll para ler frases longas */}
                        <textarea
                          rows={2}
                          className="maxx-textarea py-1.5 px-3 min-h-[44px]"
                          placeholder={cfg.placeholder}
                          value={item.text || ''}
                          onChange={(e) => updateList(cfg.key, idx, 'text', e.target.value)}
                        />

                        {/* Origem */}
                        <select
                          className="maxx-input text-xs py-2 px-2.5"
                          value={item.origin || ''}
                          onChange={(e) => updateList(cfg.key, idx, 'origin', e.target.value)}
                        >
                          <option value="">Vem de…</option>
                          <option value="Cliente e produto">Cliente e produto</option>
                          <option value="Financeiro">Financeiro</option>
                          <option value="Comercial">Comercial</option>
                          <option value="Operação e pessoas">Operação e pessoas</option>
                          <option value="Alavanca">Alavanca</option>
                          <option value="Externo">Externo</option>
                        </select>

                        {/* Selects compactos E e I encaixados no grid fixo */}
                        {showScores && (
                          <>
                            <select
                              title="Evidência (1 a 5)"
                              className="maxx-input text-xs py-2 px-1.5 text-center"
                              value={item.evidence || 3}
                              onChange={(e) => updateList(cfg.key, idx, 'evidence', Number(e.target.value))}
                            >
                              {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>E {n}</option>
                              ))}
                            </select>
                            <select
                              title="Impacto (1 a 5)"
                              className="maxx-input text-xs py-2 px-1.5 text-center"
                              value={item.impact || 3}
                              onChange={(e) => updateList(cfg.key, idx, 'impact', Number(e.target.value))}
                            >
                              {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>I {n}</option>
                              ))}
                            </select>
                          </>
                        )}

                        {/* Remover */}
                        <button
                          type="button"
                          onClick={() => removeListItem(cfg.key, idx)}
                          disabled={items.length <= 1}
                          className="w-7 h-7 inline-flex items-center justify-center text-[#808080] hover:text-red-400 disabled:opacity-20 transition"
                          title="Remover linha"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Botão tracejado "+ adicionar" */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => addListItem(cfg.key)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold text-[#F3F3F3] border border-dashed border-[#444444] hover:border-[#F37021] hover:text-[#F37021] transition"
                    >
                      <Plus className="w-3.5 h-3.5" /> adicionar
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Coluna Direita: PLANO CARTESIANO ao vivo lado a lado */}
          {showScores && (
            <div className="lg:col-span-5 min-w-0">
              <CartesianPlane points={plotPoints} planYear={plan.plan_year} />
            </div>
          )}
        </div>
      </SectionBox>

      {/* 2 · OLHAR PARA FORA */}
      <SectionBox
        step="2 · OLHAR PARA FORA"
        title={`Oportunidades e Ameaças de ${plan.plan_year}`}
        subtitle="Fatores externos do mercado que não dependem de você, mas abrem espaço ou criam risco."
        help="Selecione até 3 Oportunidades e até 3 Ameaças mais relevantes para o setor do Grupo Maxx."
        onAskAi={onAskAi}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-4 rounded-xl bg-[#121212] border border-[#333333] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                Oportunidades Externas
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#242424] text-white">
                {selectedOpps.length} / 3
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESET_OPPS.map((chip) => {
                const sel = selectedOpps.includes(chip)
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleChip('opportunities', chip)}
                    className={`text-xs px-3.5 py-2 rounded-xl border text-left transition ${
                      sel
                        ? 'bg-[#F37021] border-[#F37021] text-white font-semibold shadow'
                        : 'bg-[#1A1A1A] border-[#333333] text-[#F3F3F3] hover:border-[#F37021]'
                    }`}
                  >
                    {chip}
                  </button>
                )
              })}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                className="maxx-input text-xs"
                placeholder="Adicionar outra oportunidade externa..."
                value={customOpp}
                onChange={(e) => setCustomOpp(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addCustom('opportunities', customOpp, () => setCustomOpp(''))
                  }
                }}
              />
              <button
                type="button"
                disabled={selectedOpps.length >= 3 || !customOpp.trim()}
                onClick={() => addCustom('opportunities', customOpp, () => setCustomOpp(''))}
                className="maxx-btn-secondary text-xs px-3.5 shrink-0 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" /> Adicionar
              </button>
            </div>
            {selectedOpps.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#262626]">
                {selectedOpps.map((o) => (
                  <span key={o} className="maxx-badge-orange">
                    {o}
                    <button type="button" onClick={() => toggleChip('opportunities', o)}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#121212] border border-[#333333] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                Ameaças Externas
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#242424] text-white">
                {selectedThreats.length} / 3
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESET_THREATS.map((chip) => {
                const sel = selectedThreats.includes(chip)
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => toggleChip('threats', chip)}
                    className={`text-xs px-3.5 py-2 rounded-xl border text-left transition ${
                      sel
                        ? 'bg-[#F37021] border-[#F37021] text-white font-semibold shadow'
                        : 'bg-[#1A1A1A] border-[#333333] text-[#F3F3F3] hover:border-[#F37021]'
                    }`}
                  >
                    {chip}
                  </button>
                )
              })}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                className="maxx-input text-xs"
                placeholder="Adicionar outra ameaça externa..."
                value={customThreat}
                onChange={(e) => setCustomThreat(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addCustom('threats', customThreat, () => setCustomThreat(''))
                  }
                }}
              />
              <button
                type="button"
                disabled={selectedThreats.length >= 3 || !customThreat.trim()}
                onClick={() => addCustom('threats', customThreat, () => setCustomThreat(''))}
                className="maxx-btn-secondary text-xs px-3.5 shrink-0 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" /> Adicionar
              </button>
            </div>
            {selectedThreats.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#262626]">
                {selectedThreats.map((t) => (
                  <span key={t} className="maxx-badge-orange">
                    {t}
                    <button type="button" onClick={() => toggleChip('threats', t)}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </SectionBox>

      {/* 3 · DECIDIR (MATRIZ TOWS) */}
      <SectionBox
        step="3 · DECIDIR"
        title="Matriz TOWS (Atacar, Corrigir e Proteger)"
        subtitle="Transforme os cruzamentos acima em 3 decisões objetivas que alimentam Metas e OKRs."
        help="ATACAR usa Forças para capturar Oportunidades. CORRIGIR elimina Fraquezas que impedem de aproveitar Oportunidades. PROTEGER blinda Fraquezas expostas às Ameaças (vira premissa crítica na Etapa 04)."
        onAskAi={onAskAi}
        accent
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#121212] border border-[#333333] space-y-3 flex flex-col">
            <div className="flex items-center gap-2 text-emerald-400">
              <Zap className="w-4 h-4" />
              <span className="text-xs font-extrabold uppercase">Atacar</span>
            </div>
            <FieldLabel
              label="Forças × Oportunidades"
              help="Como usar o que a empresa faz de melhor para capturar as oportunidades selecionadas? Vira fonte de crescimento nas Metas."
              onAskAi={onAskAi}
            />
            {(filledStrengths.length > 0 || selectedOpps.length > 0) && (
              <div className="text-[11px] text-[#808080] bg-[#1A1A1A] p-2.5 rounded-lg space-y-1">
                {filledStrengths.length > 0 && (
                  <div><strong className="text-[#F37021]">F:</strong> {filledStrengths.map((s: any) => s.text).slice(0, 2).join(' · ')}</div>
                )}
                {selectedOpps.length > 0 && (
                  <div><strong className="text-white">O:</strong> {selectedOpps.slice(0, 2).join(' · ')}</div>
                )}
              </div>
            )}
            <textarea
              rows={4}
              className="maxx-textarea min-h-[96px] flex-1"
              placeholder="Qual decisão ofensiva de crescimento vamos tomar?"
              value={form.tows?.attack || ''}
              onChange={(e) => commit({ ...form, tows: { ...form.tows, attack: e.target.value } })}
            />
          </div>

          <div className="p-4 rounded-xl bg-[#121212] border border-[#333333] space-y-3 flex flex-col">
            <div className="flex items-center gap-2 text-[#F37021]">
              <Wrench className="w-4 h-4" />
              <span className="text-xs font-extrabold uppercase">Corrigir</span>
            </div>
            <FieldLabel
              label="Fraquezas × Oportunidades"
              help="O que precisamos destravar internamente para não perder as oportunidades do mercado? Alimenta os OKRs."
              onAskAi={onAskAi}
            />
            {(filledWeaknesses.length > 0 || selectedOpps.length > 0) && (
              <div className="text-[11px] text-[#808080] bg-[#1A1A1A] p-2.5 rounded-lg space-y-1">
                {filledWeaknesses.length > 0 && (
                  <div><strong className="text-[#F3F3F3]">Fr:</strong> {filledWeaknesses.map((w: any) => w.text).slice(0, 2).join(' · ')}</div>
                )}
                {selectedOpps.length > 0 && (
                  <div><strong className="text-white">O:</strong> {selectedOpps.slice(0, 2).join(' · ')}</div>
                )}
              </div>
            )}
            <textarea
              rows={4}
              className="maxx-textarea min-h-[96px] flex-1"
              placeholder="Qual gargalo interno precisa ser corrigido para aproveitar o cenário?"
              value={form.tows?.fix || ''}
              onChange={(e) => commit({ ...form, tows: { ...form.tows, fix: e.target.value } })}
            />
          </div>

          <div className="p-4 rounded-xl bg-[#121212] border border-[#333333] space-y-3 flex flex-col">
            <div className="flex items-center gap-2 text-amber-400">
              <Shield className="w-4 h-4" />
              <span className="text-xs font-extrabold uppercase">Proteger</span>
            </div>
            <FieldLabel
              label="Ameaças × Fraquezas"
              help="Como blindar a empresa onde ela está vulnerável às ameaças externas? Vira premissa crítica que derruba a meta na Etapa 04."
              onAskAi={onAskAi}
            />
            {(selectedThreats.length > 0 || filledWeaknesses.length > 0) && (
              <div className="text-[11px] text-[#808080] bg-[#1A1A1A] p-2.5 rounded-lg space-y-1">
                {selectedThreats.length > 0 && (
                  <div><strong className="text-amber-400">A:</strong> {selectedThreats.slice(0, 2).join(' · ')}</div>
                )}
                {filledWeaknesses.length > 0 && (
                  <div><strong className="text-[#F3F3F3]">Fr:</strong> {filledWeaknesses.map((w: any) => w.text).slice(0, 2).join(' · ')}</div>
                )}
              </div>
            )}
            <textarea
              rows={4}
              className="maxx-textarea min-h-[96px] flex-1"
              placeholder="Qual plano defensivo protege margem, caixa ou operação?"
              value={form.tows?.protect || ''}
              onChange={(e) => commit({ ...form, tows: { ...form.tows, protect: e.target.value } })}
            />
          </div>
        </div>
      </SectionBox>

      <StageFooter
        deliverable="Decisões Atacar, Corrigir e Proteger"
        feeds="Metas em Cenários (04) e Plano de 1 Página (10)"
        onComplete={() => onSave(form, true)}
        saving={saving}
        completed={plan.completed_stages.includes(2)}
      />
    </div>
  )
}

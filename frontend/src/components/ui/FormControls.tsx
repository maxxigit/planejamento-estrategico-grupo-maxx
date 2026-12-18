import React, { useState, useEffect } from 'react'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

function formatPtBrNumber(val: number | null | undefined, mode: 'currency' | 'percent' | 'integer'): string {
  if (val === null || val === undefined || Number.isNaN(val)) return ''
  if (mode === 'currency') {
    return new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val)
  }
  if (mode === 'percent') {
    return new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(val)
  }
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(val)
}

function parsePtBrNumber(raw: string, mode: 'currency' | 'percent' | 'integer'): number | null {
  const cleaned = raw.replace(/R\$/gi, '').replace(/\s+/g, '').replace(/[^\d.,-]/g, '')
  if (!cleaned || cleaned === '-') return null

  let normalized = cleaned
  if (cleaned.includes(',')) {
    // Formato brasileiro com vírgula decimal: "1.200.000,50" -> "1200000.50"
    normalized = cleaned.replace(/\./g, '').replace(',', '.')
  } else {
    const dotParts = cleaned.split('.')
    if (dotParts.length > 2) {
      // Múltiplos pontos de milhar: "1.200.000" -> "1200000"
      normalized = cleaned.replace(/\./g, '')
    } else if (dotParts.length === 2 && dotParts[1].length === 3 && mode !== 'percent') {
      // Ex.: "1.200" ou "50.000" em campo monetário/inteiro -> milhar
      normalized = cleaned.replace(/\./g, '')
    }
  }

  const num = Number(normalized)
  return Number.isNaN(num) ? null : num
}

/**
 * Input numérico com formatação brasileira (R$ 1.200.000,00 | 1.200 | 14,5%).
 */
export function FormattedNumberInput({
  value,
  onChange,
  mode = 'integer',
  allowNull = false,
  placeholder,
  className = '',
  prefix,
  suffix,
  alignRight = false,
}: {
  value: number | null | undefined
  onChange: (val: any) => void
  mode?: 'currency' | 'percent' | 'integer'
  allowNull?: boolean
  placeholder?: string
  className?: string
  prefix?: string
  suffix?: string
  alignRight?: boolean
}) {
  const [focused, setFocused] = useState(false)
  const [text, setText] = useState<string>(() =>
    value === null || value === undefined ? '' : formatPtBrNumber(value, mode),
  )

  useEffect(() => {
    if (!focused) {
      if (value === null || value === undefined) {
        setText('')
      } else {
        setText(formatPtBrNumber(value, mode))
      }
    }
  }, [value, mode, focused])

  const defaultPlaceholder = placeholder ?? (mode === 'currency' ? '0,00' : '0')

  return (
    <div className="relative flex items-center w-full">
      {prefix && (
        <span className="absolute left-3 text-xs font-bold text-[#808080] pointer-events-none select-none">
          {prefix}
        </span>
      )}
      <input
        type="text"
        inputMode="decimal"
        value={text}
        placeholder={defaultPlaceholder}
        onFocus={(e) => {
          setFocused(true)
          if (value === 0 && !allowNull) {
            setText('')
          } else {
            e.target.select()
          }
        }}
        onChange={(e) => {
          const nextRaw = e.target.value
          setText(nextRaw)
          if (nextRaw.trim() === '') {
            onChange(allowNull ? null : 0)
            return
          }
          const parsed = parsePtBrNumber(nextRaw, mode)
          if (parsed !== null) {
            onChange(parsed)
          }
        }}
        onBlur={() => {
          setFocused(false)
          if (text.trim() === '') {
            if (allowNull) {
              setText('')
              onChange(null)
            } else {
              setText(formatPtBrNumber(0, mode))
              onChange(0)
            }
            return
          }
          const parsed = parsePtBrNumber(text, mode)
          if (parsed !== null) {
            setText(formatPtBrNumber(parsed, mode))
            onChange(parsed)
          } else {
            setText(value === null || value === undefined ? '' : formatPtBrNumber(value, mode))
          }
        }}
        className={`maxx-input tabular-nums font-semibold ${prefix ? 'pl-10' : ''} ${suffix ? 'pr-10' : ''} ${
          alignRight ? 'text-right' : ''
        } ${className}`}
      />
      {suffix && (
        <span className="absolute right-3 text-xs font-bold text-[#808080] pointer-events-none select-none">
          {suffix}
        </span>
      )}
    </div>
  )
}

/**
 * Botão circular "?" no estilo da ferramenta de referência (Laranja Maxxi #F37021)
 * com caixa de dica expansível e link sublinhado "Perguntar à IA".
 */
export function HelpTip({
  label,
  help,
  onAskAi,
  defaultOpen = false,
}: {
  label: string
  help: string
  onAskAi?: (prompt: string) => void
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="inline-block align-middle">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title={`Ver dica sobre ${label}`}
        className={`w-5 h-5 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center transition shadow-sm ${
          open
            ? 'bg-[#FFFFFF] text-[#111111] ring-2 ring-[#F37021]'
            : 'bg-[#F37021] text-[#111111] hover:brightness-110'
        }`}
      >
        ?
      </button>
      {open && (
        <div className="mt-2.5 p-4 rounded-xl bg-[#141414] border border-[#F37021]/45 text-xs text-[#F3F3F3] leading-relaxed space-y-2.5 shadow-lg text-left font-normal normal-case tracking-normal">
          <p>{help}</p>
          {onAskAi && (
            <div>
              <button
                type="button"
                onClick={() => onAskAi(`Me ajude a preencher "${label}" no meu planejamento estratégico.`)}
                className="text-[#F37021] underline underline-offset-4 hover:text-white font-semibold transition"
              >
                Perguntar à IA
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function FieldLabel({
  label,
  help,
  onAskAi,
}: {
  label: string
  help?: string
  onAskAi?: (prompt: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mb-1.5">
      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-[#F3F3F3]">{label}</label>
        {help && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            title={`Ver dica sobre ${label}`}
            className={`w-5 h-5 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center transition shrink-0 ${
              open
                ? 'bg-[#FFFFFF] text-[#111111] ring-2 ring-[#F37021]'
                : 'bg-[#F37021] text-[#111111] hover:brightness-110'
            }`}
          >
            ?
          </button>
        )}
      </div>
      {open && help && (
        <div className="mt-2 p-3.5 rounded-xl bg-[#141414] border border-[#F37021]/45 text-xs text-[#F3F3F3] leading-relaxed space-y-2">
          <p>{help}</p>
          {onAskAi && (
            <button
              type="button"
              onClick={() => onAskAi(`Explique o campo "${label}" e como preencher corretamente no meu planejamento.`)}
              className="text-[#F37021] underline underline-offset-4 hover:text-white font-semibold transition"
            >
              Perguntar à IA
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function NumberField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  placeholder,
  help,
  onAskAi,
}: {
  label: string
  value: number | null | undefined
  onChange: (val: number) => void
  prefix?: string
  suffix?: string
  step?: string
  placeholder?: string
  help?: string
  onAskAi?: (prompt: string) => void
}) {
  const mode: 'currency' | 'percent' | 'integer' =
    prefix === 'R$' ? 'currency' : suffix === '%' || suffix === 'm' ? 'percent' : 'integer'

  return (
    <div>
      <FieldLabel label={label} help={help} onAskAi={onAskAi} />
      <FormattedNumberInput
        value={value}
        onChange={(v) => onChange(v ?? 0)}
        mode={mode}
        prefix={prefix}
        suffix={suffix}
        placeholder={placeholder}
      />
    </div>
  )
}

/**
 * Quadro estruturado padrão (estilo quadros da ferramenta base, na paleta Grupo Maxx).
 */
export function SectionBox({
  step,
  title,
  subtitle,
  help,
  onAskAi,
  action,
  accent = false,
  children,
}: {
  step?: string
  title: string
  subtitle?: string
  help?: string
  onAskAi?: (prompt: string) => void
  action?: React.ReactNode
  accent?: boolean
  children: React.ReactNode
}) {
  const [openHelp, setOpenHelp] = useState(false)
  return (
    <section
      className={`rounded-2xl bg-[#191919] border p-5 md:p-6 space-y-4 shadow-lg ${
        accent ? 'border-[#F37021]/50' : 'border-[#333333]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#2A2A2A]">
        <div className="space-y-1 flex-1 min-w-[220px]">
          <div className="flex flex-wrap items-center gap-2.5">
            {step && (
              <span className="px-2.5 py-0.5 rounded-md bg-[#F37021]/15 border border-[#F37021]/40 text-[11px] font-extrabold text-[#F37021] uppercase tracking-wider">
                {step}
              </span>
            )}
            <h2 className="text-sm md:text-base font-bold text-white tracking-tight">{title}</h2>
            {help && (
              <button
                type="button"
                onClick={() => setOpenHelp((o) => !o)}
                aria-expanded={openHelp}
                title={`Dica: ${title}`}
                className={`w-5 h-5 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center transition shrink-0 ${
                  openHelp
                    ? 'bg-[#FFFFFF] text-[#111111] ring-2 ring-[#F37021]'
                    : 'bg-[#F37021] text-[#111111] hover:brightness-110'
                }`}
              >
                ?
              </button>
            )}
          </div>
          {subtitle && <p className="text-xs text-[#808080]">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      {openHelp && help && (
        <div className="p-4 rounded-xl bg-[#121212] border border-[#F37021]/45 text-xs text-[#F3F3F3] leading-relaxed space-y-2">
          <p>{help}</p>
          {onAskAi && (
            <button
              type="button"
              onClick={() => onAskAi(`Me explique como preencher o quadro "${title}" com exemplos práticos para minha empresa.`)}
              className="text-[#F37021] underline underline-offset-4 hover:text-white font-semibold transition"
            >
              Perguntar à IA
            </button>
          )}
        </div>
      )}

      {children}
    </section>
  )
}

export function StageHeader({
  code,
  tier,
  title,
  question,
  subtitle,
  stageHelp,
  onAskAi,
}: {
  code: string
  tier: string
  title: string
  question: string
  subtitle: string
  stageHelp?: string
  onAskAi?: (prompt: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mb-6 p-5 md:p-6 rounded-2xl bg-[#191919] border border-[#333333] border-l-4 border-l-[#F37021] shadow-lg">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="maxx-badge-orange">ETAPA {code}</span>
        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#333333] text-[#F3F3F3]">
          {tier}
        </span>
        <span className="text-xs font-medium text-[#808080] uppercase tracking-wider">
          · {question}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">{title}</h1>
        {stageHelp && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            title={`Como funciona a Etapa ${code}`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition ${
              open
                ? 'bg-[#FFFFFF] text-[#111111] ring-2 ring-[#F37021]'
                : 'bg-[#F37021] text-[#111111] hover:brightness-110'
            }`}
          >
            <span className="font-extrabold">?</span>
            <span className="hidden sm:inline">Como preencher esta etapa</span>
          </button>
        )}
      </div>
      <p className="text-sm text-[#808080] mt-1.5">{subtitle}</p>

      {open && stageHelp && (
        <div className="mt-4 p-4 rounded-xl bg-[#111111] border border-[#F37021]/45 text-xs text-[#F3F3F3] leading-relaxed space-y-2.5">
          <p>{stageHelp}</p>
          {onAskAi && (
            <button
              type="button"
              onClick={() => onAskAi(`Me guie passo a passo na Etapa ${code} (${title}) considerando os dados já preenchidos da minha empresa.`)}
              className="text-[#F37021] underline underline-offset-4 hover:text-white font-semibold transition"
            >
              Perguntar à IA
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function StageFooter({
  deliverable,
  feeds,
  ctaLabel = 'CONCLUIR E SEGUIR NA TRILHA',
  onComplete,
  saving,
  completed,
}: {
  deliverable: string
  feeds: string
  ctaLabel?: string
  onComplete: () => void
  saving?: boolean
  completed?: boolean
}) {
  return (
    <div className="mt-8 p-5 rounded-2xl bg-[#191919] border border-[#333333] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
      <div className="space-y-1 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#F37021] uppercase">Você sai com:</span>
          <span className="text-white font-medium">{deliverable}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#808080] uppercase">Alimenta:</span>
          <span className="text-[#F3F3F3]">{feeds}</span>
        </div>
        <p className="text-[#808080] italic pt-1">
          Campo vazio não trava o avanço — ele aparece como pendência auditável no Plano de 1 Página.
        </p>
      </div>
      <button
        type="button"
        disabled={saving}
        onClick={onComplete}
        className="maxx-btn-primary whitespace-nowrap"
      >
        {completed && <CheckCircle2 className="w-4 h-4" />}
        {ctaLabel}
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  )
}

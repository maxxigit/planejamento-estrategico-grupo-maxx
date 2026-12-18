import React, { useState, useEffect } from 'react'
import { Sparkles, X, Send, Cpu } from 'lucide-react'
import type { AiStatus } from '../types/plan'
import { api } from '../services/api'

export function AiDrawer({
  open,
  onClose,
  planId,
  aiStatus,
  initialPrompt,
  onClearInitialPrompt,
}: {
  open: boolean
  onClose: () => void
  planId: number
  aiStatus: AiStatus | null
  initialPrompt?: string
  onClearInitialPrompt: () => void
}) {
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string; source?: string }>>([
    {
      role: 'assistant',
      text: 'Olá! Sou a **Maxx IA**. Leio os números já preenchidos do seu plano e respondo conceitos financeiros na hora. Como posso ajudar?',
    },
  ])

  useEffect(() => {
    if (open && initialPrompt) {
      setQuestion(initialPrompt)
      onClearInitialPrompt()
    }
  }, [open, initialPrompt, onClearInitialPrompt])

  async function sendQuestion(textToSend?: string) {
    const q = (textToSend ?? question).trim()
    if (!q || loading) return
    setMessages((prev) => [...prev, { role: 'user', text: q }])
    setQuestion('')
    setLoading(true)
    try {
      const res = await api.askAi(planId, q)
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer, source: res.source }])
    } catch (err: any) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Erro: ${err.message}` }])
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#1B1B1B] border-l border-[#333333] shadow-2xl flex flex-col">
      <div className="p-4 bg-[#111111] border-b border-[#333333] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#F37021] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Maxx IA</h3>
            <p className="text-[11px] text-[#808080] flex items-center gap-1">
              <Cpu className="w-3 h-3 text-[#F37021]" />
              {aiStatus?.external_llm_enabled
                ? `Provedor: ${aiStatus.provider} (${aiStatus.model})`
                : 'Modo Determinístico Local (plugável via .env)'}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="text-[#808080] hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-3 bg-[#111111]/60 border-b border-[#333333] flex flex-wrap gap-1.5">
        {['O que é EBITDA e como calcula?', 'O que é ciclo financeiro?', 'Resuma os riscos do meu plano'].map((s) => (
          <button
            key={s}
            onClick={() => sendQuestion(s)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-[#333333] hover:bg-[#F37021] text-[#F3F3F3] transition"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-xl text-xs whitespace-pre-wrap leading-relaxed ${
              m.role === 'user'
                ? 'bg-[#F37021] text-white ml-8'
                : 'bg-[#111111] border border-[#333333] text-[#F3F3F3] mr-4'
            }`}
          >
            {m.text}
            {m.source && (
              <div className="mt-2 text-[10px] text-[#808080] uppercase">
                Fonte: {m.source}
              </div>
            )}
          </div>
        ))}
        {loading && <div className="text-xs text-[#808080] animate-pulse">Analisando seu plano...</div>}
      </div>

      <div className="p-3 bg-[#111111] border-t border-[#333333]">
        <div className="flex gap-2">
          <input
            className="maxx-input text-xs"
            placeholder="Pergunte sobre seu plano ou um conceito..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendQuestion()}
          />
          <button onClick={() => sendQuestion()} disabled={loading} className="maxx-btn-primary px-3.5">
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-[#808080] mt-2 text-center">
          Camada de IA plugável: suporta Ollama local (Linux), Gemini, OpenAI ou modo 100% offline.
        </p>
      </div>
    </div>
  )
}

import React, { useState } from 'react'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { api, setToken } from '../services/api'

export function AuthScreen({ onAuthenticated }: { onAuthenticated: (planId: number | null) => void }) {
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [companyName, setCompanyName] = useState('Grupo Maxx · Empresa 1')
  const [secondCompanyName, setSecondCompanyName] = useState('')
  const [planYear, setPlanYear] = useState(2027)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (tab === 'register') {
        if (password.length < 6) throw new Error('A senha deve ter no mínimo 6 caracteres.')
        if (password !== confirmPassword) throw new Error('As senhas não coincidem.')
        const res = await api.register({
          name,
          company_name: companyName,
          second_company_name: secondCompanyName,
          email,
          password,
          plan_year: planYear,
        })
        setToken(res.access_token)
        onAuthenticated(res.default_plan_id)
      } else {
        const res = await api.login({ email, password })
        setToken(res.access_token)
        onAuthenticated(res.default_plan_id)
      }
    } catch (err: any) {
      setError(err.message || 'Falha na autenticação.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#111111] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-[#F37021]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-[#F37021]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-[460px] bg-[#1B1B1B] border border-[#333333] rounded-2xl p-8 shadow-2xl relative z-10">
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#F37021] text-white font-extrabold text-2xl shadow-lg mb-3">
            M
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F37021]">
            GRUPO MAXX
          </p>
          <h1 className="text-2xl font-extrabold text-white mt-1 leading-tight">
            PLANEJAMENTO ESTRATÉGICO
          </h1>
          <p className="text-xs text-[#808080] mt-2">
            Do diagnóstico 360° ao plano de 1 página, orçamento, caixa e forecast mensal.
          </p>
        </div>

        <div className="grid grid-cols-2 bg-[#111111] p-1 rounded-xl border border-[#333333] mb-6">
          <button
            type="button"
            onClick={() => { setTab('login'); setError('') }}
            className={`py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg transition ${
              tab === 'login' ? 'bg-[#F37021] text-white' : 'text-[#808080] hover:text-white'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError('') }}
            className={`py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg transition ${
              tab === 'register' ? 'bg-[#F37021] text-white' : 'text-[#808080] hover:text-white'
            }`}
          >
            Primeiro Acesso
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Seu nome</label>
                <input
                  required
                  className="maxx-input"
                  placeholder="Ex.: Diretor Financeiro"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Empresa 1 do Grupo</label>
                  <input
                    required
                    className="maxx-input"
                    placeholder="Ex.: Grupo Maxx Unidade 1"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Ano do Plano</label>
                  <input
                    type="number"
                    required
                    min={2025}
                    max={2035}
                    className="maxx-input"
                    value={planYear}
                    onChange={(e) => setPlanYear(Number(e.target.value))}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Empresa 2 do Grupo (opcional)</label>
                <input
                  className="maxx-input"
                  placeholder="Ex.: Grupo Maxx Unidade 2 (ou adicione depois na Etapa 00)"
                  value={secondCompanyName}
                  onChange={(e) => setSecondCompanyName(e.target.value)}
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">E-mail corporativo</label>
            <input
              type="email"
              required
              className="maxx-input"
              placeholder="nome@grupomaxx.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">
              {tab === 'register' ? 'Crie uma senha (mín. 6 caracteres)' : 'Senha'}
            </label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                required
                className="maxx-input pr-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => !s)}
                className="absolute right-3 top-2.5 text-[#808080] hover:text-white"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {tab === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#F3F3F3] mb-1">Repita a senha</label>
              <input
                type={showPwd ? 'text' : 'password'}
                required
                className="maxx-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          <button type="submit" disabled={loading} className="maxx-btn-primary w-full mt-2">
            {loading ? 'Processando...' : tab === 'login' ? 'ENTRAR NO SISTEMA' : 'CRIAR CONTA E INICIAR'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#333333] flex items-center justify-center gap-2 text-[11px] text-[#808080]">
          <ShieldCheck className="w-4 h-4 text-[#F37021]" />
          <span>Servidor Próprio Grupo Maxx · Banco PostgreSQL Integrado ao Power BI</span>
        </div>
      </div>
    </div>
  )
}

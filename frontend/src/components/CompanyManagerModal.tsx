import React, { useState } from 'react'
import { X, Building2, Plus, Calendar } from 'lucide-react'
import type { CompanySummary } from '../types/plan'
import { api } from '../services/api'

export function CompanyManagerModal({
  companies,
  activePlanId,
  onSelectPlan,
  onRefresh,
  onClose,
}: {
  companies: CompanySummary[]
  activePlanId: number | null
  onSelectPlan: (planId: number) => void
  onRefresh: () => Promise<void>
  onClose: () => void
}) {
  const [newName, setNewName] = useState('')
  const [newCnpj, setNewCnpj] = useState('')
  const [newYear, setNewYear] = useState(2027)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleCreateCompany(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.createCompany({
        name: newName,
        cnpj: newCnpj,
        business_model: 'Serviços B2B',
        is_group_member: true,
        plan_year: newYear,
      })
      await onRefresh()
      onSelectPlan(res.plan_id)
      onClose()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleAddYear(companyId: number, year: number) {
    setError('')
    setLoading(true)
    try {
      const res = await api.createPlanYear({ company_id: companyId, plan_year: year })
      await onRefresh()
      onSelectPlan(res.plan_id)
      onClose()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#1B1B1B] border border-[#333333] rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#333333]">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#F37021]" />
            <h2 className="text-lg font-bold text-white">Empresas e Ciclos Anuais — Grupo Maxx</h2>
          </div>
          <button onClick={onClose} className="text-[#808080] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="space-y-3 mb-6">
          {companies.map((c) => {
            const nextYear = Math.max(...c.plans.map((p) => p.plan_year), 2026) + 1
            return (
              <div key={c.id} className="p-4 rounded-xl bg-[#111111] border border-[#333333]">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="font-bold text-white">{c.name}</h3>
                    {c.cnpj && <p className="text-xs text-[#808080]">CNPJ: {c.cnpj}</p>}
                  </div>
                  <button
                    disabled={loading}
                    onClick={() => handleAddYear(c.id, nextYear)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-[#333333] hover:bg-[#F37021] text-white font-semibold inline-flex items-center gap-1 transition"
                  >
                    <Calendar className="w-3.5 h-3.5" /> + Ciclo {nextYear}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {c.plans.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => { onSelectPlan(p.id); onClose() }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        p.id === activePlanId
                          ? 'bg-[#F37021] border-[#F37021] text-white'
                          : 'bg-[#1B1B1B] border-[#333333] text-[#F3F3F3] hover:border-[#F37021]'
                      }`}
                    >
                      Plano {p.plan_year} · {p.completed_count}/11 etapas
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <form onSubmit={handleCreateCompany} className="p-4 rounded-xl bg-[#111111] border border-[#F37021]/30 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#F37021] flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Adicionar Nova Empresa do Grupo
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              required
              className="maxx-input"
              placeholder="Nome da empresa / unidade"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <input
              className="maxx-input"
              placeholder="CNPJ (opcional)"
              value={newCnpj}
              onChange={(e) => setNewCnpj(e.target.value)}
            />
            <input
              type="number"
              className="maxx-input"
              min={2025}
              max={2035}
              value={newYear}
              onChange={(e) => setNewYear(Number(e.target.value))}
            />
          </div>
          <button type="submit" disabled={loading} className="maxx-btn-primary text-xs">
            Criar Empresa e Plano
          </button>
        </form>
      </div>
    </div>
  )
}

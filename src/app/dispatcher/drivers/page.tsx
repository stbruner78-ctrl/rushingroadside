'use client'

import { useEffect, useState } from 'react'
import { User, ChevronDown, ChevronRight, CheckCircle, XCircle, Clock, AlertTriangle, Eye, FileText, Search } from 'lucide-react'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  SUSPENDED: 'bg-gray-100 text-gray-600',
}

const DOC_LABELS: Record<string, string> = {
  DRIVERS_LICENSE: "Driver's License",
  VEHICLE_REGISTRATION: 'Vehicle Registration',
  PROOF_OF_INSURANCE: 'Proof of Insurance',
  BACKGROUND_CHECK_CONSENT: 'Background Check Consent',
  VEHICLE_PHOTO: 'Vehicle Photo',
}

const BG_STATUS_COLORS: Record<string, string> = {
  NOT_STARTED: 'bg-gray-100 text-gray-600',
  PENDING: 'bg-yellow-100 text-yellow-700',
  PASSED: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
}

function DocStatusIcon({ status }: { status: string }) {
  if (status === 'APPROVED') return <CheckCircle className="w-4 h-4 text-green-500" />
  if (status === 'REJECTED') return <XCircle className="w-4 h-4 text-red-500" />
  if (status === 'PENDING') return <Clock className="w-4 h-4 text-yellow-500" />
  return <AlertTriangle className="w-4 h-4 text-gray-300" />
}

export default function DispatcherDriversPage() {
  const [drivers, setDrivers] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [reviewNote, setReviewNote] = useState('')
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => { fetchDrivers() }, [])

  async function fetchDrivers() {
    const res = await fetch('/api/drivers')
    const data = await res.json()
    setDrivers(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  async function updateDriverStatus(driverId: string, status: string) {
    setUpdating(driverId)
    await fetch(`/api/drivers/${driverId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    await fetchDrivers()
    setUpdating(null)
  }

  async function updateBgCheck(driverId: string, bgStatus: string) {
    setUpdating(driverId)
    await fetch(`/api/drivers/${driverId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ backgroundCheckStatus: bgStatus }),
    })
    await fetchDrivers()
    setUpdating(null)
  }

  async function reviewDocument(docId: string, status: string) {
    setUpdating(docId)
    await fetch(`/api/documents/${docId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reviewNote: reviewNote || undefined }),
    })
    setReviewNote('')
    await fetchDrivers()
    setUpdating(null)
  }

  const filtered = drivers.filter(d => {
    if (filter !== 'ALL' && d.status !== filter) return false
    if (search) {
      const s = search.toLowerCase()
      return (d.name as string).toLowerCase().includes(s) ||
        (d.email as string).toLowerCase().includes(s)
    }
    return true
  })

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Driver Management</h1>
        <p className="text-gray-500 text-sm mt-1">{drivers.length} registered drivers</p>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input className="input pl-9" placeholder="Search drivers..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filter === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-16">
          <p className="text-gray-400">No drivers found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(driver => {
            const docs = (driver.documents as Record<string, unknown>[]) || []
            const profile = driver.driverProfile as Record<string, unknown> | null
            const bgStatus = profile?.backgroundCheckStatus as string || 'NOT_STARTED'
            const pendingDocs = docs.filter(d => d.status === 'PENDING')
            const isExpanded = expanded === (driver.id as string)

            return (
              <div key={driver.id as string} className="card p-0 overflow-hidden">
                {/* Driver header */}
                <div
                  className="flex items-center gap-4 p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setExpanded(isExpanded ? null : driver.id as string)}
                >
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-900">{driver.name as string}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[driver.status as string]}`}>
                        {driver.status as string}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">{driver.email as string} · {driver.phone as string}</p>
                    <p className="text-xs text-gray-400">
                      Joined {new Date(driver.createdAt as string).toLocaleDateString()}
                      {pendingDocs.length > 0 && (
                        <span className="ml-2 text-yellow-600 font-medium">{pendingDocs.length} doc{pendingDocs.length > 1 ? 's' : ''} pending review</span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-gray-100 p-4 space-y-5">
                    {/* Account actions */}
                    <div className="flex flex-wrap gap-2">
                      {driver.status === 'PENDING' && (
                        <>
                          <button onClick={() => updateDriverStatus(driver.id as string, 'APPROVED')}
                            disabled={updating === driver.id as string}
                            className="btn-success text-xs py-1.5 px-3">
                            <CheckCircle className="w-3.5 h-3.5" /> Approve Driver
                          </button>
                          <button onClick={() => updateDriverStatus(driver.id as string, 'REJECTED')}
                            disabled={updating === driver.id as string}
                            className="btn-danger text-xs py-1.5 px-3">
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </>
                      )}
                      {driver.status === 'APPROVED' && (
                        <button onClick={() => updateDriverStatus(driver.id as string, 'SUSPENDED')}
                          disabled={updating === driver.id as string}
                          className="btn-secondary text-xs py-1.5 px-3 border-orange-300 text-orange-600 hover:bg-orange-50">
                          Suspend Driver
                        </button>
                      )}
                      {(driver.status === 'REJECTED' || driver.status === 'SUSPENDED') && (
                        <button onClick={() => updateDriverStatus(driver.id as string, 'APPROVED')}
                          disabled={updating === driver.id as string}
                          className="btn-success text-xs py-1.5 px-3">
                          Re-Activate
                        </button>
                      )}
                    </div>

                    {/* Background check */}
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <FileText className="w-4 h-4" /> Background Check
                      </h4>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${BG_STATUS_COLORS[bgStatus]}`}>
                          {bgStatus.replace('_', ' ')}
                        </span>
                        <div className="flex gap-2">
                          {['NOT_STARTED', 'PENDING', 'PASSED', 'FAILED'].map(s => (
                            <button key={s} onClick={() => updateBgCheck(driver.id as string, s)}
                              disabled={bgStatus === s || !!updating}
                              className={`text-xs px-2 py-1 rounded border transition-colors disabled:opacity-40
                                ${s === 'PASSED' ? 'border-green-300 text-green-600 hover:bg-green-50' :
                                  s === 'FAILED' ? 'border-red-300 text-red-600 hover:bg-red-50' :
                                  s === 'PENDING' ? 'border-yellow-300 text-yellow-600 hover:bg-yellow-50' :
                                  'border-gray-300 text-gray-600 hover:bg-gray-50'}`}>
                              {s.replace('_', ' ')}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Documents */}
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4" /> Documents ({docs.length} uploaded)
                      </h4>
                      {docs.length === 0 ? (
                        <p className="text-sm text-gray-400">No documents uploaded yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {docs.map(doc => (
                            <div key={doc.id as string} className={`rounded-lg border p-3 ${
                              doc.status === 'APPROVED' ? 'border-green-200 bg-green-50' :
                              doc.status === 'REJECTED' ? 'border-red-200 bg-red-50' :
                              'border-yellow-200 bg-yellow-50'
                            }`}>
                              <div className="flex items-center gap-3">
                                <DocStatusIcon status={doc.status as string} />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-gray-800">
                                    {DOC_LABELS[doc.type as string] || doc.label as string}
                                  </p>
                                  <p className="text-xs text-gray-500 truncate">{doc.fileName as string}</p>
                                  {!!doc.reviewNote && (
                                    <p className="text-xs text-gray-600 mt-0.5">Note: {doc.reviewNote as string}</p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <a href={doc.fileUrl as string} target="_blank" rel="noreferrer"
                                    className="text-xs btn-secondary py-1 px-2">
                                    <Eye className="w-3 h-3" /> View
                                  </a>
                                  {doc.status !== 'APPROVED' && (
                                    <button onClick={() => reviewDocument(doc.id as string, 'APPROVED')}
                                      disabled={!!updating}
                                      className="text-xs px-2 py-1 rounded border border-green-300 text-green-600 hover:bg-green-50 disabled:opacity-50">
                                      Approve
                                    </button>
                                  )}
                                  {doc.status !== 'REJECTED' && (
                                    <button onClick={() => reviewDocument(doc.id as string, 'REJECTED')}
                                      disabled={!!updating}
                                      className="text-xs px-2 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50">
                                      Reject
                                    </button>
                                  )}
                                </div>
                              </div>
                              {doc.status === 'PENDING' && (
                                <div className="mt-2 flex gap-2">
                                  <input
                                    className="input text-xs py-1 flex-1"
                                    placeholder="Optional review note..."
                                    value={reviewNote}
                                    onChange={e => setReviewNote(e.target.value)}
                                  />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

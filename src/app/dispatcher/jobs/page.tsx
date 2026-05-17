'use client'

import { useEffect, useState } from 'react'
import { Plus, X, Search, Phone, MapPin, Car, User } from 'lucide-react'

const SERVICE_TYPES = ['TOWING', 'JUMP_START', 'TIRE_CHANGE', 'FUEL_DELIVERY', 'LOCKOUT', 'WINCH_OUT', 'ACCIDENT_RECOVERY', 'OTHER']
const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT']
const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY']

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-700',
  ASSIGNED: 'bg-blue-100 text-blue-700',
  EN_ROUTE: 'bg-purple-100 text-purple-700',
  ON_SCENE: 'bg-orange-100 text-orange-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
}

const PRIORITY_COLORS: Record<string, string> = {
  LOW: 'text-gray-500',
  NORMAL: 'text-gray-700',
  HIGH: 'text-orange-600',
  URGENT: 'text-red-600 font-bold',
}

const emptyForm = {
  serviceType: 'TOWING', priority: 'NORMAL',
  customerName: '', customerPhone: '', customerEmail: '',
  pickupAddress: '', pickupCity: '', pickupState: 'TX', pickupZip: '',
  dropoffAddress: '', dropoffCity: '', dropoffState: 'TX', dropoffZip: '',
  vehicleMake: '', vehicleModel: '', vehicleYear: '', vehicleColor: '', vehiclePlate: '',
  notes: '',
}

export default function DispatcherJobsPage() {
  const [jobs, setJobs] = useState<Record<string, unknown>[]>([])
  const [drivers, setDrivers] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [assignJob, setAssignJob] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    const [j, d] = await Promise.all([
      fetch('/api/jobs').then(r => r.json()),
      fetch('/api/drivers?status=APPROVED').then(r => r.json()),
    ])
    setJobs(Array.isArray(j) ? j : [])
    setDrivers(Array.isArray(d) ? d : [])
    setLoading(false)
  }

  function upd(k: string, v: string) { setForm(p => ({ ...p, [k]: v })) }

  async function createJob(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Failed to create job'); setSubmitting(false); return }
    setShowCreate(false)
    setForm(emptyForm)
    await fetchAll()
    setSubmitting(false)
  }

  async function assignDriver(jobId: string, driverId: string | null) {
    await fetch(`/api/jobs/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignedToId: driverId }),
    })
    setAssignJob(null)
    await fetchAll()
  }

  async function cancelJob(jobId: string) {
    if (!confirm('Cancel this job?')) return
    await fetch(`/api/jobs/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'CANCELLED' }),
    })
    await fetchAll()
  }

  const filtered = jobs.filter(j => {
    if (filter !== 'ALL' && j.status !== filter) return false
    if (search) {
      const s = search.toLowerCase()
      return (j.jobNumber as string).toLowerCase().includes(s) ||
        (j.customerName as string).toLowerCase().includes(s) ||
        (j.serviceType as string).toLowerCase().includes(s)
    }
    return true
  })

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
          <p className="text-gray-500 text-sm">{jobs.length} total jobs</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> New Job
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input className="input pl-9" placeholder="Search jobs..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1 flex-wrap">
          {['ALL', 'PENDING', 'ASSIGNED', 'EN_ROUTE', 'ON_SCENE', 'COMPLETED', 'CANCELLED'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filter === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'}`}>
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Jobs table */}
      {filtered.length === 0 ? (
        <div className="card text-center py-16">
          <p className="text-gray-400">No jobs found. Create your first job to get started.</p>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr className="text-xs text-gray-500 uppercase">
                  <th className="text-left px-4 py-3">Job #</th>
                  <th className="text-left px-4 py-3">Service / Priority</th>
                  <th className="text-left px-4 py-3">Customer</th>
                  <th className="text-left px-4 py-3">Location</th>
                  <th className="text-left px-4 py-3">Driver</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(job => (
                  <tr key={job.id as string} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-medium">{job.jobNumber as string}</td>
                    <td className="px-4 py-3">
                      <p>{(job.serviceType as string).replace('_', ' ')}</p>
                      <p className={`text-xs ${PRIORITY_COLORS[job.priority as string]}`}>{job.priority as string}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{job.customerName as string}</p>
                      <p className="text-gray-500 text-xs">{job.customerPhone as string}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-gray-700">{job.pickupAddress as string}</p>
                      <p className="text-xs text-gray-500">{job.pickupCity as string}, {job.pickupState as string}</p>
                    </td>
                    <td className="px-4 py-3">
                      {job.assignedTo
                        ? <span className="font-medium">{(job.assignedTo as Record<string, unknown>).name as string}</span>
                        : <span className="text-yellow-600 text-xs">Unassigned</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[job.status as string]}`}>
                        {(job.status as string).replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {!['COMPLETED', 'CANCELLED'].includes(job.status as string) && (
                          <button onClick={() => setAssignJob(job)}
                            className="text-xs px-2 py-1 rounded border border-blue-300 text-blue-600 hover:bg-blue-50">
                            {job.assignedTo ? 'Reassign' : 'Assign'}
                          </button>
                        )}
                        {job.status === 'PENDING' && (
                          <button onClick={() => cancelJob(job.id as string)}
                            className="text-xs px-2 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50">
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Job Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-4">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-lg font-semibold">Create New Job</h2>
              <button onClick={() => { setShowCreate(false); setError('') }}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <form onSubmit={createJob} className="p-6 space-y-6">
              {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">{error}</div>}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Service Type *</label>
                  <select className="input" value={form.serviceType} onChange={e => upd('serviceType', e.target.value)}>
                    {SERVICE_TYPES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select className="input" value={form.priority} onChange={e => upd('priority', e.target.value)}>
                    {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2"><Phone className="w-4 h-4" /> Customer Info</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="label">Customer Name *</label>
                    <input className="input" value={form.customerName} onChange={e => upd('customerName', e.target.value)} required />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="label">Customer Phone *</label>
                    <input className="input" type="tel" value={form.customerPhone} onChange={e => upd('customerPhone', e.target.value)} required />
                  </div>
                  <div className="col-span-2">
                    <label className="label">Customer Email</label>
                    <input className="input" type="email" value={form.customerEmail} onChange={e => upd('customerEmail', e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2"><MapPin className="w-4 h-4" /> Pickup Location</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="label">Street Address *</label>
                    <input className="input" value={form.pickupAddress} onChange={e => upd('pickupAddress', e.target.value)} required />
                  </div>
                  <div>
                    <label className="label">City *</label>
                    <input className="input" value={form.pickupCity} onChange={e => upd('pickupCity', e.target.value)} required />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label">State</label>
                      <select className="input" value={form.pickupState} onChange={e => upd('pickupState', e.target.value)}>
                        {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">ZIP</label>
                      <input className="input" value={form.pickupZip} onChange={e => upd('pickupZip', e.target.value)} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2"><MapPin className="w-4 h-4 text-green-500" /> Drop-off Location <span className="text-gray-400 font-normal text-xs">(for towing)</span></p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="label">Street Address</label>
                    <input className="input" value={form.dropoffAddress} onChange={e => upd('dropoffAddress', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">City</label>
                    <input className="input" value={form.dropoffCity} onChange={e => upd('dropoffCity', e.target.value)} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label">State</label>
                      <select className="input" value={form.dropoffState} onChange={e => upd('dropoffState', e.target.value)}>
                        {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label">ZIP</label>
                      <input className="input" value={form.dropoffZip} onChange={e => upd('dropoffZip', e.target.value)} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2"><Car className="w-4 h-4" /> Vehicle Info</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Year</label>
                    <input className="input" placeholder="2020" value={form.vehicleYear} onChange={e => upd('vehicleYear', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Color</label>
                    <input className="input" placeholder="Silver" value={form.vehicleColor} onChange={e => upd('vehicleColor', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Make</label>
                    <input className="input" placeholder="Toyota" value={form.vehicleMake} onChange={e => upd('vehicleMake', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Model</label>
                    <input className="input" placeholder="Camry" value={form.vehicleModel} onChange={e => upd('vehicleModel', e.target.value)} />
                  </div>
                  <div className="col-span-2">
                    <label className="label">License Plate</label>
                    <input className="input" placeholder="ABC-1234" value={form.vehiclePlate} onChange={e => upd('vehiclePlate', e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <label className="label">Notes</label>
                <textarea className="input resize-none" rows={3} value={form.notes} onChange={e => upd('notes', e.target.value)} placeholder="Special instructions, gate codes, etc." />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowCreate(false); setError('') }} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">{submitting ? 'Creating...' : 'Create Job'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Driver Modal */}
      {assignJob && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-lg font-semibold">Assign Driver</h2>
              <button onClick={() => setAssignJob(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-6">
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium">{assignJob.jobNumber as string} · {(assignJob.serviceType as string).replace('_', ' ')}</p>
                <p className="text-xs text-gray-500">{assignJob.customerName as string} · {assignJob.pickupAddress as string}</p>
              </div>

              {drivers.length === 0 ? (
                <p className="text-center text-gray-400 py-4">No approved drivers available.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {drivers.map(driver => (
                    <button key={driver.id as string} onClick={() => assignDriver(assignJob.id as string, driver.id as string)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-colors hover:border-blue-300 hover:bg-blue-50 text-left
                        ${(assignJob.assignedTo as Record<string, unknown>)?.id === driver.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                      <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <User className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{driver.name as string}</p>
                        <p className="text-xs text-gray-500">{driver.phone as string}</p>
                      </div>
                      {(assignJob.assignedTo as Record<string, unknown>)?.id === driver.id && (
                        <span className="ml-auto text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Current</span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {!!assignJob.assignedTo && (
                <button onClick={() => assignDriver(assignJob.id as string, null)}
                  className="btn-danger w-full mt-3 justify-center">
                  Unassign Driver
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { MapPin, Phone, Car, Clock, CheckCircle, Navigation, Wrench } from 'lucide-react'

const STATUS_FLOW: Record<string, { next: string; label: string; cls: string } | null> = {
  ASSIGNED: { next: 'EN_ROUTE', label: 'Start — Go En Route', cls: 'btn-primary' },
  EN_ROUTE: { next: 'ON_SCENE', label: 'Arrived On Scene', cls: 'btn-primary' },
  ON_SCENE: { next: 'COMPLETED', label: 'Mark Completed', cls: 'btn-success' },
  COMPLETED: null,
  CANCELLED: null,
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-700',
  ASSIGNED: 'bg-blue-100 text-blue-700',
  EN_ROUTE: 'bg-purple-100 text-purple-700',
  ON_SCENE: 'bg-orange-100 text-orange-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
}

const SERVICE_ICONS: Record<string, string> = {
  TOWING: '🚗',
  JUMP_START: '⚡',
  TIRE_CHANGE: '🔧',
  FUEL_DELIVERY: '⛽',
  LOCKOUT: '🔑',
  WINCH_OUT: '🪝',
  ACCIDENT_RECOVERY: '🚨',
  OTHER: '🛠️',
}

export default function DriverJobsPage() {
  const [jobs, setJobs] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [filter, setFilter] = useState('ACTIVE')

  useEffect(() => { fetchJobs() }, [])

  async function fetchJobs() {
    const res = await fetch('/api/jobs')
    const data = await res.json()
    setJobs(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  async function updateStatus(jobId: string, status: string) {
    setUpdating(jobId)
    await fetch(`/api/jobs/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, message: `Driver updated status to ${status}` }),
    })
    await fetchJobs()
    setUpdating(null)
  }

  const filtered = filter === 'ACTIVE'
    ? jobs.filter(j => !['COMPLETED', 'CANCELLED'].includes(j.status as string))
    : filter === 'COMPLETED'
    ? jobs.filter(j => j.status === 'COMPLETED')
    : jobs

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Jobs</h1>
        <p className="text-gray-500 text-sm mt-1">Jobs assigned to you</p>
      </div>

      <div className="flex gap-2">
        {['ACTIVE', 'COMPLETED', 'ALL'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === f ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'}`}>
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-16">
          <Wrench className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No jobs found</p>
          <p className="text-gray-400 text-sm">Jobs assigned to you will appear here</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(job => {
            const next = STATUS_FLOW[job.status as string]
            return (
              <div key={job.id as string} className="card space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{SERVICE_ICONS[job.serviceType as string] || '🛠️'}</span>
                      <span className="font-bold text-gray-900">{job.jobNumber as string}</span>
                    </div>
                    <p className="text-sm text-gray-500 mt-0.5">{(job.serviceType as string).replace('_', ' ')}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[job.status as string]}`}>
                      {(job.status as string).replace('_', ' ')}
                    </span>
                    {job.priority !== 'NORMAL' && (
                      <p className={`text-xs font-medium mt-1 ${job.priority === 'URGENT' ? 'text-red-600' : job.priority === 'HIGH' ? 'text-orange-600' : 'text-gray-500'}`}>
                        {job.priority as string}
                      </p>
                    )}
                  </div>
                </div>

                {/* Customer */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-400">Customer</p>
                      <p className="font-medium text-gray-800">{job.customerName as string}</p>
                      <a href={`tel:${job.customerPhone as string}`} className="text-blue-600 hover:underline">
                        {job.customerPhone as string}
                      </a>
                    </div>
                  </div>
                  {!!(job.vehicleMake || job.vehicleModel) && (
                    <div className="flex items-center gap-2 text-sm">
                      <Car className="w-4 h-4 text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-400">Vehicle</p>
                        <p className="font-medium text-gray-800">
                          {[job.vehicleYear, job.vehicleMake, job.vehicleModel].filter(Boolean).join(' ')}
                        </p>
                        {!!job.vehicleColor && <p className="text-gray-500 text-xs">{job.vehicleColor as string}</p>}
                      </div>
                    </div>
                  )}
                </div>

                {/* Location */}
                <div className="rounded-lg bg-gray-50 p-3 space-y-2">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Pickup</p>
                      <p className="text-sm text-gray-800">{job.pickupAddress as string}</p>
                      <p className="text-sm text-gray-600">{job.pickupCity as string}, {job.pickupState as string} {job.pickupZip as string}</p>
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(`${job.pickupAddress}, ${job.pickupCity}, ${job.pickupState}`)}`}
                        target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-1"
                      >
                        <Navigation className="w-3 h-3" /> Navigate
                      </a>
                    </div>
                  </div>
                  {!!job.dropoffAddress && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Drop-off</p>
                        <p className="text-sm text-gray-800">{job.dropoffAddress as string}</p>
                        <p className="text-sm text-gray-600">{job.dropoffCity as string}, {job.dropoffState as string}</p>
                      </div>
                    </div>
                  )}
                </div>

                {!!job.notes && (
                  <div className="text-sm text-gray-600 bg-yellow-50 border border-yellow-100 rounded-lg p-3">
                    <span className="font-medium">Notes: </span>{job.notes as string}
                  </div>
                )}

                {/* Time info */}
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <Clock className="w-3 h-3" />
                  Assigned {new Date(job.assignedAt as string || job.createdAt as string).toLocaleString()}
                </div>

                {/* Action button */}
                {next && (
                  <button
                    onClick={() => updateStatus(job.id as string, next.next)}
                    disabled={updating === job.id as string}
                    className={`${next.cls} w-full justify-center py-2.5`}
                  >
                    {updating === job.id as string ? 'Updating...' : next.label}
                  </button>
                )}

                {job.status === 'COMPLETED' && (
                  <div className="flex items-center gap-2 justify-center text-green-600 text-sm font-medium">
                    <CheckCircle className="w-4 h-4" /> Job completed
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

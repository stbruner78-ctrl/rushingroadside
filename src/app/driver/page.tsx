'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle, Clock, XCircle, AlertTriangle, FileText, Truck, ArrowRight, Upload } from 'lucide-react'

const REQUIRED_DOCS = [
  { type: 'DRIVERS_LICENSE', label: "Driver's License" },
  { type: 'VEHICLE_REGISTRATION', label: 'Vehicle Registration' },
  { type: 'PROOF_OF_INSURANCE', label: 'Proof of Insurance' },
  { type: 'BACKGROUND_CHECK_CONSENT', label: 'Background Check Consent' },
  { type: 'VEHICLE_PHOTO', label: 'Vehicle Photo' },
]

function statusBadge(status: string) {
  const map: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    APPROVED: 'bg-green-100 text-green-800',
    REJECTED: 'bg-red-100 text-red-800',
    SUSPENDED: 'bg-gray-100 text-gray-800',
  }
  return map[status] || 'bg-gray-100 text-gray-800'
}

function jobStatusBadge(status: string) {
  const map: Record<string, string> = {
    ASSIGNED: 'bg-blue-100 text-blue-800',
    EN_ROUTE: 'bg-purple-100 text-purple-800',
    ON_SCENE: 'bg-orange-100 text-orange-800',
    COMPLETED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-gray-100 text-gray-800',
  }
  return map[status] || 'bg-gray-100 text-gray-800'
}

export default function DriverDashboard() {
  const [user, setUser] = useState<Record<string, unknown> | null>(null)
  const [jobs, setJobs] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/auth/me').then(r => r.json()),
      fetch('/api/jobs').then(r => r.json()),
    ]).then(([u, j]) => {
      setUser(u)
      setJobs(Array.isArray(j) ? j : [])
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>

  const docs = (user?.documents as Record<string, unknown>[]) || []
  const docsByType = Object.fromEntries(docs.map(d => [d.type, d]))
  const approvedCount = REQUIRED_DOCS.filter(r => (docsByType[r.type] as Record<string, unknown>)?.status === 'APPROVED').length
  const bgCheck = (user?.driverProfile as Record<string, unknown>)?.backgroundCheckStatus || 'NOT_STARTED'
  const activeJobs = jobs.filter((j: Record<string, unknown>) => !['COMPLETED', 'CANCELLED'].includes(j.status as string))

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.name as string}</h1>
        <p className="text-gray-500 text-sm mt-1">Here&apos;s your account status and active jobs</p>
      </div>

      {/* Account status */}
      <div className={`rounded-xl p-5 border-2 ${
        user?.status === 'APPROVED' ? 'bg-green-50 border-green-200' :
        user?.status === 'REJECTED' ? 'bg-red-50 border-red-200' :
        'bg-yellow-50 border-yellow-200'
      }`}>
        <div className="flex items-center gap-3">
          {user?.status === 'APPROVED' ? <CheckCircle className="w-7 h-7 text-green-600" /> :
           user?.status === 'REJECTED' ? <XCircle className="w-7 h-7 text-red-600" /> :
           <Clock className="w-7 h-7 text-yellow-600" />}
          <div>
            <p className="font-semibold text-gray-900">
              Account status: <span className={`px-2 py-0.5 rounded-full text-sm font-medium ${statusBadge(user?.status as string)}`}>{user?.status as string}</span>
            </p>
            <p className="text-sm text-gray-600 mt-0.5">
              {user?.status === 'APPROVED' ? 'You are approved to receive job assignments.' :
               user?.status === 'REJECTED' ? 'Your application was not approved. Please contact support.' :
               'Your account is pending review. Upload all required documents to get approved.'}
            </p>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card text-center">
          <p className="text-3xl font-bold text-blue-600">{approvedCount}/{REQUIRED_DOCS.length}</p>
          <p className="text-sm text-gray-500 mt-1">Docs Approved</p>
        </div>
        <div className="card text-center">
          <p className={`text-3xl font-bold ${bgCheck === 'PASSED' ? 'text-green-600' : bgCheck === 'FAILED' ? 'text-red-600' : 'text-yellow-600'}`}>
            {bgCheck === 'PASSED' ? '✓' : bgCheck === 'FAILED' ? '✗' : '—'}
          </p>
          <p className="text-sm text-gray-500 mt-1">Background Check</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-blue-600">{activeJobs.length}</p>
          <p className="text-sm text-gray-500 mt-1">Active Jobs</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-bold text-gray-600">{jobs.filter((j: Record<string, unknown>) => j.status === 'COMPLETED').length}</p>
          <p className="text-sm text-gray-500 mt-1">Completed</p>
        </div>
      </div>

      {/* Document checklist */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><FileText className="w-5 h-5 text-blue-600" /> Document Checklist</h2>
          <Link href="/driver/documents" className="text-sm text-blue-600 font-medium hover:underline flex items-center gap-1">
            Manage <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="space-y-2">
          {REQUIRED_DOCS.map(({ type, label }) => {
            const doc = docsByType[type] as Record<string, unknown> | undefined
            return (
              <div key={type} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-2">
                  {doc?.status === 'APPROVED' ? <CheckCircle className="w-4 h-4 text-green-500" /> :
                   doc?.status === 'REJECTED' ? <XCircle className="w-4 h-4 text-red-500" /> :
                   doc?.status === 'PENDING' ? <Clock className="w-4 h-4 text-yellow-500" /> :
                   <AlertTriangle className="w-4 h-4 text-gray-300" />}
                  <span className="text-sm text-gray-700">{label}</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  doc?.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                  doc?.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                  doc?.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-gray-100 text-gray-500'
                }`}>
                  {doc ? (doc.status as string) : 'Not uploaded'}
                </span>
              </div>
            )
          })}
        </div>
        {approvedCount < REQUIRED_DOCS.length && (
          <Link href="/driver/documents" className="btn-primary mt-4 w-full justify-center">
            <Upload className="w-4 h-4" /> Upload Documents
          </Link>
        )}
      </div>

      {/* Active jobs */}
      {activeJobs.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2"><Truck className="w-5 h-5 text-blue-600" /> Active Jobs</h2>
            <Link href="/driver/jobs" className="text-sm text-blue-600 font-medium hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {activeJobs.slice(0, 3).map((job: Record<string, unknown>) => (
              <div key={job.id as string} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{job.jobNumber as string}</p>
                  <p className="text-xs text-gray-500">{job.customerName as string} · {job.serviceType as string}</p>
                  <p className="text-xs text-gray-500">{job.pickupAddress as string}, {job.pickupCity as string}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${jobStatusBadge(job.status as string)}`}>
                  {(job.status as string).replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

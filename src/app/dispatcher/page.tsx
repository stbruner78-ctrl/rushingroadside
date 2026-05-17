'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ClipboardList, Users, Clock, CheckCircle, AlertTriangle, TrendingUp, ArrowRight } from 'lucide-react'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-700',
  ASSIGNED: 'bg-blue-100 text-blue-700',
  EN_ROUTE: 'bg-purple-100 text-purple-700',
  ON_SCENE: 'bg-orange-100 text-orange-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
}

export default function DispatcherDashboard() {
  const [jobs, setJobs] = useState<Record<string, unknown>[]>([])
  const [drivers, setDrivers] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/jobs').then(r => r.json()),
      fetch('/api/drivers').then(r => r.json()),
    ]).then(([j, d]) => {
      setJobs(Array.isArray(j) ? j : [])
      setDrivers(Array.isArray(d) ? d : [])
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>

  const stats = {
    pending: jobs.filter(j => j.status === 'PENDING').length,
    active: jobs.filter(j => ['ASSIGNED', 'EN_ROUTE', 'ON_SCENE'].includes(j.status as string)).length,
    completedToday: jobs.filter(j => {
      if (j.status !== 'COMPLETED') return false
      const d = new Date(j.completedAt as string || j.updatedAt as string)
      const today = new Date()
      return d.toDateString() === today.toDateString()
    }).length,
    pendingDrivers: drivers.filter(d => d.status === 'PENDING').length,
    approvedDrivers: drivers.filter(d => d.status === 'APPROVED').length,
  }

  const recentJobs = jobs.slice(0, 8)

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dispatch Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="card text-center col-span-1">
          <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-2">
            <Clock className="w-5 h-5 text-yellow-600" />
          </div>
          <p className="text-3xl font-bold text-yellow-600">{stats.pending}</p>
          <p className="text-sm text-gray-500 mt-1">Pending</p>
        </div>
        <div className="card text-center col-span-1">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-3xl font-bold text-blue-600">{stats.active}</p>
          <p className="text-sm text-gray-500 mt-1">Active Jobs</p>
        </div>
        <div className="card text-center col-span-1">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-green-600">{stats.completedToday}</p>
          <p className="text-sm text-gray-500 mt-1">Done Today</p>
        </div>
        <div className="card text-center col-span-1">
          <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-2">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
          </div>
          <p className="text-3xl font-bold text-orange-600">{stats.pendingDrivers}</p>
          <p className="text-sm text-gray-500 mt-1">Pending Drivers</p>
        </div>
        <div className="card text-center col-span-1">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-2">
            <Users className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-3xl font-bold text-green-600">{stats.approvedDrivers}</p>
          <p className="text-sm text-gray-500 mt-1">Active Drivers</p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link href="/dispatcher/jobs" className="card hover:shadow-md transition-shadow flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
            <ClipboardList className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-gray-900">Manage Jobs</p>
            <p className="text-sm text-gray-500">Create & dispatch jobs to drivers</p>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400" />
        </Link>
        <Link href="/dispatcher/drivers" className="card hover:shadow-md transition-shadow flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
            <Users className="w-6 h-6 text-green-600" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-gray-900">Driver Approvals</p>
            <p className="text-sm text-gray-500">{stats.pendingDrivers} driver{stats.pendingDrivers !== 1 ? 's' : ''} awaiting review</p>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400" />
        </Link>
      </div>

      {/* Recent jobs */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Jobs</h2>
          <Link href="/dispatcher/jobs" className="text-sm text-blue-600 font-medium hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {recentJobs.length === 0 ? (
          <p className="text-center text-gray-400 py-8">No jobs yet. Create your first job.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 uppercase border-b border-gray-100">
                  <th className="text-left py-2 pr-4">Job #</th>
                  <th className="text-left py-2 pr-4">Service</th>
                  <th className="text-left py-2 pr-4">Customer</th>
                  <th className="text-left py-2 pr-4">Driver</th>
                  <th className="text-left py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentJobs.map(job => (
                  <tr key={job.id as string} className="hover:bg-gray-50">
                    <td className="py-2.5 pr-4 font-mono text-xs">{job.jobNumber as string}</td>
                    <td className="py-2.5 pr-4">{(job.serviceType as string).replace('_', ' ')}</td>
                    <td className="py-2.5 pr-4">{job.customerName as string}</td>
                    <td className="py-2.5 pr-4 text-gray-500">
                      {job.assignedTo ? (job.assignedTo as Record<string, unknown>).name as string : <span className="text-yellow-600">Unassigned</span>}
                    </td>
                    <td className="py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[job.status as string]}`}>
                        {(job.status as string).replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

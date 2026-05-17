'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Truck, AlertCircle, CheckCircle } from 'lucide-react'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function update(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone, password: form.password }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Registration failed'); return }
      router.push('/driver')
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-blue-600 p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/10 backdrop-blur mb-4">
            <Truck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">Join Our Team</h1>
          <p className="text-blue-200 mt-1">Apply as a Rushing Roadside driver</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex items-start gap-3 rounded-lg bg-blue-50 border border-blue-200 p-4 mb-6">
            <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Application Process</p>
              <p>After registering, you&apos;ll need to upload required documents and complete a background check before you can be approved to service customers.</p>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 p-3 mb-4 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Full Name</label>
                <input className="input" placeholder="John Smith" value={form.name}
                  onChange={e => update('name', e.target.value)} required />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="label">Email address</label>
                <input type="email" className="input" placeholder="you@example.com" value={form.email}
                  onChange={e => update('email', e.target.value)} required />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="label">Phone number</label>
                <input type="tel" className="input" placeholder="(555) 000-0000" value={form.phone}
                  onChange={e => update('phone', e.target.value)} required />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="label">Password</label>
                <input type="password" className="input" placeholder="Min. 8 characters" value={form.password}
                  onChange={e => update('password', e.target.value)} required />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="label">Confirm Password</label>
                <input type="password" className="input" placeholder="Repeat password" value={form.confirm}
                  onChange={e => update('confirm', e.target.value)} required />
              </div>
            </div>

            <button type="submit" className="btn-primary w-full py-2.5 mt-2" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Driver Account'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            Already have an account?{' '}
            <Link href="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

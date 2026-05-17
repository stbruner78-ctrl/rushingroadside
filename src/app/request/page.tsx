'use client'

import { useState } from 'react'

const SERVICE_TYPES = [
  'TOWING',
  'JUMP_START',
  'FLAT_TIRE',
  'LOCKOUT',
  'FUEL_DELIVERY',
  'WINCH_OUT',
  'OTHER',
]

const SERVICE_LABELS: Record<string, string> = {
  TOWING: 'Towing',
  JUMP_START: 'Jump Start',
  FLAT_TIRE: 'Flat Tire',
  LOCKOUT: 'Lockout',
  FUEL_DELIVERY: 'Fuel Delivery',
  WINCH_OUT: 'Winch Out',
  OTHER: 'Other',
}

export default function RequestPage() {
  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    serviceType: '',
    pickupAddress: '',
    pickupCity: '',
    pickupState: '',
    pickupZip: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    vehicleColor: '',
    vehiclePlate: '',
    notes: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState<string | null>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to submit request')
      } else {
        setSubmitted(data.jobNumber)
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="card text-center py-12">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Request Received!</h2>
        <p className="text-gray-600 mb-4">
          Your service request has been submitted. A dispatcher will contact you shortly.
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-6 py-4 inline-block">
          <p className="text-sm text-blue-600 font-medium">Your Job Number</p>
          <p className="text-2xl font-bold text-blue-700">{submitted}</p>
        </div>
        <p className="text-sm text-gray-500 mt-6">
          Save this number to track your service request status.
        </p>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Request Roadside Assistance</h2>
        <p className="text-gray-500 mt-1">Fill out the form below and we&apos;ll dispatch a driver to you as soon as possible.</p>
      </div>

      {!!error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-6 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Your Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <input className="input" name="customerName" value={form.customerName} onChange={handleChange} required placeholder="John Smith" />
            </div>
            <div>
              <label className="label">Phone Number *</label>
              <input className="input" name="customerPhone" type="tel" value={form.customerPhone} onChange={handleChange} required placeholder="(555) 000-0000" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Email Address</label>
              <input className="input" name="customerEmail" type="email" value={form.customerEmail} onChange={handleChange} placeholder="john@example.com" />
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Service Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Service Needed *</label>
              <select className="input" name="serviceType" value={form.serviceType} onChange={handleChange} required>
                <option value="">Select a service...</option>
                {SERVICE_TYPES.map(t => (
                  <option key={t} value={t}>{SERVICE_LABELS[t]}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Street Address *</label>
              <input className="input" name="pickupAddress" value={form.pickupAddress} onChange={handleChange} required placeholder="123 Main St" />
            </div>
            <div>
              <label className="label">City *</label>
              <input className="input" name="pickupCity" value={form.pickupCity} onChange={handleChange} required placeholder="Springfield" />
            </div>
            <div>
              <label className="label">State *</label>
              <input className="input" name="pickupState" value={form.pickupState} onChange={handleChange} required placeholder="IL" maxLength={2} />
            </div>
            <div>
              <label className="label">ZIP Code</label>
              <input className="input" name="pickupZip" value={form.pickupZip} onChange={handleChange} placeholder="62701" />
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Vehicle Information</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Year</label>
              <input className="input" name="vehicleYear" value={form.vehicleYear} onChange={handleChange} placeholder="2019" maxLength={4} />
            </div>
            <div>
              <label className="label">Make</label>
              <input className="input" name="vehicleMake" value={form.vehicleMake} onChange={handleChange} placeholder="Toyota" />
            </div>
            <div>
              <label className="label">Model</label>
              <input className="input" name="vehicleModel" value={form.vehicleModel} onChange={handleChange} placeholder="Camry" />
            </div>
            <div>
              <label className="label">Color</label>
              <input className="input" name="vehicleColor" value={form.vehicleColor} onChange={handleChange} placeholder="Silver" />
            </div>
            <div>
              <label className="label">License Plate</label>
              <input className="input" name="vehiclePlate" value={form.vehiclePlate} onChange={handleChange} placeholder="ABC 1234" />
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Additional Notes</h3>
          <textarea
            className="input"
            name="notes"
            value={form.notes}
            onChange={handleChange}
            rows={3}
            placeholder="Describe your situation or any special instructions..."
          />
        </div>

        <button type="submit" className="btn-primary w-full py-3 text-base" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Service Request'}
        </button>
      </form>
    </div>
  )
}

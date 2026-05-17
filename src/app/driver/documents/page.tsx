'use client'

import { useEffect, useState, useRef } from 'react'
import { Upload, CheckCircle, Clock, XCircle, AlertTriangle, FileText, Eye } from 'lucide-react'

const REQUIRED_DOCS = [
  { type: 'DRIVERS_LICENSE', label: "Driver's License (Front & Back)", hint: 'Clear photo of your valid driver\'s license' },
  { type: 'VEHICLE_REGISTRATION', label: 'Vehicle Registration', hint: 'Current vehicle registration document' },
  { type: 'PROOF_OF_INSURANCE', label: 'Proof of Insurance', hint: 'Current auto insurance card or policy declaration' },
  { type: 'BACKGROUND_CHECK_CONSENT', label: 'Background Check Consent', hint: 'Signed consent form authorizing a background check' },
  { type: 'VEHICLE_PHOTO', label: 'Vehicle Photo', hint: 'Clear exterior photo of your service vehicle' },
]

function DocStatusIcon({ status }: { status?: string }) {
  if (status === 'APPROVED') return <CheckCircle className="w-5 h-5 text-green-500" />
  if (status === 'REJECTED') return <XCircle className="w-5 h-5 text-red-500" />
  if (status === 'PENDING') return <Clock className="w-5 h-5 text-yellow-500" />
  return <AlertTriangle className="w-5 h-5 text-gray-300" />
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState<string | null>(null)
  const [error, setError] = useState<Record<string, string>>({})
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({})

  useEffect(() => {
    fetchDocs()
  }, [])

  async function fetchDocs() {
    const res = await fetch('/api/documents')
    const data = await res.json()
    setDocuments(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  async function handleUpload(type: string, label: string, file: File) {
    setUploading(type)
    setError(prev => ({ ...prev, [type]: '' }))
    const fd = new FormData()
    fd.append('file', file)
    fd.append('type', type)
    fd.append('label', label)
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const data = await res.json()
    if (!res.ok) {
      setError(prev => ({ ...prev, [type]: data.error || 'Upload failed' }))
    } else {
      await fetchDocs()
    }
    setUploading(null)
  }

  function getDoc(type: string) {
    return documents.find(d => d.type === type) as Record<string, unknown> | undefined
  }

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Required Documents</h1>
        <p className="text-gray-500 text-sm mt-1">Upload all required documents to complete your driver application. All documents will be reviewed by our team.</p>
      </div>

      <div className="card">
        <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg mb-6">
          <FileText className="w-5 h-5 text-blue-600 flex-shrink-0" />
          <p className="text-sm text-blue-800">
            <strong>Processing time:</strong> Documents are typically reviewed within 1–2 business days. You&apos;ll be notified once your account is approved.
          </p>
        </div>

        <div className="space-y-4">
          {REQUIRED_DOCS.map(({ type, label, hint }) => {
            const doc = getDoc(type)
            const isUploading = uploading === type
            const err = error[type]

            return (
              <div key={type} className={`rounded-xl border-2 p-5 transition-colors ${
                doc?.status === 'APPROVED' ? 'border-green-200 bg-green-50' :
                doc?.status === 'REJECTED' ? 'border-red-200 bg-red-50' :
                doc?.status === 'PENDING' ? 'border-yellow-200 bg-yellow-50' :
                'border-gray-200 bg-white'
              }`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <DocStatusIcon status={doc?.status as string} />
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{hint}</p>
                      {!!doc?.reviewNote && (
                        <p className={`text-xs mt-1 font-medium ${doc.status === 'REJECTED' ? 'text-red-700' : 'text-gray-600'}`}>
                          Note: {doc.reviewNote as string}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {!!doc?.fileUrl && (
                      <a href={doc.fileUrl as string} target="_blank" rel="noreferrer"
                        className="btn-secondary py-1 px-2 text-xs">
                        <Eye className="w-3 h-3" /> View
                      </a>
                    )}
                    {doc?.status !== 'APPROVED' && (
                      <>
                        <input
                          type="file"
                          className="hidden"
                          accept=".jpg,.jpeg,.png,.webp,.pdf"
                          ref={el => { fileInputs.current[type] = el }}
                          onChange={e => {
                            const file = e.target.files?.[0]
                            if (file) handleUpload(type, label, file)
                            e.target.value = ''
                          }}
                        />
                        <button
                          onClick={() => fileInputs.current[type]?.click()}
                          disabled={isUploading}
                          className="btn-primary py-1 px-3 text-xs"
                        >
                          <Upload className="w-3 h-3" />
                          {isUploading ? 'Uploading...' : doc ? 'Replace' : 'Upload'}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {err && <p className="text-xs text-red-600 mt-2">{err}</p>}

                {doc && (
                  <div className="mt-2 pt-2 border-t border-gray-200/50">
                    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
                      doc.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                      doc.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {doc.status as string}
                    </span>
                    <span className="text-xs text-gray-400 ml-2">{doc.fileName as string}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Background check info */}
      <div className="card border-2 border-blue-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Background Check</h3>
            <p className="text-sm text-gray-600 mt-1">
              After uploading the consent form, our team will initiate a background check through our screening provider.
              This typically takes 3–5 business days. You will be notified of the results.
            </p>
            <p className="text-sm text-gray-600 mt-2">
              <strong>Important:</strong> Your account will only be approved once all documents are verified AND
              the background check passes.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

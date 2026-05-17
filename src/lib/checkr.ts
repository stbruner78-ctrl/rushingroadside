// Checkr background check integration
// Docs: https://docs.checkr.com/

const CHECKR_BASE = 'https://api.checkr.com/v1'

async function checkrRequest(path: string, method: string, body?: object) {
  const apiKey = process.env.CHECKR_API_KEY
  if (!apiKey) throw new Error('CHECKR_API_KEY not configured')

  const res = await fetch(`${CHECKR_BASE}${path}`, {
    method,
    headers: {
      'Authorization': `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Checkr API error ${res.status}: ${err}`)
  }

  return res.json()
}

export async function createCheckrCandidate(driver: {
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  zipcode?: string | null
}) {
  return checkrRequest('/candidates', 'POST', {
    first_name: driver.firstName,
    last_name: driver.lastName,
    email: driver.email,
    phone: driver.phone || undefined,
    zipcode: driver.zipcode || undefined,
  })
}

export async function sendCheckrInvitation(candidateId: string) {
  return checkrRequest('/invitations', 'POST', {
    candidate_id: candidateId,
    package: process.env.CHECKR_PACKAGE || 'driver_pro',
  })
}

export async function getCheckrReport(reportId: string) {
  return checkrRequest(`/reports/${reportId}`, 'GET')
}

// Map Checkr report status → our internal status
export function mapCheckrStatus(checkrStatus: string): string {
  const map: Record<string, string> = {
    clear: 'PASSED',
    consider: 'FAILED',
    suspended: 'FAILED',
    dispute: 'PENDING',
    pending: 'PENDING',
    pre_adverse_action: 'PENDING',
    post_adverse_action: 'FAILED',
  }
  return map[checkrStatus] || 'PENDING'
}

// Verify Checkr webhook signature
export async function verifyCheckrWebhook(body: string, signature: string): Promise<boolean> {
  const secret = process.env.CHECKR_WEBHOOK_SECRET
  if (!secret) return true // skip verification if not configured
  try {
    const { createHmac } = await import('crypto')
    const expected = createHmac('sha256', secret).update(body).digest('hex')
    return signature === `sha256=${expected}`
  } catch {
    return false
  }
}

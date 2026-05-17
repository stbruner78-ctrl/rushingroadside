import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { verifyCheckrWebhook, mapCheckrStatus } from '@/lib/checkr'
import { notifyBackgroundCheckUpdate, notifyDriverApproved } from '@/lib/notifications'

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('x-checkr-signature') || ''

  const valid = await verifyCheckrWebhook(body, signature)
  if (!valid) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let event: { type: string; data: { object: { id: string; candidate_id: string; status: string } } }
  try {
    event = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (event.type === 'report.completed' || event.type === 'report.updated') {
    const report = event.data.object
    const newStatus = mapCheckrStatus(report.status)

    const profile = await prisma.driverProfile.findFirst({
      where: { checkrCandidateId: report.candidate_id },
    })

    if (profile) {
      await prisma.driverProfile.update({
        where: { id: profile.id },
        data: {
          checkrReportId: report.id,
          backgroundCheckStatus: newStatus,
          backgroundCheckDate: new Date(),
        },
      })

      const driver = await prisma.user.findUnique({
        where: { id: profile.userId },
        select: { name: true, email: true, phone: true, status: true },
      })

      if (driver) {
        notifyBackgroundCheckUpdate(
          { name: driver.name, email: driver.email, phone: driver.phone },
          newStatus
        )

        // Auto-approve driver if background check passed and all docs approved
        if (newStatus === 'PASSED' && driver.status !== 'APPROVED') {
          const REQUIRED = ['DRIVERS_LICENSE', 'VEHICLE_REGISTRATION', 'PROOF_OF_INSURANCE', 'BACKGROUND_CHECK_CONSENT']
          const docs = await prisma.document.findMany({ where: { userId: profile.userId } })
          const approvedTypes = docs.filter(d => d.status === 'APPROVED').map(d => d.type)
          const allRequired = REQUIRED.every(r => approvedTypes.includes(r))

          if (allRequired) {
            await prisma.user.update({
              where: { id: profile.userId },
              data: { status: 'APPROVED' },
            })
            notifyDriverApproved({ name: driver.name, email: driver.email, phone: driver.phone })
          }
        }
      }
    }
  }

  return NextResponse.json({ received: true })
}

import { NextRequest, NextResponse } from 'next/server'
import { getUser } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { notifyDocumentReviewed, notifyDriverApproved } from '@/lib/notifications'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getUser()
  if (!session || (session.role !== 'DISPATCHER' && session.role !== 'ADMIN')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { status, reviewNote } = await request.json()
  if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  const doc = await prisma.document.update({
    where: { id: params.id },
    data: { status, reviewNote, reviewedAt: new Date() },
  })

  // Fetch driver for notification
  const driver = await prisma.user.findUnique({
    where: { id: doc.userId },
    select: { name: true, email: true, phone: true, status: true },
  })

  if (driver && status !== 'PENDING') {
    notifyDocumentReviewed(
      { name: driver.name, email: driver.email, phone: driver.phone },
      doc.label,
      status as 'APPROVED' | 'REJECTED',
      reviewNote
    )
  }

  // Auto-approve driver when all required docs approved + background check passed
  if (status === 'APPROVED') {
    const REQUIRED = ['DRIVERS_LICENSE', 'VEHICLE_REGISTRATION', 'PROOF_OF_INSURANCE', 'BACKGROUND_CHECK_CONSENT']
    const allDocs = await prisma.document.findMany({ where: { userId: doc.userId } })
    const approvedTypes = allDocs.filter(d => d.status === 'APPROVED').map(d => d.type)
    const allRequired = REQUIRED.every(r => approvedTypes.includes(r))

    if (allRequired) {
      const profile = await prisma.driverProfile.findUnique({ where: { userId: doc.userId } })
      if (profile?.backgroundCheckStatus === 'PASSED' && driver?.status !== 'APPROVED') {
        await prisma.user.update({
          where: { id: doc.userId },
          data: { status: 'APPROVED' },
        })
        if (driver) {
          notifyDriverApproved({ name: driver.name, email: driver.email, phone: driver.phone })
        }
      }
    }
  }

  return NextResponse.json(doc)
}

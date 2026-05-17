import { NextRequest, NextResponse } from 'next/server'
import { getUser } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { notifyDriverApproved, notifyBackgroundCheckUpdate } from '@/lib/notifications'
import { createCheckrCandidate, sendCheckrInvitation } from '@/lib/checkr'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getUser()
  if (!session || (session.role !== 'DISPATCHER' && session.role !== 'ADMIN')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const driver = await prisma.user.findUnique({
    where: { id: params.id, role: 'DRIVER' },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
      driverProfile: true,
      documents: { orderBy: { uploadedAt: 'desc' } },
      assignedJobs: {
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, jobNumber: true, status: true, serviceType: true, createdAt: true },
      },
    },
  })

  if (!driver) return NextResponse.json({ error: 'Driver not found' }, { status: 404 })
  return NextResponse.json(driver)
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getUser()
  if (!session || (session.role !== 'DISPATCHER' && session.role !== 'ADMIN')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { status, backgroundCheckStatus, initiateBackgroundCheck, driverProfile } = body

  // Fetch driver for notification context
  const driverRecord = await prisma.user.findUnique({
    where: { id: params.id },
    include: { driverProfile: true },
  })
  if (!driverRecord) return NextResponse.json({ error: 'Driver not found' }, { status: 404 })

  const updateData: Record<string, unknown> = {}
  if (status) updateData.status = status

  const driver = await prisma.user.update({
    where: { id: params.id },
    data: updateData,
  })

  if (backgroundCheckStatus || driverProfile || initiateBackgroundCheck) {
    const profileData: Record<string, unknown> = {}

    if (backgroundCheckStatus) {
      profileData.backgroundCheckStatus = backgroundCheckStatus
      if (backgroundCheckStatus === 'PASSED' || backgroundCheckStatus === 'FAILED') {
        profileData.backgroundCheckDate = new Date()
      }
    }

    if (driverProfile) Object.assign(profileData, driverProfile)

    // Initiate Checkr background check
    if (initiateBackgroundCheck && process.env.CHECKR_API_KEY) {
      try {
        const nameParts = driverRecord.name.split(' ')
        const candidate = await createCheckrCandidate({
          firstName: nameParts[0],
          lastName: nameParts.slice(1).join(' ') || nameParts[0],
          email: driverRecord.email,
          phone: driverRecord.phone,
          zipcode: driverRecord.driverProfile?.zip,
        })
        await sendCheckrInvitation(candidate.id)
        profileData.checkrCandidateId = candidate.id
        profileData.backgroundCheckStatus = 'PENDING'
      } catch (err) {
        console.error('[checkr] initiation error:', err)
        // Fall through — manual status management still works
      }
    }

    await prisma.driverProfile.upsert({
      where: { userId: params.id },
      update: profileData,
      create: { userId: params.id, ...profileData },
    })
  }

  // Send notifications
  if (status === 'APPROVED') {
    notifyDriverApproved({
      name: driverRecord.name,
      email: driverRecord.email,
      phone: driverRecord.phone,
    })
  }

  if (backgroundCheckStatus && backgroundCheckStatus !== 'NOT_STARTED') {
    notifyBackgroundCheckUpdate({
      name: driverRecord.name,
      email: driverRecord.email,
      phone: driverRecord.phone,
    }, backgroundCheckStatus)
  }

  return NextResponse.json(driver)
}

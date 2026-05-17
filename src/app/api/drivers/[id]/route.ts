import { NextRequest, NextResponse } from 'next/server'
import { getUser } from '@/lib/auth'
import { prisma } from '@/lib/db'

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
  const { status, backgroundCheckStatus, driverProfile } = body

  const updateData: Record<string, unknown> = {}
  if (status) updateData.status = status

  const driver = await prisma.user.update({
    where: { id: params.id },
    data: updateData,
  })

  if (backgroundCheckStatus || driverProfile) {
    const profileData: Record<string, unknown> = {}
    if (backgroundCheckStatus) {
      profileData.backgroundCheckStatus = backgroundCheckStatus
      if (backgroundCheckStatus === 'PASSED' || backgroundCheckStatus === 'FAILED') {
        profileData.backgroundCheckDate = new Date()
      }
    }
    if (driverProfile) Object.assign(profileData, driverProfile)

    await prisma.driverProfile.upsert({
      where: { userId: params.id },
      update: profileData,
      create: { userId: params.id, ...profileData },
    })
  }

  return NextResponse.json(driver)
}

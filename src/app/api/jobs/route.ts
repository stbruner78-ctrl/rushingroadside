import { NextRequest, NextResponse } from 'next/server'
import { getUser } from '@/lib/auth'
import { prisma } from '@/lib/db'

function generateJobNumber() {
  const date = new Date()
  const prefix = `RR${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
  const suffix = Math.floor(1000 + Math.random() * 9000)
  return `${prefix}-${suffix}`
}

export async function GET(request: NextRequest) {
  const session = await getUser()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const driverId = searchParams.get('driverId')

  const where: Record<string, unknown> = {}

  if (session.role === 'DRIVER') {
    where.assignedToId = session.userId
  } else if (driverId) {
    where.assignedToId = driverId
  }

  if (status && status !== 'ALL') {
    where.status = status
  }

  const jobs = await prisma.job.findMany({
    where,
    include: {
      assignedTo: { select: { id: true, name: true, phone: true } },
      createdBy: { select: { id: true, name: true } },
      updates: { orderBy: { createdAt: 'desc' }, take: 3 },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(jobs)
}

export async function POST(request: NextRequest) {
  const session = await getUser()
  if (!session || (session.role !== 'DISPATCHER' && session.role !== 'ADMIN')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const {
    serviceType, priority, customerName, customerPhone, customerEmail,
    pickupAddress, pickupCity, pickupState, pickupZip,
    dropoffAddress, dropoffCity, dropoffState, dropoffZip,
    vehicleMake, vehicleModel, vehicleYear, vehicleColor, vehiclePlate,
    notes,
  } = body

  if (!serviceType || !customerName || !customerPhone || !pickupAddress || !pickupCity || !pickupState) {
    return NextResponse.json({ error: 'Required fields missing' }, { status: 400 })
  }

  const job = await prisma.job.create({
    data: {
      jobNumber: generateJobNumber(),
      createdById: session.userId,
      serviceType,
      priority: priority || 'NORMAL',
      customerName,
      customerPhone,
      customerEmail,
      pickupAddress,
      pickupCity,
      pickupState,
      pickupZip,
      dropoffAddress,
      dropoffCity,
      dropoffState,
      dropoffZip,
      vehicleMake,
      vehicleModel,
      vehicleYear,
      vehicleColor,
      vehiclePlate,
      notes,
      status: 'PENDING',
    },
  })

  return NextResponse.json(job, { status: 201 })
}

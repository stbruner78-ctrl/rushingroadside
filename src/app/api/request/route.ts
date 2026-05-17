import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { notifyCustomerRequestReceived } from '@/lib/notifications'

function generateJobNumber(): string {
  const now = new Date()
  const yy = String(now.getFullYear()).slice(2)
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `RR-${yy}${mm}${dd}-${rand}`
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      customerName,
      customerPhone,
      customerEmail,
      serviceType,
      pickupAddress,
      pickupCity,
      pickupState,
      pickupZip,
      vehicleMake,
      vehicleModel,
      vehicleYear,
      vehicleColor,
      vehiclePlate,
      notes,
    } = body

    if (!customerName || !customerPhone || !serviceType || !pickupAddress || !pickupCity || !pickupState) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Find a system dispatcher account to assign as creator, or use first admin/dispatcher
    const dispatcher = await prisma.user.findFirst({
      where: { role: { in: ['DISPATCHER', 'ADMIN'] } },
      orderBy: { createdAt: 'asc' },
    })

    if (!dispatcher) {
      return NextResponse.json({ error: 'No dispatcher available' }, { status: 503 })
    }

    let jobNumber = generateJobNumber()
    // Ensure uniqueness
    let exists = await prisma.job.findUnique({ where: { jobNumber } })
    while (exists) {
      jobNumber = generateJobNumber()
      exists = await prisma.job.findUnique({ where: { jobNumber } })
    }

    const job = await prisma.job.create({
      data: {
        jobNumber,
        createdById: dispatcher.id,
        source: 'CUSTOMER_REQUEST',
        status: 'PENDING',
        serviceType,
        priority: 'NORMAL',
        customerName,
        customerPhone,
        customerEmail: customerEmail || null,
        pickupAddress,
        pickupCity,
        pickupState,
        pickupZip: pickupZip || null,
        vehicleMake: vehicleMake || null,
        vehicleModel: vehicleModel || null,
        vehicleYear: vehicleYear || null,
        vehicleColor: vehicleColor || null,
        vehiclePlate: vehiclePlate || null,
        notes: notes || null,
      },
    })

    notifyCustomerRequestReceived(
      { name: customerName, phone: customerPhone, email: customerEmail },
      job.jobNumber,
      serviceType
    )

    return NextResponse.json({ jobNumber: job.jobNumber, id: job.id }, { status: 201 })
  } catch (err) {
    console.error('[request] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

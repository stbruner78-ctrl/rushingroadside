import { NextRequest, NextResponse } from 'next/server'
import { getUser } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { notifyJobAssigned, notifyDispatcherJobStatusUpdate } from '@/lib/notifications'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getUser()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const job = await prisma.job.findUnique({
    where: { id: params.id },
    include: {
      assignedTo: { select: { id: true, name: true, phone: true, email: true } },
      createdBy: { select: { id: true, name: true } },
      updates: {
        include: { user: { select: { id: true, name: true, role: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  if (session.role === 'DRIVER' && job.assignedToId !== session.userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json(job)
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getUser()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { status, assignedToId, notes, message } = body

  const job = await prisma.job.findUnique({ where: { id: params.id } })
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

  if (session.role === 'DRIVER' && job.assignedToId !== session.userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const updateData: Record<string, unknown> = {}

  if (status) {
    updateData.status = status
    if (status === 'EN_ROUTE') updateData.startedAt = new Date()
    if (status === 'COMPLETED') updateData.completedAt = new Date()
  }

  const previousAssigneeId = job.assignedToId

  if (assignedToId !== undefined && (session.role === 'DISPATCHER' || session.role === 'ADMIN')) {
    updateData.assignedToId = assignedToId || null
    updateData.status = assignedToId ? 'ASSIGNED' : 'PENDING'
    updateData.assignedAt = assignedToId ? new Date() : null
  }

  if (notes !== undefined) updateData.notes = notes

  const updated = await prisma.job.update({
    where: { id: params.id },
    data: updateData,
    include: {
      assignedTo: { select: { id: true, name: true, phone: true, email: true } },
      createdBy: { select: { id: true, name: true } },
    },
  })

  if (status || message) {
    await prisma.jobUpdate.create({
      data: {
        jobId: params.id,
        userId: session.userId,
        status: status || undefined,
        message: message || `Status updated to ${status}`,
      },
    })
  }

  // Notify driver when newly assigned
  if (assignedToId && assignedToId !== previousAssigneeId && updated.assignedTo) {
    const driver = updated.assignedTo as { name: string; email: string; phone: string | null }
    notifyJobAssigned(driver, {
      jobNumber: updated.jobNumber,
      serviceType: updated.serviceType,
      customerName: updated.customerName,
      customerPhone: updated.customerPhone,
      pickupAddress: updated.pickupAddress,
      pickupCity: updated.pickupCity,
      pickupState: updated.pickupState,
    })
  }

  // Notify dispatcher when driver updates status
  if (status && session.role === 'DRIVER') {
    notifyDispatcherJobStatusUpdate({ jobNumber: updated.jobNumber, status }, session.name)
  }

  return NextResponse.json(updated)
}

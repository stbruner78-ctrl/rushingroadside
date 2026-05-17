import { NextRequest, NextResponse } from 'next/server'
import { getUser } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  const session = await getUser()
  if (!session || (session.role !== 'DISPATCHER' && session.role !== 'ADMIN')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')

  const where: Record<string, unknown> = { role: 'DRIVER' }
  if (status && status !== 'ALL') where.status = status

  const drivers = await prisma.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
      driverProfile: true,
      documents: { orderBy: { uploadedAt: 'desc' } },
      _count: { select: { assignedJobs: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(drivers)
}

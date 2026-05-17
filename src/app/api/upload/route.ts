import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { getUser } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  const session = await getUser()
  if (!session || session.role !== 'DRIVER') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get('file') as File | null
  const docType = formData.get('type') as string | null
  const label = formData.get('label') as string | null

  if (!file || !docType) {
    return NextResponse.json({ error: 'File and type are required' }, { status: 400 })
  }

  const MAX_SIZE = 10 * 1024 * 1024
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'File must be under 10MB' }, { status: 400 })
  }

  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  if (!allowed.includes(file.type)) {
    return NextResponse.json({ error: 'Only JPEG, PNG, WebP, and PDF files are allowed' }, { status: 400 })
  }

  const ext = file.name.split('.').pop() || 'bin'
  const safeName = `${session.userId}-${docType}-${Date.now()}.${ext}`
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads')

  await mkdir(uploadsDir, { recursive: true })

  const bytes = await file.arrayBuffer()
  await writeFile(path.join(uploadsDir, safeName), Buffer.from(bytes))

  const doc = await prisma.document.create({
    data: {
      userId: session.userId,
      type: docType,
      label: label || docType,
      fileName: file.name,
      fileUrl: `/uploads/${safeName}`,
      fileSize: file.size,
      mimeType: file.type,
      status: 'PENDING',
    },
  })

  return NextResponse.json(doc, { status: 201 })
}

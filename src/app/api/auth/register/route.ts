import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'
import { signToken } from '@/lib/auth'
import { notifyDriverWelcome, notifyNewDriverApplication } from '@/lib/notifications'

export async function POST(request: NextRequest) {
  try {
    const { name, email, phone, password } = await request.json()
    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email, and password are required' }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
    }

    const hashed = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        password: hashed,
        name,
        phone,
        role: 'DRIVER',
        status: 'PENDING',
        driverProfile: { create: {} },
      },
    })

    const token = await signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      status: user.status,
    })

    // Fire-and-forget notifications
    notifyDriverWelcome({ name: user.name, email: user.email })
    notifyNewDriverApplication({ name: user.name, email: user.email })

    const response = NextResponse.json({ role: user.role, name: user.name })
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    return response
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'rushing-roadside-secret-key-2024'
)

export async function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value
  const { pathname } = request.nextUrl

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    const { payload } = await jwtVerify(token, SECRET)
    const role = payload.role as string

    if (pathname.startsWith('/driver') && role !== 'DRIVER') {
      return NextResponse.redirect(new URL('/login', request.url))
    }
    if (
      pathname.startsWith('/dispatcher') &&
      role !== 'DISPATCHER' &&
      role !== 'ADMIN'
    ) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    return NextResponse.next()
  } catch {
    return NextResponse.redirect(new URL('/login', request.url))
  }
}

export const config = {
  matcher: ['/driver/:path*', '/dispatcher/:path*'],
}

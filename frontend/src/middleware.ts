import { NextRequest, NextResponse } from 'next/server'

const PUBLIC_ROUTES = [
  '/',
  '/login',
  '/register',
  '/auth/complete',
  '/offline',
  '/_next/',
  '/api/',
  '/favicon.ico',
  '/manifest.json',
  '/sw.js',
]

const INVITE_PATTERN = /^\/invite\/[\w-]+\/?$/

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isPublic = PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route)
  )
  if (isPublic || INVITE_PATTERN.test(pathname)) {
    return NextResponse.next()
  }

  const accessToken = request.cookies.get('rp_access_token')?.value

  if (!accessToken) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js).*)',
  ],
}

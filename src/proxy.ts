import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySessionToken } from '@/lib/session-token'

// "/" is two pages: signed-in officers get their queue (app/(app)/page.tsx, unchanged), everyone
// else gets the public landing page (app/welcome). Only the signature of the session cookie is
// checked here, with no database call; the queue page still loads the user and checks the role on
// the server as before. Runs for "/" only.
export async function proxy(request: NextRequest) {
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)
  if (session) return NextResponse.next()
  return NextResponse.rewrite(new URL('/welcome', request.url))
}

export const config = {
  matcher: '/',
}

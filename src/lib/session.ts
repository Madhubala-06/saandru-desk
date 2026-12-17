import 'server-only'
import { cookies } from 'next/headers'
import { SignJWT } from 'jose'
import { SESSION_COOKIE, sessionSecretKey, verifySessionToken } from './session-token'
import type { Role } from './workflow'

// Signed, httpOnly session cookie (HS256 JWT). It holds only the user id and role.
const MAX_AGE_SECONDS = 60 * 60 * 12

export type SessionData = { userId: string; role: Role }

export async function createSession(data: SessionData) {
  const token = await new SignJWT({ role: data.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(data.userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(sessionSecretKey())
  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function readSession(): Promise<SessionData | null> {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value)
  return session ? { userId: session.userId, role: session.role as Role } : null
}

export async function destroySession() {
  ;(await cookies()).delete(SESSION_COOKIE)
}

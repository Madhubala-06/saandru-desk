import 'server-only'
import { cookies } from 'next/headers'
import { jwtVerify, SignJWT } from 'jose'
import type { Role } from './workflow'

// Signed, httpOnly session cookie (HS256 JWT). It holds only the user id and role.
const COOKIE = 'saandru_session'
const MAX_AGE_SECONDS = 60 * 60 * 12

export type SessionData = { userId: string; role: Role }

function secretKey() {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be set and at least 32 characters long')
  return new TextEncoder().encode(secret)
}

export async function createSession(data: SessionData) {
  const token = await new SignJWT({ role: data.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(data.userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey())
  const store = await cookies()
  store.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function readSession(): Promise<SessionData | null> {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] })
    if (!payload.sub || typeof payload.role !== 'string') return null
    return { userId: payload.sub, role: payload.role as Role }
  } catch {
    return null
  }
}

export async function destroySession() {
  ;(await cookies()).delete(COOKIE)
}

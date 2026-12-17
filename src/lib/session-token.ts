import { jwtVerify } from 'jose'

// Name and signing key of the session cookie, and token verification. Kept free of
// `server-only` and `next/headers` so src/proxy.ts can use it too.
export const SESSION_COOKIE = 'saandru_session'

export function sessionSecretKey() {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be set and at least 32 characters long')
  return new TextEncoder().encode(secret)
}

// The signed session token's user id and role, or null when it is missing, expired or forged.
export async function verifySessionToken(token: string | undefined): Promise<{ userId: string; role: string } | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, sessionSecretKey(), { algorithms: ['HS256'] })
    if (!payload.sub || typeof payload.role !== 'string') return null
    return { userId: payload.sub, role: payload.role }
  } catch {
    return null
  }
}

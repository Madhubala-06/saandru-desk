import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { prisma } from './db'
import { readSession, type SessionData } from './session'
import type { Role } from './workflow'

export type CurrentUser = { id: string; name: string; nameEn: string; email: string; role: Role }

// The signed session cookie, verified once per request.
const verifiedSession = cache(readSession)

// Data access layer: every page and server action gets the user from here.
// The role is always read from the database, never trusted from the client.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await verifiedSession()
  if (!session) return null
  await connection()
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, nameEn: true, email: true, role: true },
  })
  return user
})

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}

// Runs a role-scoped query at the same time as the user lookup instead of after it. The role in
// the signed session cookie is only a hint to start early: the database role stays the
// authority, and if it differs (for example the role changed since login) the query runs again
// with the real role. Saves one database round trip per page.
export async function withUserRole<T>(fn: (role: Role) => Promise<T>): Promise<[CurrentUser, T]> {
  const hint: SessionData | null = await verifiedSession()
  const early = hint
    ? fn(hint.role).then(
        (value) => ({ value }),
        () => null,
      )
    : null
  const user = await requireUser()
  const result = early && hint?.role === user.role ? await early : null
  return [user, result ? result.value : await fn(user.role)]
}

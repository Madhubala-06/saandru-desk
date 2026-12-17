import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { prisma } from './db'
import { readSession } from './session'
import type { Role } from './workflow'

export type CurrentUser = { id: string; name: string; nameEn: string; email: string; role: Role }

// Data access layer: every page and server action gets the user from here.
// The role is always read from the database, never trusted from the client.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession()
  if (!session) return null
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

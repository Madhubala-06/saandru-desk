'use server'

import bcrypt from 'bcryptjs'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { LOGIN_LIMIT, loginLock } from '@/lib/limits'
import { createSession, destroySession } from '@/lib/session'

export type LoginState = { error?: string; email?: string }

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
})

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = LoginSchema.safeParse({ email: formData.get('email'), password: formData.get('password') })
  const email = String(formData.get('email') ?? '')
  if (!parsed.success) return { error: 'மின்னஞ்சல் மற்றும் கடவுச்சொல்லை உள்ளிடவும் (enter email and password)', email }
  const now = new Date()
  // Recent attempts for this email and the user are read together (one round trip).
  const [recent, user] = await Promise.all([
    prisma.loginAttempt.findMany({
      where: { email: parsed.data.email, createdAt: { gte: new Date(now.getTime() - LOGIN_LIMIT.windowMs) } },
      orderBy: { createdAt: 'desc' },
      take: LOGIN_LIMIT.maxFailures + 1,
      select: { success: true, createdAt: true },
    }),
    prisma.user.findUnique({ where: { email: parsed.data.email } }),
  ])
  // Login throttle (src/lib/limits.ts). Same message for every email, known or not.
  if (loginLock(recent, now).locked) return { error: TOO_MANY, email }
  // Compare against a dummy hash when the email is unknown, so the reply takes the same time.
  const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !ok) {
    await prisma.loginAttempt.create({ data: { email: parsed.data.email, success: false } })
    return { error: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறு (wrong email or password)', email }
  }
  after(() => prisma.loginAttempt.create({ data: { email: parsed.data.email, success: true } }).catch(() => {}))
  await createSession({ userId: user.id, role: user.role })
  redirect('/')
}

const TOO_MANY =
  'பல முறை தவறான முயற்சிகள். சில நிமிடங்கள் கழித்து மீண்டும் முயலவும் (too many attempts, try again in a few minutes)'
// bcrypt hash of a random string nobody knows (cost 10, like the real hashes).
const DUMMY_HASH = '$2b$10$Z7y/zQxIVTNwp9yERGcWhObocUGc2jsvlbM/aPat79sD25chA/6oS'

export async function logoutAction() {
  await destroySession()
  redirect('/login')
}

// "Try it as any role" on the landing page: a form posting a demo account's email and password.
// It goes through loginAction like the login form; on failure the login page explains more.
export async function demoSignInAction(formData: FormData) {
  const state = await loginAction({}, formData)
  if (state.error) redirect('/login')
}

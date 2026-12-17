'use server'

import bcrypt from 'bcryptjs'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { prisma } from '@/lib/db'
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
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } })
  const ok = user ? await bcrypt.compare(parsed.data.password, user.passwordHash) : false
  if (!user || !ok) return { error: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறு (wrong email or password)', email }
  await createSession({ userId: user.id, role: user.role })
  redirect('/')
}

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

'use client'

import { useActionState, useState } from 'react'
import { AlertCircle, LogIn, UserRound } from 'lucide-react'
import { loginAction, type LoginState } from '@/app/actions/auth'
import { Alert, Bi, buttonStyles, Card, Field, inputStyles } from '@/components/ui'
import { ROLE_LABELS } from '@/lib/labels'
import type { Role } from '@/lib/workflow'

const DEMO: { role: Role; email: string }[] = [
  { role: 'CLERK', email: 'clerk@demo.in' },
  { role: 'VAO', email: 'vao@demo.in' },
  { role: 'RI', email: 'ri@demo.in' },
  { role: 'TAHSILDAR', email: 'tahsildar@demo.in' },
]
const DEMO_PASSWORD = 'Demo@1234'

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {})
  const [email, setEmail] = useState(state.email ?? '')
  const [password, setPassword] = useState('')

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-semibold">
          <Bi ta="உள்நுழைக" en="Sign in" />
        </h2>
        <form action={formAction} className="flex flex-col gap-4">
          <Field label="மின்னஞ்சல்" en="Email" htmlFor="email">
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className={inputStyles}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="கடவுச்சொல்" en="Password" htmlFor="password">
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={inputStyles}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {state.error && (
            <Alert tone="red" icon={<AlertCircle size={18} aria-hidden />}>
              {state.error}
            </Alert>
          )}
          <button type="submit" className={buttonStyles.primary} disabled={pending}>
            <LogIn size={20} aria-hidden />
            {pending ? 'உள்நுழைகிறது…' : 'உள்நுழைக'}
          </button>
        </form>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="mb-1 text-base font-semibold">
          <Bi ta="மாதிரிக் கணக்குகள்" en="Demo logins: tap a role to fill" />
        </h2>
        <p className="mb-3 text-xs text-muted">
          Password for all: <code className="rounded bg-gray-100 px-1">{DEMO_PASSWORD}</code>
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEMO.map((d) => (
            <button
              key={d.role}
              type="button"
              onClick={() => {
                setEmail(d.email)
                setPassword(DEMO_PASSWORD)
              }}
              className="flex min-h-14 items-center gap-3 rounded-lg border border-line px-3 py-2 text-left hover:border-brand-500 hover:bg-brand-50"
            >
              <UserRound size={20} className="shrink-0 text-brand-700" aria-hidden />
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-semibold" lang="ta">
                  {ROLE_LABELS[d.role].ta}
                </span>
                <span className="text-xs text-muted">
                  {ROLE_LABELS[d.role].en} · {d.email}
                </span>
              </span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  )
}

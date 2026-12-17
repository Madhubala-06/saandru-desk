'use client'

import { useActionState, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { loginAction, type LoginState } from '@/app/actions/auth'
import { useT } from '@/components/lang-provider'
import { Field, Note } from '@/components/ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ROLE_LABELS } from '@/lib/labels'
import type { Role } from '@/lib/workflow'

const DEMO: { role: Role; email: string }[] = [
  { role: 'CLERK', email: 'clerk@demo.in' },
  { role: 'VAO', email: 'vao@demo.in' },
  { role: 'RI', email: 'ri@demo.in' },
  { role: 'TAHSILDAR', email: 'tahsildar@demo.in' },
]
const DEMO_PASSWORD = 'Demo@1234'

// Split layout: the sign-in form on the left, demo accounts as a plain list on the right
// (below on phones). Clicking a demo row fills the form.
export function LoginForm() {
  const { t, lang } = useT()
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {})
  const [email, setEmail] = useState(state.email ?? '')
  const [password, setPassword] = useState('')

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
      <form action={formAction} className="flex flex-col gap-4" aria-label={t('login.title')}>
        <Field label={t('login.email')} htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label={t('login.password')} htmlFor="password">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {state.error && <Note tone="red">{state.error}</Note>}
        <Button type="submit" disabled={pending} className="mt-1">
          {pending ? t('login.pending') : t('login.submit')}
        </Button>
      </form>

      <section aria-labelledby="demo-h" className="lg:border-l lg:border-line lg:pl-16">
        <h2 id="demo-h" className="text-[13px] font-medium">
          {t('login.demo')}
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          {t('login.demoHint', { pw: '' })}
          <code className="font-mono text-ink">{DEMO_PASSWORD}</code>
        </p>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {DEMO.map((d) => (
            <li key={d.role}>
              <button
                type="button"
                onClick={() => {
                  setEmail(d.email)
                  setPassword(DEMO_PASSWORD)
                }}
                className="group flex min-h-11 w-full items-center gap-4 px-1 py-2 text-left text-sm outline-offset-[-2px] hover:bg-zinc-50"
              >
                <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-4">
                  <span className="font-medium sm:w-48 sm:shrink-0">{ROLE_LABELS[d.role][lang]}</span>
                  <span className="truncate font-mono text-[13px] text-muted">{d.email}</span>
                </span>
                <ArrowRight size={14} className="shrink-0 text-zinc-300 group-hover:text-ink" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

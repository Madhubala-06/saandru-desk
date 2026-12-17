import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { FileCheck2 } from 'lucide-react'
import { getCurrentUser } from '@/lib/auth'
import { LoginForm } from './login-form'

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-xl bg-brand-700 text-white">
            <FileCheck2 size={26} aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-bold" lang="ta">
              சான்று மேசை
            </h1>
            <p className="text-sm text-muted">Saandru Desk · வருமானச் சான்றிதழ் பணிப்பாய்வு</p>
          </div>
        </div>
        <Suspense>
          <RedirectIfSignedIn />
        </Suspense>
        <LoginForm />
        <p className="mt-6 text-center text-xs text-muted">
          பாளையங்கோட்டை வட்டம், திருநெல்வேலி மாவட்டம் · மாதிரித் தரவு (demo data)
        </p>
      </div>
    </main>
  )
}

async function RedirectIfSignedIn() {
  const user = await getCurrentUser()
  if (user) redirect('/')
  return null
}

import Link from 'next/link'
import { buttonStyles, Card } from '@/components/ui'

export default function NotFound() {
  return (
    <Card className="mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center">
      <h1 className="text-xl font-bold" lang="ta">
        விண்ணப்பம் கிடைக்கவில்லை
      </h1>
      <p className="text-sm text-muted">This application does not exist.</p>
      <Link href="/" className={buttonStyles.primary}>
        என் பணிகள் · My queue
      </Link>
    </Card>
  )
}

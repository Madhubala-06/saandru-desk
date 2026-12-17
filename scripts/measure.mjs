// Local performance check against a running production server (`npm run build && npm start`).
// Usage: SESSION_SECRET=... DATABASE_URL=... node scripts/measure.mjs http://localhost:3981 [runs]
// Prints, per route: median and p90 server response time (full response, not just first byte),
// and the JavaScript the browser downloads on first load (sum of <script src> files, raw and gzip).
import { createHmac } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { PrismaClient } from '@prisma/client'

const base = process.argv[2] ?? 'http://localhost:3981'
const runs = Number(process.argv[3] ?? 15)
const secret = process.env.SESSION_SECRET
if (!secret) throw new Error('SESSION_SECRET is required')

const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url')
function token(userId, role) {
  const now = Math.floor(Date.now() / 1000)
  const head = b64({ alg: 'HS256' })
  const body = b64({ role, sub: userId, iat: now, exp: now + 3600 })
  const sig = createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url')
  return `${head}.${body}.${sig}`
}

const prisma = new PrismaClient()
const users = Object.fromEntries((await prisma.user.findMany()).map((u) => [u.role, u]))
const app = await prisma.application.findFirst({ where: { status: 'TAHSILDAR_DECISION' }, select: { id: true } })
await prisma.$disconnect()

const cookie = (role, lang = 'ta') => `saandru_session=${token(users[role].id, role)}; saandru_lang=${lang}`

const routes = [
  ['/login', null],
  ['/', null],
  ['/', 'CLERK'],
  ['/', 'TAHSILDAR'],
  [`/applications/${app.id}`, 'TAHSILDAR'],
  ['/applications', 'TAHSILDAR'],
]

async function timed(path, role) {
  const t0 = performance.now()
  const res = await fetch(base + path, { headers: role ? { cookie: cookie(role) } : {}, redirect: 'manual' })
  const html = await res.text()
  return { ms: performance.now() - t0, html, status: res.status }
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const p90 = (xs) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * 0.9))]
const jsCache = new Map()
async function jsSize(html) {
  const srcs = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+\.js[^"]*)"/g)].map((m) => m[1]))]
  let raw = 0
  let gz = 0
  for (const src of srcs) {
    if (!jsCache.has(src)) {
      const buf = Buffer.from(await (await fetch(new URL(src, base))).arrayBuffer())
      jsCache.set(src, { raw: buf.length, gz: gzipSync(buf).length })
    }
    raw += jsCache.get(src).raw
    gz += jsCache.get(src).gz
  }
  return { files: srcs.length, kb: Math.round(raw / 1024), gzKb: Math.round(gz / 1024) }
}

console.log(`base ${base}, ${runs} runs per route (after 2 warm-up requests)`)
for (const [path, role] of routes) {
  await timed(path, role)
  const warm = await timed(path, role)
  const times = []
  for (let i = 0; i < runs; i++) times.push((await timed(path, role)).ms)
  const js = await jsSize(warm.html)
  const label = `${path.replace(app.id, '[id]')}${role ? ` (${role})` : path === '/' ? ' (signed out: landing)' : ''}`
  console.log(
    `${label.padEnd(36)} status ${warm.status}  median ${median(times).toFixed(0)} ms  p90 ${p90(times).toFixed(0)} ms  JS ${js.files} files ${js.kb} kB (${js.gzKb} kB gzip)`,
  )
}

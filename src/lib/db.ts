import 'server-only'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

// One client per server process. In dev, reuse it across hot reloads to avoid opening extra connections.
//
// Queries go through node-postgres (Prisma driver adapter) instead of the engine's own
// connection. Measured locally through a latency proxy, connecting and running the first page's
// queries took about half as long (README, "Performance"); warm queries are the same. It works
// with local Postgres and with Neon's pooled (PgBouncer) URL, because it uses unnamed
// statements. `connection_limit` in DATABASE_URL still sets the pool size (default 5).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

function createClient() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is not set')
  const url = new URL(connectionString)
  const limit = Number(url.searchParams.get('connection_limit'))
  url.searchParams.delete('connection_limit')
  const adapter = new PrismaPg({
    connectionString: url.toString(),
    max: Number.isInteger(limit) && limit > 0 ? limit : 5,
  })
  return new PrismaClient({ adapter })
}

export const prisma = globalForPrisma.prisma ?? createClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

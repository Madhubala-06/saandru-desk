import 'server-only'
import { PrismaClient } from '@prisma/client'

// One client per server process. In dev, reuse it across hot reloads to avoid opening extra connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

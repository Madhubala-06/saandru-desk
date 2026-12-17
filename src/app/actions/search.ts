'use server'

import { getCurrentUser } from '@/lib/auth'
import { getPaletteItems, type PaletteItem } from '@/lib/queries'

// Items for the command palette. The role comes from the database (getCurrentUser), so a
// clerk can never list files outside their queue by calling this directly.
export async function paletteItemsAction(): Promise<PaletteItem[]> {
  const user = await getCurrentUser()
  if (!user) return []
  return getPaletteItems(user.role)
}

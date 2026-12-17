'use client'

import { useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'

export type DoneToastPayload = { title: string; refNo: string; id?: string; linkLabel: string }

// Toasts only appear after a workflow action, so Sonner is downloaded the first time one is
// shown instead of with every page. `showDoneToast` queues the message; the host (mounted once
// in the app shell, so it survives the URL clean-up after the toast) loads Sonner and shows it.
const pending: DoneToastPayload[] = []
const listeners = new Set<() => void>()
let version = 0

export function showDoneToast(payload: DoneToastPayload) {
  pending.push(payload)
  version++
  listeners.forEach((l) => l())
}

export function subscribeToasts(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const toastVersion = () => version
export const takePendingToasts = () => pending.splice(0)

const ToastView = dynamic(() => import('./toast-view').then((m) => m.ToastView), { ssr: false })

export function ToastHost() {
  const v = useSyncExternalStore(subscribeToasts, toastVersion, () => 0)
  return v > 0 ? <ToastView /> : null
}

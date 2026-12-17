import { Skeleton } from './ui/skeleton'

// Loading placeholders shaped like the real pages, used by loading.tsx and Suspense fallbacks.

function Loading() {
  return <span className="sr-only">ஏற்றுகிறது (loading)</span>
}

export function QueueSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Loading />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-8 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3 sm:p-4">
            <Skeleton className="size-8 shrink-0 sm:size-10" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-6 w-10" />
              <Skeleton className="h-3 w-24 max-w-full" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-6 w-64 max-w-full" />
      <ListSkeleton />
    </div>
  )
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2.5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-xl border border-line bg-white px-4 py-3">
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </div>
          <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
        </div>
      ))}
    </div>
  )
}

export function AllApplicationsSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <Loading />
      <Skeleton className="h-8 w-72 max-w-full" />
      <Skeleton className="h-40" />
      <Skeleton className="h-36" />
      <ListSkeleton rows={5} />
    </div>
  )
}

export function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <Loading />
      <Skeleton className="h-8 w-48" />
      <div className="flex flex-col gap-4 rounded-xl border border-line bg-white p-4 sm:p-5">
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
        <div className="grid grid-cols-4 gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-1.5 rounded-full" />
          ))}
        </div>
      </div>
      <Skeleton className="h-14 lg:hidden" />
      <div className="grid gap-5 lg:grid-cols-5">
        <Skeleton className="h-96 lg:col-span-3" />
        <Skeleton className="hidden h-96 lg:col-span-2 lg:block" />
      </div>
    </div>
  )
}

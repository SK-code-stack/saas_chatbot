'use client'

function SkeletonBlock({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-slate-200/80 dark:bg-[#1C2029] border border-[#E2E8F0]/70 dark:border-[#232730] ${className}`}
    />
  )
}

export default function OvalSkeletonLoader({
  variant = 'dashboard',
  fullScreen = true,
}) {
  return (
    <div
      className={
        fullScreen
          ? 'min-h-screen bg-[#F8F9FA] dark:bg-[#0C0E12]'
          : 'rounded-xl'
      }
      aria-busy="true"
      aria-label="Loading content"
    >
      {variant === 'dashboard' && (
        <div className="min-h-screen flex">
          <div className="hidden lg:flex flex-col w-60 p-4 border-r border-[#E2E8F0] dark:border-[#232730] space-y-3">
            <SkeletonBlock className="h-8 w-28 mb-4" />
            {Array.from({ length: 7 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-9 w-full" />
            ))}
          </div>
          <div className="flex-1 p-6 lg:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <SkeletonBlock className="h-7 w-48" />
              <div className="flex gap-3">
                <SkeletonBlock className="h-8 w-32 rounded-full" />
                <SkeletonBlock className="h-8 w-8 rounded-full" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonBlock key={i} className="h-28" />
              ))}
            </div>
            <div className="grid lg:grid-cols-12 gap-6">
              <SkeletonBlock className="lg:col-span-8 h-80" />
              <SkeletonBlock className="lg:col-span-4 h-80" />
            </div>
          </div>
        </div>
      )}

      {variant === 'cards' && (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 p-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-56" />
          ))}
        </div>
      )}

      {variant === 'table' && (
        <div className="space-y-3 p-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-12 w-full" />
          ))}
        </div>
      )}
    </div>
  )
}

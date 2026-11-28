'use client'

export default function Error({ error, reset }) {
  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0C0E12] text-[#111827] dark:text-[#F3F4F6] flex flex-col items-center justify-center p-6 text-center space-y-4">
      <h2 className="text-xl font-bold">Something went wrong</h2>
      <p className="text-xs text-[#6B7280] max-w-md">
        {error?.message || 'An unexpected error occurred.'}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium shadow-sm transition-all"
      >
        Try again
      </button>
    </div>
  )
}

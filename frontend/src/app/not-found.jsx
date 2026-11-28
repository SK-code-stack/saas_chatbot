import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0C0E12] text-[#111827] dark:text-[#F3F4F6] flex flex-col items-center justify-center p-6 text-center space-y-4">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-sm text-[#6B7280]">
        The page you are looking for does not exist.
      </p>
      <Link
        href="/"
        className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-medium"
      >
        Back to Home
      </Link>
    </div>
  )
}

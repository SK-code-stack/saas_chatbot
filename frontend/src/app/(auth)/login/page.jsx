'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import AuthShell from '../../../components/AuthShell'
import { useAuthStore } from '../../../store/authStore'

export default function LoginPage() {
  const router = useRouter()
  const { login, loading } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    router.prefetch('/dashboard')
  }, [router])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await login(email, password)
      toast.success('Signed in successfully')
      router.replace('/dashboard')
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        'Invalid email or password'
      toast.error(msg)
    }
  }

  return (
    <AuthShell>
      <form
        onSubmit={handleSubmit}
        className="p-7 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm space-y-5"
      >
        <div>
          <h1 className="text-xl font-bold">Sign in to ChattiAI</h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Enter your workspace credentials to continue.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5">
              Work Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium">Password</label>
              <Link
                href="/forgot-password"
                className="text-xs text-[#2563EB] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-medium transition-colors"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        <p className="text-xs text-center text-[#6B7280]">
          Don&apos;t have an account?{' '}
          <Link
            href="/register"
            className="text-[#2563EB] font-medium hover:underline"
          >
            Create workspace
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

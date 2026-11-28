'use client'

import { Suspense, useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import AuthShell from '../../../components/AuthShell'
import { useAuthStore } from '../../../store/authStore'

function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { register, loading } = useAuthStore()

  const [role, setRole] = useState('business')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    const r = searchParams.get('role')
    if (r === 'developer' || r === 'business') {
      setRole(r)
    }
  }, [searchParams])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password !== confirmPassword) {
      toast.error("Passwords don't match")
      return
    }
    const username =
      email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') +
      '_' +
      Math.floor(100 + Math.random() * 900)

    try {
      await register({
        email,
        username,
        first_name: firstName,
        last_name: lastName,
        company_name: companyName,
        role,
        password,
        confirm_password: confirmPassword,
      })
      toast.success('OTP sent to your email')
      router.push(`/verify-otp?email=${encodeURIComponent(email)}`)
    } catch (err) {
      const data = err.response?.data
      const firstErr =
        data && typeof data === 'object'
          ? Object.values(data).flat()[0]
          : 'Registration failed'
      toast.error(String(firstErr))
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-7 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm space-y-5"
    >
      <div>
        <h1 className="text-xl font-bold">Create your ChattiAI account</h1>
        <p className="text-sm text-[#6B7280] mt-1">
          Select your primary workflow to tailor your workspace.
        </p>
      </div>

      {/* Segmented Role Selector */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]">
        {[
          { value: 'business', label: 'Business Owner' },
          { value: 'developer', label: 'Developer' },
        ].map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setRole(opt.value)}
            className={`py-2 px-3 rounded-md text-xs font-semibold transition-all ${
              role === opt.value
                ? 'bg-white dark:bg-[#14171D] text-[#2563EB] shadow-sm'
                : 'text-[#6B7280]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">First Name</label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Alex"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Last Name</label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Mercer"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Company Name</label>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Acme Cloud Systems"
            className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Work Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@company.com"
            className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Confirm</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-medium transition-colors"
      >
        {loading ? 'Creating workspace...' : 'Continue to Verification'}
      </button>

      <p className="text-xs text-center text-[#6B7280]">
        Already have an account?{' '}
        <Link
          href="/login"
          className="text-[#2563EB] font-medium hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  )
}

export default function RegisterPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  )
}

'use client'

import { Suspense, useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import AuthShell from '../../../components/AuthShell'
import { useAuthStore } from '../../../store/authStore'
import api from '../../../lib/api'

function VerifyOTPForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get('email') || ''
  const { verifyOTP, loading } = useAuthStore()

  const [otpDigits, setOtpDigits] = useState(['', '', '', ''])
  const [otpTimer, setOtpTimer] = useState(45)
  const inputsRef = useRef([])

  useEffect(() => {
    if (otpTimer <= 0) return
    const id = setInterval(() => setOtpTimer((t) => Math.max(0, t - 1)), 1000)
    return () => clearInterval(id)
  }, [otpTimer])

  const handleDigitChange = (idx, value) => {
    const clean = value.replace(/\D/g, '').slice(-1)
    const next = [...otpDigits]
    next[idx] = clean
    setOtpDigits(next)
    if (clean && idx < 3) {
      inputsRef.current[idx + 1]?.focus()
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const code = otpDigits.join('')
    if (code.length < 4) {
      toast.error('Please enter the 4-digit OTP')
      return
    }
    try {
      await verifyOTP(email, code)
      toast.success('Email verified! Welcome to ChattiAI.')
      router.push('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invalid or expired OTP')
    }
  }

  const handleResend = async () => {
    try {
      await api.post('/api/auth/resend_otp/', { email })
      setOtpTimer(45)
      toast.success('New verification code sent.')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not resend OTP')
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-7 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm space-y-5"
    >
      <div>
        <h1 className="text-xl font-bold">Verify your email</h1>
        <p className="text-sm text-[#6B7280] mt-1">
          We sent a 4-digit security code to{' '}
          <span className="font-medium text-[#111827] dark:text-white">
            {email || 'your email'}
          </span>
        </p>
      </div>

      <div className="flex justify-center gap-3 py-2">
        {otpDigits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => {
              inputsRef.current[i] = el
            }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleDigitChange(i, e.target.value)}
            className="w-14 h-14 text-center font-mono text-xl font-bold rounded-xl bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] focus:border-[#2563EB] focus:outline-none"
          />
        ))}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-medium transition-colors"
      >
        {loading ? 'Verifying...' : 'Verify & Launch Workspace'}
      </button>

      <div className="flex items-center justify-between text-xs text-[#6B7280]">
        <span>
          {otpTimer > 0
            ? `Resend code in 00:${String(otpTimer).padStart(2, '0')}`
            : 'Ready to resend'}
        </span>
        <button
          type="button"
          disabled={otpTimer > 0}
          onClick={handleResend}
          className="text-[#2563EB] disabled:opacity-40 font-medium"
        >
          Resend Code
        </button>
      </div>
    </form>
  )
}

export default function VerifyOTPPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <VerifyOTPForm />
      </Suspense>
    </AuthShell>
  )
}

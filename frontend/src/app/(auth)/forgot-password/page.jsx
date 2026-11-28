'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import AuthShell from '../../../components/AuthShell'
import api from '../../../lib/api'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSendOtp = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post('/api/auth/forgot_password/', { email })
      toast.success('If this email exists, a reset OTP has been sent.')
      setStep('reset')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Request failed')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post('/api/auth/reset_password/', {
        email,
        otp_code: otpCode,
        new_password: newPassword,
        confirm_password: confirmPassword,
      })
      toast.success('Password reset successfully. Please sign in.')
      router.push('/login')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not reset password')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell>
      {step === 'email' ? (
        <form
          onSubmit={handleSendOtp}
          className="p-7 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm space-y-5"
        >
          <div>
            <h1 className="text-xl font-bold">Reset password</h1>
            <p className="text-sm text-[#6B7280] mt-1">
              Enter your account email and we&apos;ll send a 4-digit recovery
              code.
            </p>
          </div>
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
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-medium"
          >
            {submitting ? 'Sending...' : 'Send Reset OTP'}
          </button>
          <Link
            href="/login"
            className="block text-center text-xs text-[#6B7280] hover:text-[#111827] dark:hover:text-white"
          >
            ← Back to sign in
          </Link>
        </form>
      ) : (
        <form
          onSubmit={handleReset}
          className="p-7 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm space-y-4"
        >
          <div>
            <h1 className="text-xl font-bold">Set new password</h1>
            <p className="text-sm text-[#6B7280] mt-1">
              Enter the 4-digit OTP sent to {email}.
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">4-Digit OTP</label>
            <input
              type="text"
              required
              maxLength={4}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-medium"
          >
            {submitting ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
      )}
    </AuthShell>
  )
}

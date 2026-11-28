'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import api from '../../../lib/api'
import { useAuthStore } from '../../../store/authStore'

export default function SettingsPage() {
  const router = useRouter()
  const { user, setUser, logout } = useAuthStore()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [role, setRole] = useState('business')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)

  useEffect(() => {
    if (user) {
      setFirstName(user.first_name || '')
      setLastName(user.last_name || '')
      setCompanyName(user.company_name || '')
      setRole(user.role || 'business')
    }
  }, [user])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    try {
      const res = await api.patch('/api/auth/profile/', {
        first_name: firstName,
        last_name: lastName,
        company_name: companyName,
        role,
      })
      setUser(res.data)
      toast.success('Workspace profile saved.')
    } catch {
      toast.error('Failed to update profile')
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    try {
      await api.post('/api/auth/change_password/', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Password updated successfully.')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update password')
    }
  }

  const handleDeleteAccount = async () => {
    try {
      await api.post('/api/auth/delete_account/')
      await logout()
      toast.success('Account deleted.')
      router.push('/')
    } catch {
      toast.error('Failed to delete account')
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <form
        onSubmit={handleSaveProfile}
        className="p-6 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] space-y-4"
      >
        <h3 className="text-base font-semibold">Profile & Workspace</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">First Name</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Last Name</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Company Name
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
            >
              <option value="business">Business Owner</option>
              <option value="developer">Developer</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium"
        >
          Save Changes
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="p-6 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] space-y-4"
      >
        <h3 className="text-base font-semibold">Change Password</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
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
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#232730] hover:border-[#2563EB] text-xs font-medium"
        >
          Update Password
        </button>
      </form>

      <div className="p-6 rounded-xl bg-white dark:bg-[#14171D] border border-[#DC2626]/40 space-y-3">
        <h3 className="text-base font-semibold text-[#DC2626]">Danger Zone</h3>
        <p className="text-xs text-[#6B7280]">
          Permanently delete your workspace, vector indices, and active API
          keys.
        </p>
        {!deleteConfirmOpen ? (
          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            className="px-4 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-medium"
          >
            Delete Account
          </button>
        ) : (
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="px-4 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-medium"
            >
              Confirm Permanent Deletion
            </button>
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(false)}
              className="px-3 py-2 text-xs text-[#6B7280]"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

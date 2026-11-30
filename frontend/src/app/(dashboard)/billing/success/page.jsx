'use client'

import { CheckCircle2 } from 'lucide-react'
import { useDashboardNav } from '../../../../components/DashboardNavContext'

export default function BillingSuccessPage() {
  const { navigateTab } = useDashboardNav()
  return (
    <div className="max-w-lg mx-auto p-8 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] text-center space-y-4 shadow-sm">
      <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-[#059669] flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-6 h-6" />
      </div>
      <h2 className="text-xl font-bold">Subscription Updated</h2>
      <p className="text-sm text-[#6B7280]">
        Your workspace subscription has been confirmed with expanded document
        and request limits.
      </p>
      <button
        type="button"
        onClick={() => navigateTab('/billing')}
        className="inline-block px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-medium"
      >
        Return to Billing
      </button>
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ExternalLink } from 'lucide-react'
import api, { cachedGet } from '../../../lib/api'
import OvalSkeletonLoader from '../../../components/OvalSkeletonLoader'

export default function BillingPage() {
  const [plans, setPlans] = useState([])
  const [subscription, setSubscription] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      cachedGet('/api/billing/plans/', 60000),
      cachedGet('/api/billing/subscription/', 60000),
    ])
      .then(([plansData, subData]) => {
        setPlans(Array.isArray(plansData) ? plansData : [])
        setSubscription(subData)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleCheckout = async (planId) => {
    try {
      const res = await api.post('/api/billing/subscribe/', { plan_id: planId })
      if (res.data.checkout_url) {
        window.location.href = res.data.checkout_url
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not start Stripe checkout')
    }
  }

  const handlePortal = async () => {
    try {
      const res = await api.post('/api/billing/portal/')
      if (res.data.portal_url) {
        window.location.href = res.data.portal_url
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not open billing portal')
    }
  }

  const currentPlanName = subscription?.plan?.display_name || 'Free'
  const reqUsed = subscription?.requests_this_month ?? 0
  const reqLimit = subscription?.plan?.max_requests_per_month ?? 100
  const pct =
    reqLimit === -1
      ? 0
      : Math.min(100, Math.round((reqUsed / Math.max(1, reqLimit)) * 100))

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase text-[#2563EB]">
              Current Subscription
            </span>
            <h2 className="text-xl font-bold mt-0.5">{currentPlanName} Plan</h2>
          </div>
          <button
            type="button"
            onClick={handlePortal}
            className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#232730] hover:border-[#2563EB] text-xs font-medium inline-flex items-center gap-2"
          >
            Manage Billing (Stripe Portal)
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-[#6B7280]">Monthly Request Quota</span>
            <span className="font-mono font-medium">
              {reqUsed.toLocaleString()} /{' '}
              {reqLimit === -1 ? 'Unlimited' : `${reqLimit.toLocaleString()} (${pct}%)`}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#F8F9FA] dark:bg-[#0C0E12] overflow-hidden">
            <div
              style={{ width: `${pct}%` }}
              className="h-full bg-[#2563EB] rounded-full"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <OvalSkeletonLoader variant="cards" fullScreen={false} />
      ) : (
        <div className="grid md:grid-cols-3 gap-6">
          {plans.map((p) => {
            const isCurrent = subscription?.plan?.id === p.id
            return (
              <div
                key={p.id}
                className={`p-6 rounded-xl border bg-white dark:bg-[#14171D] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between ${
                  isCurrent
                    ? 'border-[#2563EB] ring-1 ring-[#2563EB]'
                    : 'border-[#E2E8F0] dark:border-[#232730]'
                }`}
              >
                <div>
                  <h3 className="text-base font-bold">{p.display_name}</h3>
                  <div className="text-2xl font-bold mt-2 mb-1">
                    ${p.price_monthly}/mo
                  </div>
                  <p className="text-xs text-[#6B7280] mb-5">
                    {p.max_documents === -1
                      ? 'Unlimited Docs'
                      : `${p.max_documents} Docs`}{' '}
                    ·{' '}
                    {p.max_requests_per_month === -1
                      ? 'Unlimited reqs/mo'
                      : `${p.max_requests_per_month.toLocaleString()} reqs/mo`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isCurrent || p.name === 'free'}
                  onClick={() => handleCheckout(p.id)}
                  className={`w-full py-2 rounded-lg text-xs font-medium ${
                    isCurrent
                      ? 'bg-[#F8F9FA] dark:bg-[#0C0E12] text-[#6B7280]'
                      : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-50'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : `Switch to ${p.display_name}`}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

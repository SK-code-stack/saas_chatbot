'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  FileText,
  Key,
  Palette,
  MessageSquare,
  CreditCard,
  Settings,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import ThemeToggleButton from './ThemeToggleButton'
import OvalSkeletonLoader from './OvalSkeletonLoader'
import { DashboardNavContext } from './DashboardNavContext'
import { useThemeStore } from '../store/themeStore'
import { useAuthStore } from '../store/authStore'
import { cachedGet, invalidateCache } from '../lib/api'

// Code-split dashboard tabs so each route stays lightweight while keeping instant client switching
const TabLoader = () => <OvalSkeletonLoader variant="dashboard" />
const DashboardOverviewPage = dynamic(() => import('../app/(dashboard)/dashboard/page'), { loading: TabLoader })
const DocumentsPage = dynamic(() => import('../app/(dashboard)/documents/page'), { loading: TabLoader })
const ChatbotsPage = dynamic(() => import('../app/(dashboard)/chatbots/page'), { loading: TabLoader })
const WidgetStudioPage = dynamic(() => import('../app/(dashboard)/widget/page'), { loading: TabLoader })
const ChatPlaygroundPage = dynamic(() => import('../app/(dashboard)/chat/page'), { loading: TabLoader })
const BillingPage = dynamic(() => import('../app/(dashboard)/billing/page'), { loading: TabLoader })
const BillingSuccessPage = dynamic(() => import('../app/(dashboard)/billing/success/page'), { loading: TabLoader })
const SettingsPage = dynamic(() => import('../app/(dashboard)/settings/page'), { loading: TabLoader })

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/documents', label: 'Knowledge Base', icon: FileText },
  { href: '/chatbots', label: 'Chatbots & API Keys', icon: Key },
  { href: '/widget', label: 'Widget Studio', icon: Palette },
  { href: '/chat', label: 'Chat & Logs', icon: MessageSquare },
  { href: '/billing', label: 'Billing', icon: CreditCard },
  { href: '/settings', label: 'Settings', icon: Settings },
]

function normalizeTabPath(path) {
  if (!path) return '/dashboard'
  const clean = path.split('?')[0]
  if (clean.startsWith('/billing/success')) return '/billing/success'
  if (clean.startsWith('/billing')) return '/billing'
  if (clean.startsWith('/documents')) return '/documents'
  if (clean.startsWith('/chatbots')) return '/chatbots'
  if (clean.startsWith('/widget')) return '/widget'
  if (clean.startsWith('/chat')) return '/chat'
  if (clean.startsWith('/settings')) return '/settings'
  return '/dashboard'
}

export default function DashboardShell() {
  const pathname = usePathname()
  const router = useRouter()
  const { darkMode, toggleDarkMode } = useThemeStore()
  const { user, isAuthenticated, initialized, logout } = useAuthStore()

  const [activePath, setActivePath] = useState(() => normalizeTabPath(pathname))
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [subscription, setSubscription] = useState(null)

  useEffect(() => {
    setActivePath(normalizeTabPath(pathname))
  }, [pathname])

  useEffect(() => {
    const onPopState = () => {
      setActivePath(normalizeTabPath(window.location.pathname))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigateTab = useCallback((targetUrl) => {
    const nextPath = normalizeTabPath(targetUrl)
    setActivePath(nextPath)
    setMobileSidebarOpen(false)
    if (typeof window !== 'undefined' && window.location.pathname + window.location.search !== targetUrl) {
      window.history.pushState(null, '', targetUrl)
    }
  }, [])

  useEffect(() => {
    if (initialized && !isAuthenticated) {
      router.replace('/login')
    }
  }, [initialized, isAuthenticated, router])

  useEffect(() => {
    if (!isAuthenticated) return
    router.prefetch('/login')
    const fetchSub = (force = false) => {
      if (force) invalidateCache('/api/billing/subscription/')
      cachedGet('/api/billing/subscription/', 5000)
        .then((data) => setSubscription(data))
        .catch(() => {})
    }
    fetchSub()
    const onUsageUpdated = () => {
      // Optimistically bump local count immediately, then sync exact count from backend
      setSubscription((prev) =>
        prev
          ? { ...prev, requests_this_month: (prev.requests_this_month ?? 0) + 1 }
          : prev
      )
      setTimeout(() => fetchSub(true), 400)
    }
    window.addEventListener('chattiai:usage-updated', onUsageUpdated)
    return () => window.removeEventListener('chattiai:usage-updated', onUsageUpdated)
  }, [isAuthenticated, router])

  if (!initialized || !isAuthenticated) {
    return <OvalSkeletonLoader variant="dashboard" />
  }

  const currentNav =
    NAV_ITEMS.find((n) => activePath === n.href) ||
    (activePath === '/billing/success' ? { label: 'Billing' } : { label: 'Workspace' })

  const initials =
    ((user?.first_name?.[0] || '') + (user?.last_name?.[0] || '')).toUpperCase() ||
    (user?.email?.[0] || 'U').toUpperCase()

  const reqUsed = subscription?.requests_this_month ?? 0
  const reqLimit = subscription?.plan?.max_requests_per_month ?? 100

  const handleLogout = () => {
    logout()
    router.replace('/login')
  }

  const renderActiveTab = () => {
    switch (activePath) {
      case '/documents':
        return <DocumentsPage />
      case '/chatbots':
        return <ChatbotsPage />
      case '/widget':
        return <WidgetStudioPage />
      case '/chat':
        return <ChatPlaygroundPage />
      case '/billing':
        return <BillingPage />
      case '/billing/success':
        return <BillingSuccessPage />
      case '/settings':
        return <SettingsPage />
      case '/dashboard':
      default:
        return <DashboardOverviewPage />
    }
  }

  return (
    <DashboardNavContext.Provider value={{ activePath, navigateTab }}>
      <div
        className={`${
          activePath === '/chat'
            ? 'h-[100dvh] overflow-hidden'
            : 'min-h-screen'
        } w-full overflow-x-clip bg-[#F8F9FA] dark:bg-[#0C0E12] text-[#111827] dark:text-[#F3F4F6] flex`}
      >
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden lg:flex flex-col justify-between border-r border-[#E2E8F0] dark:border-[#232730] bg-white dark:bg-[#14171D] transition-all duration-200 shrink-0 ${
            sidebarCollapsed ? 'w-20' : 'w-60'
          }`}
        >
          <div>
            <div className="h-16 px-4 border-b border-[#E2E8F0] dark:border-[#232730] flex items-center justify-between">
              {sidebarCollapsed ? (
                <Link
                  href="/"
                  className="font-bold text-base text-[#2563EB] mx-auto"
                >
                  CA
                </Link>
              ) : (
                <BrandLogo size="sm" href="/" />
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F8F9FA] dark:hover:bg-[#0C0E12]"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft
                  className={`w-4 h-4 transition-transform ${
                    sidebarCollapsed ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            <nav className="p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                const active =
                  activePath === item.href ||
                  (item.href === '/billing' && activePath === '/billing/success')
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => navigateTab(item.href)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#F8F9FA] dark:hover:bg-[#0C0E12]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="p-3 border-t border-[#E2E8F0] dark:border-[#232730]">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#6B7280] hover:text-[#DC2626]"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-black/40"
            />
            <div className="relative w-64 max-w-[85vw] h-full overflow-y-auto bg-white dark:bg-[#14171D] p-4 flex flex-col justify-between z-10 shadow-xl">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] dark:border-[#232730]">
                  <BrandLogo
                    size="sm"
                    href="/"
                    onClick={() => {
                      setMobileSidebarOpen(false)
                      router.push('/')
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="mt-4 space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon
                    const active = activePath === item.href
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => navigateTab(item.href)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium ${
                          active
                            ? 'bg-[#2563EB] text-white'
                            : 'text-[#4B5563] dark:text-[#9CA3AF]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    )
                  })}
                </nav>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#6B7280] hover:text-[#DC2626]"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div
          className={`flex-1 flex flex-col min-w-0 w-full ${
            activePath === '/chat' ? 'h-full overflow-hidden' : ''
          }`}
        >
          <header className="sticky top-0 z-30 h-16 px-3 sm:px-6 border-b border-[#E2E8F0] dark:border-[#232730] bg-white/95 dark:bg-[#14171D]/95 backdrop-blur-md flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] dark:border-[#232730] shrink-0"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-[#6B7280] hidden sm:inline truncate max-w-[180px]">
                  {user?.company_name || user?.email}
                </span>
                <ChevronRight className="w-4 h-4 text-[#6B7280] hidden sm:inline shrink-0" />
                <h1 className="font-semibold truncate">{currentNav.label}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigateTab('/billing')}
                className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-xs font-mono"
              >
                <span className="w-2 h-2 rounded-full bg-[#059669]" />
                {reqUsed.toLocaleString()} /{' '}
                {reqLimit === -1 ? '∞' : reqLimit.toLocaleString()} reqs
              </button>

              <ThemeToggleButton
                darkMode={darkMode}
                onToggle={toggleDarkMode}
                compact
              />

              <button
                type="button"
                onClick={() => navigateTab('/settings')}
                className="w-8 h-8 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center shrink-0"
                title={user?.email || 'Settings'}
              >
                {initials}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#232730] text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#DC2626] hover:border-[#DC2626]/50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </header>

          <main
            className={
              activePath === '/chat'
                ? 'flex-1 min-h-0 overflow-hidden p-0 sm:p-4 max-w-7xl w-full mx-auto min-w-0 flex flex-col'
                : 'p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0 overflow-x-clip'
            }
          >
            {renderActiveTab()}
          </main>
        </div>
      </div>
    </DashboardNavContext.Provider>
  )
}

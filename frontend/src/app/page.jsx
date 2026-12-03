'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import {
  Menu,
  X,
  ArrowRight,
  Terminal,
  ChevronRight,
  Upload,
  Layers,
  Code,
  Palette,
  CheckCircle2,
  Check,
  ShieldCheck,
  Zap,
  Globe,
  Mail,
  MessageSquare,
  Send,
} from 'lucide-react'
import BrandLogo from '../components/BrandLogo'
import ThemeToggleButton from '../components/ThemeToggleButton'
import InteractiveRobot3D from '../components/InteractiveRobot3D'
import ScrollReveal from '../components/ScrollReveal'
import { useThemeStore } from '../store/themeStore'
import { useAuthStore } from '../store/authStore'

const HERO_PHRASES = [
  'trusted AI chatbots.',
  'RAG support agents.',
  'qualified sales leads.',
  'instant team answers.',
]

export default function LandingPage() {
  const { darkMode, toggleDarkMode } = useThemeStore()
  const { isAuthenticated } = useAuthStore()

  const [mounted, setMounted] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [annualBilling, setAnnualBilling] = useState(true)
  const [landingSnippetTab, setLandingSnippetTab] = useState('curl')
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    topic: 'General Inquiry',
    message: '',
  })

  useEffect(() => {
    setMounted(true)
  }, [])

  const [heroPhraseIdx, setHeroPhraseIdx] = useState(0)
  const [heroTypedText, setHeroTypedText] = useState('')
  const [heroIsDeleting, setHeroIsDeleting] = useState(false)

  useEffect(() => {
    const currentPhrase = HERO_PHRASES[heroPhraseIdx]
    let timer

    if (!heroIsDeleting && heroTypedText === currentPhrase) {
      timer = setTimeout(() => setHeroIsDeleting(true), 1600)
    } else if (heroIsDeleting && heroTypedText === '') {
      timer = setTimeout(() => {
        setHeroIsDeleting(false)
        setHeroPhraseIdx((prev) => (prev + 1) % HERO_PHRASES.length)
      }, 220)
    } else {
      const speed = heroIsDeleting ? 32 : 55
      timer = setTimeout(() => {
        const nextLength = heroTypedText.length + (heroIsDeleting ? -1 : 1)
        setHeroTypedText(currentPhrase.slice(0, nextLength))
      }, speed)
    }

    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [heroPhraseIdx, heroTypedText, heroIsDeleting])

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8F9FA] dark:bg-[#0C0E12] text-[#111827] dark:text-[#F3F4F6] transition-colors pt-16">
      {/* Fixed Minimal Navbar */}
      <header className="fixed top-0 inset-x-0 z-50 bg-[#F8F9FA]/95 dark:bg-[#0C0E12]/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#232730]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo href="/" />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF]">
            <a
              href="#how-it-works"
              className="hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              Features
            </a>
            <a
              href="#dual-role"
              className="hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              Solutions
            </a>
            <a
              href="#pricing"
              className="hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              Pricing
            </a>
            <a
              href="#about"
              className="hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              About
            </a>
            <a
              href="#contact"
              className="hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              Contact
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <ThemeToggleButton darkMode={darkMode} onToggle={toggleDarkMode} />
            {mounted && isAuthenticated ? (
              <Link
                href="/dashboard"
                className="px-4 py-2 rounded-lg text-sm font-medium bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-[#374151] dark:text-[#D1D5DB] hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#14171D] transition-all duration-200"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggleButton
              darkMode={darkMode}
              onToggle={toggleDarkMode}
              compact
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#232730]"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden px-4 pt-3 pb-5 space-y-3 border-t border-[#E2E8F0] dark:border-[#232730] bg-white dark:bg-[#14171D]">
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              Features
            </a>
            <a
              href="#dual-role"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              Solutions
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              Pricing
            </a>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              About
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium"
            >
              Contact
            </a>
            <div className="pt-2 flex gap-2">
              {mounted && isAuthenticated ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2.5 text-center rounded-lg bg-[#2563EB] text-white text-sm font-medium shadow-sm"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 py-2.5 text-center rounded-lg border border-[#E2E8F0] dark:border-[#232730] text-sm font-medium"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 py-2.5 text-center rounded-lg bg-[#2563EB] text-white text-sm font-medium"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section with Interactive 3D Robot */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 lg:pt-12 lg:pb-24 overflow-x-clip">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <ScrollReveal variant="fade-right" duration={700} className="lg:col-span-7 min-w-0 space-y-6 relative z-10">
            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.15] text-[#111827] dark:text-[#F9FAFB]">
              <span className="block">Turn your company documents into</span>
              <span className="block min-h-[2.35em] sm:min-h-[1.2em] mt-1 text-[#2563EB] dark:text-[#60A5FA]">
                <span>{heroTypedText || '\u200B'}</span>
                <span
                  aria-hidden="true"
                  className="inline-block w-[3px] h-[0.88em] ml-0.5 align-[-0.1em] rounded-full bg-[#2563EB] dark:bg-[#60A5FA] animate-caret"
                />
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-[#4B5563] dark:text-[#9CA3AF] max-w-2xl leading-relaxed">
              Upload PDFs, spreadsheets, and internal guides. Deploy a branded
              no-code website widget in minutes or integrate scoped RAG API keys
              into your own stack with verified page citations.
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/register?role=business"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium text-sm shadow-sm transition-all hover:-translate-y-0.5"
              >
                Start as Business
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/register?role=developer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] hover:border-[#2563EB] text-[#111827] dark:text-[#F3F4F6] font-medium text-sm shadow-sm transition-all hover:-translate-y-0.5"
              >
                <Terminal className="w-4 h-4 text-[#2563EB]" />
                Developer API
              </Link>
              <Link
                href={isAuthenticated ? '/dashboard' : '/login'}
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#2563EB] transition-colors"
              >
                Open Workspace
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </ScrollReveal>

          <ScrollReveal variant="zoom-in" delay={150} duration={750} className="lg:col-span-5 min-w-0 relative z-20 lg:-ml-6">
            <div id="hero-robot-anchor">
              <InteractiveRobot3D darkMode={darkMode} />
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* How It Works (3-Step Flow) */}
      <section
        id="how-it-works"
        className="scroll-mt-20 border-y border-[#E2E8F0] dark:border-[#232730] bg-white dark:bg-[#14171D] py-16 lg:py-20 overflow-x-clip"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="fade-up" className="max-w-2xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-2">
              Workflow
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              From raw files to grounded answers in three steps
            </h2>
          </ScrollReveal>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Upload Docs (PDF / DOCX / XLSX)',
                desc: 'Drag and drop manuals, policies, or product sheets into your Knowledge Base. Update or swap files anytime without rebuilding bots.',
                icon: Upload,
              },
              {
                step: '02',
                title: 'Vectorize & Configure',
                desc: 'ChattiAI automatically chunks, embeds, and indexes every page. Bind selected documents and custom system prompts to each chatbot.',
                icon: Layers,
              },
              {
                step: '03',
                title: 'Embed 1-Line <script> or REST API',
                desc: 'Customize your floating chat widget in Widget Studio or query POST /api/keys/chat/ using scoped sk_live_ keys.',
                icon: Code,
              },
            ].map((item, idx) => {
              const Icon = item.icon
              return (
                <ScrollReveal
                  key={item.step}
                  variant="fade-up"
                  delay={idx * 120}
                  className="h-full"
                >
                  <div className="h-full p-6 rounded-xl bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-[#2563EB]/50 transition-all duration-300">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#6B7280]">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold mb-2">{item.title}</h3>
                    <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </ScrollReveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* Dual-Role Section */}
      <section
        id="dual-role"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 overflow-x-clip"
      >
        <ScrollReveal variant="fade-up" className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-2">
            Built for Teams & Engineers
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            One platform, tailored to how you ship
          </h2>
        </ScrollReveal>

        <div className="grid lg:grid-cols-2 gap-8">
          <ScrollReveal variant="fade-right" delay={80} className="h-full min-w-0">
            <div className="h-full min-w-0 p-5 sm:p-7 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-emerald-500/10 text-[#059669] text-xs font-semibold mb-4">
                <Palette className="w-3.5 h-3.5" />
                For Business Owners & Ops
              </div>
              <h3 className="text-xl font-bold mb-2">
                No-Code Widget Studio & Multi-Bot Control
              </h3>
              <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mb-6">
                Launch distinct chatbots for customer support, sales, and
                internal onboarding—each with its own theme, colors, and
                document scope.
              </p>
              <ul className="space-y-3 text-sm mb-8">
                {[
                  'Live visual theme editor with Light & Dark palette controls',
                  'Hot-swap Knowledge Base documents without recreating chatbots',
                  'Real-time message analytics and source citation audit logs',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href="/widget"
              className="w-full py-2.5 px-4 rounded-lg border border-[#E2E8F0] dark:border-[#232730] hover:border-[#2563EB] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              Explore Widget Studio
              <ArrowRight className="w-4 h-4" />
            </Link>
            </div>
          </ScrollReveal>

          <ScrollReveal variant="fade-left" delay={160} className="h-full min-w-0">
            <div className="h-full min-w-0 p-5 sm:p-7 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#2563EB]/10 text-[#2563EB] text-xs font-semibold">
                  <Terminal className="w-3.5 h-3.5" />
                  For Developers
                </span>
                <div className="flex rounded-lg border border-[#E2E8F0] dark:border-[#232730] p-0.5 text-xs font-mono">
                  {['curl', 'js', 'python'].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLandingSnippetTab(lang)}
                      className={`px-2.5 py-1 rounded-md uppercase transition-colors ${
                        landingSnippetTab === lang
                          ? 'bg-[#2563EB] text-white'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
              <h3 className="text-xl font-bold mb-2">
                REST API & Scoped{' '}
                <code className="font-mono text-base">sk_live_</code> Keys
              </h3>
              <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mb-4">
                Query your vectorized documents directly from any backend or
                mobile app with structured citation metadata.
              </p>
              <pre className="p-4 rounded-lg bg-[#0C0E12] text-slate-200 font-mono text-xs overflow-x-auto max-w-full leading-relaxed mb-6 border border-[#232730]">
                {landingSnippetTab === 'curl' &&
                  `curl -X POST http://localhost:8000/api/keys/chat/ \\\n  -H "Authorization: Api-Key sk_live_98f2...a41c" \\\n  -H "Content-Type: application/json" \\\n  -d '{"question": "What is our SLA uptime?"}'`}
                {landingSnippetTab === 'js' &&
                  `const res = await fetch("http://localhost:8000/api/keys/chat/", {\n  method: "POST",\n  headers: {\n    "Authorization": "Api-Key sk_live_98f2...a41c",\n    "Content-Type": "application/json"\n  },\n  body: JSON.stringify({ question: "What is our SLA uptime?" })\n});\nconst { answer, sources } = await res.json();`}
                {landingSnippetTab === 'python' &&
                  `import requests\n\nresp = requests.post(\n    "http://localhost:8000/api/keys/chat/",\n    headers={"Authorization": "Api-Key sk_live_98f2...a41c"},\n    json={"question": "What is our SLA uptime?"}\n)\nprint(resp.json()["sources"])`}
              </pre>
            </div>
            <Link
              href="/chatbots"
              className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              Manage API Keys
              <ArrowRight className="w-4 h-4" />
            </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Pricing Section */}
      <section
        id="pricing"
        className="scroll-mt-20 border-t border-[#E2E8F0] dark:border-[#232730] bg-white dark:bg-[#14171D] py-16 lg:py-24 overflow-x-clip"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="fade-up" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-2">
                Pricing
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Predictable usage-based tiers
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 p-1 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]">
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  !annualBilling
                    ? 'bg-white dark:bg-[#14171D] shadow-sm text-[#111827] dark:text-white'
                    : 'text-[#6B7280]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  annualBilling
                    ? 'bg-white dark:bg-[#14171D] shadow-sm text-[#111827] dark:text-white'
                    : 'text-[#6B7280]'
                }`}
              >
                Yearly (Save 20%)
              </button>
            </div>
          </ScrollReveal>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: 'Free',
                price: '$0',
                desc: 'For testing RAG retrieval on personal docs.',
                features: [
                  '3 Indexed Documents (up to 5 MB)',
                  '1 Chatbot / Scoped API Key',
                  '100 Monthly Chat Requests',
                  'Standard Widget Customization',
                ],
                cta: 'Start Free',
                highlight: false,
              },
              {
                name: 'Pro',
                price: annualBilling ? '$39' : '$49',
                desc: 'For growing teams deploying customer & internal bots.',
                features: [
                  '100 Indexed Documents (PDF, DOCX, XLSX)',
                  '5 Independent Chatbots & API Keys',
                  '50,000 Monthly Chat Requests',
                  'Full Widget Studio + Custom Branding',
                ],
                cta: 'Start Pro Trial',
                highlight: true,
              },
              {
                name: 'Enterprise',
                price: annualBilling ? '$199' : '$249',
                desc: 'For high-volume production applications.',
                features: [
                  'Unlimited Indexed Documents',
                  'Unlimited Chatbots & Scoped Keys',
                  '500,000+ Monthly Chat Requests',
                  'Dedicated Vector Namespace & SLA',
                ],
                cta: 'Contact Sales',
                highlight: false,
              },
            ].map((tier, idx) => (
              <ScrollReveal
                key={tier.name}
                variant="fade-up"
                delay={idx * 120}
                className="h-full"
              >
                <div
                  className={`h-full p-7 rounded-xl border shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between ${
                    tier.highlight
                      ? 'bg-[#F8F9FA] dark:bg-[#0C0E12] border-[#2563EB] ring-1 ring-[#2563EB]'
                      : 'bg-[#F8F9FA] dark:bg-[#0C0E12] border-[#E2E8F0] dark:border-[#232730]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-bold">{tier.name}</h3>
                      {tier.highlight && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#2563EB]/10 text-[#2563EB]">
                          Most Popular
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="text-3xl font-bold">{tier.price}</span>
                      <span className="text-sm text-[#6B7280]">/ month</span>
                    </div>
                    <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mb-6">
                      {tier.desc}
                    </p>
                    <ul className="space-y-3 text-sm mb-8">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-center gap-2.5">
                          <Check className="w-4 h-4 text-[#059669] shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href="/register"
                    className={`w-full py-2.5 px-4 rounded-lg text-center text-sm font-medium transition-colors ${
                      tier.highlight
                        ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                        : 'bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] hover:border-[#2563EB]'
                    }`}
                  >
                    {tier.cta}
                  </Link>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section
        id="about"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 overflow-x-clip"
      >
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <ScrollReveal variant="fade-right" className="lg:col-span-6 min-w-0 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              About ChattiAI
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Built so every company can ship trustworthy, document-grounded AI
            </h2>
            <p className="text-sm sm:text-base text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
              Generic chatbots hallucinate. ChattiAI pairs high-recall
              pgvector semantic search with strict tenant-level isolation so
              every answer is anchored in your actual PDFs, spreadsheets, and
              documentation—with exact page citations.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-2">
              {[
                { value: '<150ms', label: 'Vector Search' },
                { value: '99.9%', label: 'Uptime SLA' },
                { value: 'AES-256', label: 'Data Encryption' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-4 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm"
                >
                  <div className="text-lg font-bold text-[#2563EB]">
                    {stat.value}
                  </div>
                  <div className="text-xs text-[#6B7280] mt-0.5">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>

          <ScrollReveal variant="fade-left" delay={100} className="lg:col-span-6 space-y-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Strict Tenant Isolation',
                desc: 'Every workspace, document chunk, and API key is scoped at the database query level so data never crosses boundaries.',
              },
              {
                icon: Zap,
                title: 'Multi-Provider LLM Routing',
                desc: 'Automatic provider abstraction with low-latency inference and zero vendor lock-in.',
              },
              {
                icon: Globe,
                title: 'Deploy Anywhere in Minutes',
                desc: 'Drop a single <script> tag onto any site or integrate our REST API directly into your backend or mobile app.',
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="p-5 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex items-start gap-4"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold mb-1">{item.title}</h3>
                    <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              )
            })}
          </ScrollReveal>
        </div>
      </section>

      {/* Contact Us Section */}
      <section
        id="contact"
        className="scroll-mt-20 border-t border-[#E2E8F0] dark:border-[#232730] bg-white dark:bg-[#14171D] py-16 lg:py-24 overflow-x-clip"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10">
            <ScrollReveal variant="fade-right" className="lg:col-span-5 min-w-0 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Contact Us
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Have questions or need a custom enterprise plan?
              </h2>
              <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                Reach out to our team for custom volume quotas, dedicated
                deployments, or onboarding help. We respond within one business
                day.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3 text-sm">
                  <div className="w-9 h-9 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs text-[#6B7280]">Email Support</div>
                    <div className="font-medium">support@chattiai.com</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <div className="w-9 h-9 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs text-[#6B7280]">
                      Sales & Enterprise
                    </div>
                    <div className="font-medium">sales@chattiai.com</div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="fade-left" delay={100} className="lg:col-span-7 min-w-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  toast.success(
                    'Message received! Our team will get back to you shortly.'
                  )
                  setContactForm({
                    name: '',
                    email: '',
                    topic: 'General Inquiry',
                    message: '',
                  })
                }}
                className="p-5 sm:p-7 rounded-xl bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] shadow-sm space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) =>
                        setContactForm((f) => ({ ...f, name: e.target.value }))
                      }
                      placeholder="Alex Mercer"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] text-sm focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">
                      Work Email
                    </label>
                    <input
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm((f) => ({ ...f, email: e.target.value }))
                      }
                      placeholder="alex@company.com"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] text-sm focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">
                    Topic
                  </label>
                  <select
                    value={contactForm.topic}
                    onChange={(e) =>
                      setContactForm((f) => ({ ...f, topic: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] text-sm focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="General Inquiry">General Inquiry</option>
                    <option value="Enterprise Plan">Enterprise Plan</option>
                    <option value="API & Integration">API & Integration</option>
                    <option value="Technical Support">Technical Support</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={contactForm.message}
                    onChange={(e) =>
                      setContactForm((f) => ({ ...f, message: e.target.value }))
                    }
                    placeholder="Tell us about your use case or question..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium shadow-sm hover:shadow-md transition-all"
                >
                  <Send className="w-4 h-4" />
                  Send Message
                </button>
              </form>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Enterprise SaaS Footer */}
      <footer className="border-t border-[#E2E8F0] dark:border-[#232730] bg-[#F8F9FA] dark:bg-[#0C0E12]">
        <ScrollReveal variant="fade-up" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-[#E2E8F0] dark:border-[#232730]">
            <div className="lg:col-span-2 space-y-4">
              <BrandLogo href="/" />
              <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] max-w-sm leading-relaxed">
                Retrieval-Augmented Generation infrastructure for modern teams.
                Ground every customer conversation and API response in your
                verified documents.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-[#059669]" />
                All Retrieval & API Nodes Operational
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] dark:text-white mb-4">
                Product
              </h4>
              <ul className="space-y-2.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                <li>
                  <Link href="/documents" className="hover:text-[#2563EB]">
                    Knowledge Base
                  </Link>
                </li>
                <li>
                  <Link href="/widget" className="hover:text-[#2563EB]">
                    Widget Studio
                  </Link>
                </li>
                <li>
                  <Link href="/chat" className="hover:text-[#2563EB]">
                    RAG Playground
                  </Link>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-[#2563EB]">
                    Pricing
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] dark:text-white mb-4">
                Developers
              </h4>
              <ul className="space-y-2.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                <li>
                  <Link href="/chatbots" className="hover:text-[#2563EB]">
                    REST API Reference
                  </Link>
                </li>
                <li>
                  <Link href="/chatbots" className="hover:text-[#2563EB]">
                    Scoped API Keys
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-[#2563EB]">
                    Usage Telemetry
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#111827] dark:text-white mb-4">
                Workspace
              </h4>
              <ul className="space-y-2.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                <li>
                  <Link href="/login" className="hover:text-[#2563EB]">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-[#2563EB]">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link href="/settings" className="hover:text-[#2563EB]">
                    Tenant Isolation
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
            <p className="text-center sm:text-left">© {new Date().getFullYear()} ChattiAI Inc. All rights reserved.</p>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <a
                href="#pricing"
                className="hover:text-[#111827] dark:hover:text-white"
              >
                Privacy Policy
              </a>
              <a
                href="#pricing"
                className="hover:text-[#111827] dark:hover:text-white"
              >
                Terms of Service
              </a>
              <a
                href="#pricing"
                className="hover:text-[#111827] dark:hover:text-white"
              >
                Data Processing Addendum
              </a>
            </div>
          </div>
        </ScrollReveal>
      </footer>
    </div>
  )
}

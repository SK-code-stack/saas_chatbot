'use client'

import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import BrandLogo from './BrandLogo'
import ThemeToggleButton from './ThemeToggleButton'
import ScrollReveal from './ScrollReveal'
import { useThemeStore } from '../store/themeStore'

export default function AuthShell({ children }) {
  const { darkMode, toggleDarkMode } = useThemeStore()

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0C0E12] text-[#111827] dark:text-[#F3F4F6] grid lg:grid-cols-2">
      {/* Left Value Panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-white dark:bg-[#14171D] border-r border-[#E2E8F0] dark:border-[#232730]">
        <div className="flex items-center justify-between">
          <BrandLogo href="/" />
          <ThemeToggleButton darkMode={darkMode} onToggle={toggleDarkMode} />
        </div>

        <ScrollReveal variant="fade-right" className="max-w-md space-y-6">
          <h2 className="text-3xl font-bold tracking-tight leading-snug">
            Grounded AI assistants built directly on your private knowledge.
          </h2>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
            Upload your documentation once, bind selected files to multiple
            chatbots, and customize each widget or API endpoint independently.
          </p>
          <div className="space-y-3 pt-2">
            {[
              'Tenant-isolated vector storage with page-level citations',
              'No-code Widget Studio for multi-brand website embeds',
              'Scoped sk_live_ REST API keys for custom integrations',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 text-sm">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </ScrollReveal>

        <p className="text-xs text-[#6B7280]">
          <Link href="/" className="text-[#2563EB] font-medium hover:underline">
            ← Back to ChattiAI home
          </Link>
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex lg:hidden items-center justify-between mb-4">
            <BrandLogo href="/" />
            <ThemeToggleButton
              darkMode={darkMode}
              onToggle={toggleDarkMode}
              compact
            />
          </div>
          <ScrollReveal variant="fade-up" delay={100}>
            {children}
          </ScrollReveal>
        </div>
      </div>
    </div>
  )
}

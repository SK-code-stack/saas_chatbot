'use client'

import { Sun, Moon } from 'lucide-react'

export default function ThemeToggleButton({ darkMode, onToggle, compact = false }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`group relative inline-flex items-center rounded-full border border-[#E2E8F0] dark:border-[#232730] bg-slate-100/90 dark:bg-[#0C0E12] p-1 transition-all duration-300 hover:border-[#2563EB]/60 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 ${
        compact ? 'w-12 h-6' : 'w-14 h-7'
      }`}
    >
      <span className="w-full flex items-center justify-between px-1 pointer-events-none">
        <Sun
          className={`w-3 h-3 transition-all duration-500 ${
            darkMode
              ? 'text-slate-500 opacity-50 scale-75 rotate-45'
              : 'text-amber-500 opacity-0 scale-50'
          }`}
        />
        <Moon
          className={`w-3 h-3 transition-all duration-500 ${
            darkMode
              ? 'text-blue-400 opacity-0 scale-50'
              : 'text-slate-400 opacity-60 scale-75 -rotate-12'
          }`}
        />
      </span>

      <span
        className={`absolute top-0.5 left-0.5 flex items-center justify-center rounded-full bg-white dark:bg-[#1E2430] shadow-sm border border-slate-200/80 dark:border-slate-700/80 transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-105 ${
          compact
            ? darkMode
              ? 'translate-x-6'
              : 'translate-x-0'
            : darkMode
            ? 'translate-x-7'
            : 'translate-x-0'
        }`}
        style={{
          width: compact ? '18px' : '22px',
          height: compact ? '18px' : '22px',
        }}
      >
        <svg
          viewBox="0 0 24 24"
          className={`w-3.5 h-3.5 transition-transform duration-500 ${
            darkMode ? 'rotate-[360deg] text-blue-400' : 'rotate-0 text-amber-500'
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <mask id={`theme-mask-${compact ? 'sm' : 'md'}`}>
            <rect x="0" y="0" width="24" height="24" fill="white" />
            <circle
              cx={darkMode ? '16' : '25'}
              cy={darkMode ? '8' : '3'}
              r="6"
              fill="black"
              className="transition-all duration-500"
            />
          </mask>
          <circle
            cx="12"
            cy="12"
            r={darkMode ? '6.5' : '4.5'}
            fill="currentColor"
            stroke="none"
            mask={`url(#theme-mask-${compact ? 'sm' : 'md'})`}
            className="transition-all duration-500"
          />
          <g
            className={`origin-center transition-all duration-300 ${
              darkMode ? 'opacity-0 scale-0' : 'opacity-100 scale-100'
            }`}
          >
            <line x1="12" y1="2" x2="12" y2="4" />
            <line x1="12" y1="20" x2="12" y2="22" />
            <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
            <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
            <line x1="2" y1="12" x2="4" y2="12" />
            <line x1="20" y1="12" x2="22" y2="12" />
            <line x1="4.93" y1="19.07" x2="6.34" y2="17.66" />
            <line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
          </g>
        </svg>
      </span>
    </button>
  )
}

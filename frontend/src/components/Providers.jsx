'use client'

import { useEffect } from 'react'
import dynamic from 'next/dynamic'
import { Toaster } from 'react-hot-toast'
import { useThemeStore } from '../store/themeStore'
import { useAuthStore } from '../store/authStore'

const ChattiAssistantWidget = dynamic(
  () => import('./ChattiAssistantWidget'),
  { ssr: false }
)

export default function Providers({ children }) {
  const darkMode = useThemeStore((s) => s.darkMode)
  const initTheme = useThemeStore((s) => s.initTheme)
  const initAuth = useAuthStore((s) => s.initAuth)

  useEffect(() => {
    initTheme()
    initAuth()
  }, [initTheme, initAuth])

  return (
    <>
      <Toaster
        position="top-right"
        gutter={10}
        containerStyle={{
          top: 76,
          right: 16,
        }}
        toastOptions={{
          duration: 3500,
          style: {
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '13px',
            fontWeight: 500,
            maxWidth: '380px',
            background: darkMode ? '#14171D' : '#FFFFFF',
            color: darkMode ? '#F3F4F6' : '#111827',
            border: darkMode ? '1px solid #232730' : '1px solid #E2E8F0',
            boxShadow: darkMode
              ? '0 10px 30px rgba(0, 0, 0, 0.45)'
              : '0 10px 30px rgba(15, 23, 42, 0.12)',
          },
          success: {
            iconTheme: {
              primary: '#10B981',
              secondary: '#FFFFFF',
            },
            style: {
              borderLeft: '4px solid #10B981',
            },
          },
          error: {
            duration: 4500,
            iconTheme: {
              primary: '#EF4444',
              secondary: '#FFFFFF',
            },
            style: {
              borderLeft: '4px solid #EF4444',
            },
          },
          loading: {
            iconTheme: {
              primary: '#2563EB',
              secondary: '#FFFFFF',
            },
            style: {
              borderLeft: '4px solid #2563EB',
            },
          },
        }}
      />
      {children}
      <ChattiAssistantWidget />
    </>
  )
}

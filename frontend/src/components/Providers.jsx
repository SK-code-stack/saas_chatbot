'use client'

import { useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { useThemeStore } from '../store/themeStore'
import { useAuthStore } from '../store/authStore'

export default function Providers({ children }) {
  const initTheme = useThemeStore((s) => s.initTheme)
  const initAuth = useAuthStore((s) => s.initAuth)

  useEffect(() => {
    initTheme()
    initAuth()
  }, [initTheme, initAuth])

  return (
    <>
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3200,
          style: {
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 500,
          },
        }}
      />
      {children}
    </>
  )
}

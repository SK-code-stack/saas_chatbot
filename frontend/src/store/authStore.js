'use client'

import { create } from 'zustand'
import api from '../lib/api'

export const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  initialized: false,
  loading: false,

  initAuth: async () => {
    if (typeof window === 'undefined') return
    const token = localStorage.getItem('access_token')
    if (!token) {
      set({ user: null, isAuthenticated: false, initialized: true })
      return
    }
    set({ isAuthenticated: true })
    try {
      const res = await api.get('/api/auth/profile/')
      set({ user: res.data, isAuthenticated: true, initialized: true })
    } catch {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      set({ user: null, isAuthenticated: false, initialized: true })
    }
  },

  setAuth: (user, access, refresh) => {
    if (typeof window !== 'undefined') {
      if (access) localStorage.setItem('access_token', access)
      if (refresh) localStorage.setItem('refresh_token', refresh)
    }
    set({ user, isAuthenticated: true, initialized: true })
  },

  setUser: (user) => set({ user }),

  login: async (email, password) => {
    set({ loading: true })
    try {
      const res = await api.post('/api/auth/login/', { email, password })
      const { user, tokens } = res.data
      get().setAuth(user, tokens?.access, tokens?.refresh)
      return res.data
    } finally {
      set({ loading: false })
    }
  },

  register: async (payload) => {
    set({ loading: true })
    try {
      const res = await api.post('/api/auth/register/', payload)
      return res.data
    } finally {
      set({ loading: false })
    }
  },

  verifyOTP: async (email, otp) => {
    set({ loading: true })
    try {
      const res = await api.post('/api/auth/verify_otp/', { email, otp })
      const { user, tokens } = res.data
      if (tokens?.access) {
        get().setAuth(user, tokens.access, tokens.refresh)
      }
      return res.data
    } finally {
      set({ loading: false })
    }
  },

  logout: async () => {
    try {
      if (typeof window !== 'undefined') {
        const refresh = localStorage.getItem('refresh_token')
        if (refresh) {
          await api.post('/api/auth/logout/', { refresh }).catch(() => {})
        }
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
      }
    } finally {
      set({ user: null, isAuthenticated: false })
    }
  },
}))

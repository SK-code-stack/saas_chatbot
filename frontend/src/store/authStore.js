'use client'

import { create } from 'zustand'
import api, { cachedGet, invalidateCache } from '../lib/api'

const USER_CACHE_KEY = 'chattiai_user_cache'

function readCachedUser() {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(USER_CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeCachedUser(user) {
  if (typeof window === 'undefined') return
  try {
    if (user) sessionStorage.setItem(USER_CACHE_KEY, JSON.stringify(user))
    else sessionStorage.removeItem(USER_CACHE_KEY)
  } catch {}
}

export const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  initialized: false,
  loading: false,

  initAuth: async () => {
    if (typeof window === 'undefined') return
    const token = localStorage.getItem('access_token')
    if (!token) {
      writeCachedUser(null)
      set({ user: null, isAuthenticated: false, initialized: true })
      return
    }
    // Hydrate immediately from cached user so dashboard renders in 0ms on refresh
    const cached = readCachedUser()
    if (cached) {
      set({ user: cached, isAuthenticated: true, initialized: true })
    } else {
      set({ isAuthenticated: true })
    }
    try {
      const res = await api.get('/api/auth/profile/')
      writeCachedUser(res.data)
      set({ user: res.data, isAuthenticated: true, initialized: true })
    } catch {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      writeCachedUser(null)
      set({ user: null, isAuthenticated: false, initialized: true })
    }
  },

  setAuth: (user, access, refresh) => {
    if (typeof window !== 'undefined') {
      if (access) localStorage.setItem('access_token', access)
      if (refresh) localStorage.setItem('refresh_token', refresh)
      writeCachedUser(user)
    }
    set({ user, isAuthenticated: true, initialized: true })
  },

  setUser: (user) => {
    writeCachedUser(user)
    set({ user })
  },

  login: async (email, password) => {
    set({ loading: true })
    try {
      const res = await api.post('/api/auth/login/', { email, password })
      const { user, tokens } = res.data
      get().setAuth(user, tokens?.access, tokens?.refresh)
      // Pre-warm dashboard data in background while route transitions
      cachedGet('/api/chatbot/overview/').catch(() => {})
      cachedGet('/api/billing/subscription/', 60000).catch(() => {})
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

  logout: () => {
    const refresh =
      typeof window !== 'undefined'
        ? localStorage.getItem('refresh_token')
        : null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      writeCachedUser(null)
    }
    invalidateCache()
    set({ user: null, isAuthenticated: false })
    // Blacklist refresh token in background so Sign Out navigates in 0ms
    if (refresh) {
      api.post('/api/auth/logout/', { refresh }).catch(() => {})
    }
  },
}))

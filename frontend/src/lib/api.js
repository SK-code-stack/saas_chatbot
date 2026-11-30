import axios from 'axios'

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (
      typeof window !== 'undefined' &&
      error.response?.status === 401 &&
      original &&
      !original._retry
    ) {
      original._retry = true
      const refresh = localStorage.getItem('refresh_token')
      if (refresh) {
        try {
          const res = await axios.post(`${API_BASE_URL}/api/auth/token/refresh/`, {
            refresh,
          })
          localStorage.setItem('access_token', res.data.access)
          original.headers.Authorization = `Bearer ${res.data.access}`
          return api(original)
        } catch {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

// Lightweight in-memory GET cache for instant dashboard tab navigation
const _getCache = new Map()

export async function cachedGet(url, ttlMs = 30000) {
  const entry = _getCache.get(url)
  const now = Date.now()
  if (entry && now - entry.ts < ttlMs) {
    return entry.data
  }
  const res = await api.get(url)
  _getCache.set(url, { data: res.data, ts: now })
  return res.data
}

export function invalidateCache(prefix = '') {
  if (!prefix) {
    _getCache.clear()
    return
  }
  for (const key of _getCache.keys()) {
    if (key.startsWith(prefix)) _getCache.delete(key)
  }
}

export default api

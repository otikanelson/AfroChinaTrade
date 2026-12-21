import { create } from 'zustand'
import { api, session } from './api'

export interface Admin {
  id: string
  name: string
  email: string
  role: string
}

interface AuthState {
  user: Admin | null
  ready: boolean
  demo: boolean
  restore: () => Promise<void>
  signIn: (email: string, password: string) => Promise<string | null>
  explore: () => Promise<void>
  signOut: () => Promise<void>
}

const ADMIN_ROLES = ['admin', 'super_admin']

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,
  demo: session.isDemo(),

  async restore() {
    if (!session.token()) return set({ ready: true, user: null })
    const res = await api.get('/auth/me')
    const u = res.ok ? res.data?.user ?? res.data : null
    if (u && ADMIN_ROLES.includes(u.role)) {
      set({ user: { id: u.id, name: u.name, email: u.email, role: u.role }, ready: true, demo: session.isDemo() })
    } else {
      session.clear()
      set({ user: null, ready: true, demo: false })
    }
  },

  async signIn(email, password) {
    const res = await api.post('/auth/login', { email: email.trim(), password })
    if (!res.ok) return res.message || 'Those details didn’t work. Check the email and password.'
    const d = res.data
    if (!ADMIN_ROLES.includes(d?.role)) return 'This account isn’t an admin. Sign in with a store admin account.'
    session.set(d.token, d.refreshToken)
    set({ user: { id: d.userId, name: d.name, email: d.email, role: d.role }, demo: false })
    return null
  },

  async explore() {
    session.startDemo()
    const res = await api.get('/auth/me')
    set({ user: res.data, demo: true, ready: true })
  },

  async signOut() {
    if (!session.isDemo()) await api.post('/auth/logout').catch(() => undefined)
    session.clear()
    set({ user: null, demo: false })
  },
}))

window.addEventListener('act:signed-out', () => useAuth.setState({ user: null, demo: false }))

import axios, { AxiosError } from 'axios'
import { API_BASE_URL, REQUEST_TIMEOUT } from './config'
import { demoRequest } from './demo'

export interface Page {
  page: number
  total: number
  pages: number
}

export interface Result<T = any> {
  ok: boolean
  data: T
  page?: Page
  message?: string
  status?: number
}

const TOKEN = 'act.token'
const REFRESH = 'act.refresh'
const DEMO = 'act.demo'

export const session = {
  token: () => localStorage.getItem(TOKEN),
  refresh: () => localStorage.getItem(REFRESH),
  set(token: string, refresh?: string) {
    localStorage.setItem(TOKEN, token)
    if (refresh) localStorage.setItem(REFRESH, refresh)
  },
  clear() {
    localStorage.removeItem(TOKEN)
    localStorage.removeItem(REFRESH)
    localStorage.removeItem(DEMO)
  },
  isDemo: () => localStorage.getItem(DEMO) === '1',
  startDemo() {
    localStorage.setItem(DEMO, '1')
    localStorage.setItem(TOKEN, 'demo')
  },
}

const http = axios.create({ baseURL: API_BASE_URL, timeout: REQUEST_TIMEOUT })

http.interceptors.request.use((config) => {
  const token = session.token()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** One refresh at a time; every 401 waits for the same attempt. */
let refreshing: Promise<boolean> | null = null
async function tryRefresh(): Promise<boolean> {
  const refreshToken = session.refresh()
  if (!refreshToken) return false
  refreshing ??= axios
    .post(`${API_BASE_URL}/auth/refresh`, { refreshToken }, { timeout: REQUEST_TIMEOUT })
    .then((r) => {
      const token = r.data?.data?.token
      if (!token) return false
      session.set(token)
      return true
    })
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0))
  return refreshing
}

http.interceptors.response.use(undefined, async (error: AxiosError) => {
  const original: any = error.config
  const url = original?.url || ''
  if (error.response?.status === 401 && !original?._retried && !url.includes('/auth/')) {
    original._retried = true
    if (await tryRefresh()) return http(original)
    session.clear()
    window.dispatchEvent(new Event('act:signed-out'))
  }
  return Promise.reject(error)
})

const errText = (b: any): string | undefined =>
  b?.message || (typeof b?.error === 'string' ? b.error : b?.error?.message)

/** Pull the useful payload out of the backend's several response shapes. */
function normalise(body: any): Result {
  if (body == null) return { ok: true, data: null }
  if (Array.isArray(body)) return { ok: true, data: body }
  if (body.status === 'error' || body.success === false) {
    return { ok: false, data: null, message: errText(body) || 'The server rejected this request.' }
  }
  let data = 'data' in body ? body.data : body
  let pg = body.pagination ?? data?.pagination
  const listKeys = ['users', 'tickets', 'reports', 'refunds', 'reviews', 'products', 'orders', 'collections']
  if (data && !Array.isArray(data)) {
    const key = listKeys.find((k) => Array.isArray(data[k]) && Object.keys(data).length <= 3)
    if (key) data = data[key]
  }
  if (!('data' in body)) {
    const key = listKeys.find((k) => Array.isArray(body[k]))
    if (key) data = body[key]
  }
  const page: Page | undefined = pg
    ? {
        page: Number(pg.page) || 1,
        total: Number(pg.total) || 0,
        pages: Number(pg.pages ?? pg.totalPages) || 1,
      }
    : undefined
  return { ok: true, data: withIds(data), page }
}

/** Mongo returns _id; the UI always reads id. */
function withIds(v: any): any {
  if (Array.isArray(v)) return v.map(withIds)
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    const out: any = {}
    for (const [k, val] of Object.entries(v)) out[k] = withIds(val)
    if (out._id && !out.id) out.id = String(out._id)
    return out
  }
  return v
}

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete'

async function request<T = any>(method: Method, url: string, payload?: any, params?: any): Promise<Result<T>> {
  if (session.isDemo()) {
    await new Promise((r) => setTimeout(r, 180))
    return normalise(demoRequest(method, url, payload, params)) as Result<T>
  }
  try {
    const res = await http.request({ method, url, data: payload, params })
    return normalise(res.data) as Result<T>
  } catch (e) {
    const err = e as AxiosError<any>
    const status = err.response?.status
    const message =
      errText(err.response?.data) ||
      (err.code === 'ECONNABORTED'
        ? 'The server took too long to answer. Try again in a moment.'
        : !err.response
          ? `Can't reach the server at ${API_BASE_URL}. Check that the backend is running.`
          : `Request failed (${status}).`)
    return { ok: false, data: null as T, message, status }
  }
}

export const api = {
  get: <T = any>(url: string, params?: any) => request<T>('get', url, undefined, params),
  post: <T = any>(url: string, body?: any) => request<T>('post', url, body),
  put: <T = any>(url: string, body?: any) => request<T>('put', url, body),
  patch: <T = any>(url: string, body?: any) => request<T>('patch', url, body),
  del: <T = any>(url: string) => request<T>('delete', url),
  async upload(file: File): Promise<Result<{ url: string }>> {
    if (session.isDemo()) return { ok: true, data: { url: URL.createObjectURL(file) } }
    const form = new FormData()
    form.append('image', file)
    try {
      const res = await http.post('/upload/image', form)
      return { ok: true, data: { url: res.data?.data?.url || res.data?.url } }
    } catch (e: any) {
      return { ok: false, data: { url: '' }, message: e?.response?.data?.message || 'Upload failed.' }
    }
  },
}

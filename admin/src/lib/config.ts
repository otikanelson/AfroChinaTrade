const PRODUCTION_API = 'https://afro-china-trade.vercel.app/api'
const LOCAL_API = 'http://localhost:3001/api'

/** Set VITE_API_URL to point the admin at another backend. */
export const API_BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() ||
  (import.meta.env.PROD ? PRODUCTION_API : LOCAL_API)

export const REQUEST_TIMEOUT = import.meta.env.PROD ? 20_000 : 10_000

export const STORE_NAME = 'AfroChinaTrade'

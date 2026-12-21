import { useCallback, useEffect, useRef, useState } from 'react'
import type { Page, Result } from './api'

/** Load data from the API, with loading/error state and a reload function. */
export function useLoad<T = any>(fn: () => Promise<Result<T>>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [page, setPage] = useState<Page | undefined>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const call = useRef(0)

  const load = useCallback(async (quiet = false) => {
    const id = ++call.current
    if (!quiet) setLoading(true)
    const res = await fn()
    if (id !== call.current) return
    if (res.ok) {
      setData(res.data)
      setPage(res.page)
      setError(null)
    } else {
      setError(res.message || 'Something went wrong.')
    }
    setLoading(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    load()
  }, [load])

  return { data, setData, page, loading, error, reload: load }
}

export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

/** Run an API action and report the result with a toast. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const run = useCallback(async <T,>(fn: () => Promise<Result<T>>, done?: string): Promise<Result<T>> => {
    setBusy(true)
    const res = await fn()
    setBusy(false)
    const { default: toast } = await import('react-hot-toast')
    if (res.ok) {
      if (done) toast.success(done)
    } else toast.error(res.message || 'That didn’t work.')
    return res
  }, [])
  return { busy, run }
}

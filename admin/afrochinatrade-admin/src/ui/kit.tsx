import { ReactNode, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, RotateCw, Search, Star, X } from 'lucide-react'
import type { Page } from '@/lib/api'
import { initials, label } from '@/lib/format'

/* ── Status stamp ──────────────────────────────────────────────────── */

const TONES: Record<string, 'wait' | 'move' | 'done' | 'stop' | 'mute'> = {
  pending: 'wait', open: 'wait', suspended: 'wait', in_progress: 'move',
  processing: 'move', shipped: 'move', approved: 'move',
  delivered: 'done', completed: 'done', processed: 'done', resolved: 'done', active: 'done', verified: 'done', live: 'done',
  cancelled: 'stop', failed: 'stop', rejected: 'stop', blocked: 'stop', urgent: 'stop', flagged: 'stop', high: 'wait',
  closed: 'mute', dismissed: 'mute', deleted: 'mute', inactive: 'mute', hidden: 'mute', refunded: 'mute', low: 'mute', medium: 'move', paused: 'mute',
}

export function Stamp({ status, children }: { status?: string; children?: ReactNode }) {
  const s = (status || '').toLowerCase()
  return <span className={`stamp ${TONES[s] || 'mute'}`}>{children ?? label(s)}</span>
}

/* ── Page header ───────────────────────────────────────────────────── */

export function Head({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · AfroChinaTrade admin`
  }, [title])
  return (
    <header className="head">
      <div>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </div>
      {children && <div className="head-actions">{children}</div>}
    </header>
  )
}

/* ── States ────────────────────────────────────────────────────────── */

export function Empty({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="empty">
      {icon ?? <Inbox size={30} />}
      <b>{title}</b>
      {children && <div className="small">{children}</div>}
    </div>
  )
}

export function Problem({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="problem" role="alert">
      <AlertTriangle size={20} style={{ flex: 'none', marginTop: 2 }} />
      <div style={{ flex: 1 }}>
        <b>Couldn’t load this.</b>
        <span className="small">{message}</span>
      </div>
      {retry && (
        <button className="btn sm" onClick={retry}>
          <RotateCw size={14} /> Try again
        </button>
      )}
    </div>
  )
}

export function Rows({ n = 6 }: { n?: number }) {
  return (
    <div className="loading-rows" aria-busy="true" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="skeleton" style={{ height: 22, width: `${90 - (i % 3) * 12}%` }} />
      ))}
    </div>
  )
}

/* ── Inputs ────────────────────────────────────────────────────────── */

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="searchbox">
      <span className="sr">{placeholder}</span>
      <Search size={16} />
      <input className="input" type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="tabs" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count != null && <span className="n">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Switch({ checked, onChange, label: text }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <span className="switch">
      <input type="checkbox" role="switch" aria-label={text} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span />
    </span>
  )
}

export function Field({ label: text, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{text}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function Avatar({ name }: { name?: string }) {
  return <span className="avatar" aria-hidden>{initials(name)}</span>
}

export function Stars({ n }: { n: number }) {
  return (
    <span className="stars" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={13} fill={i < Math.round(n) ? 'currentColor' : 'none'} style={{ display: 'inline', verticalAlign: -2 }} />
      ))}
    </span>
  )
}

export function Pager({ page, onPage }: { page?: Page; onPage: (n: number) => void }) {
  if (!page || page.pages <= 1) return null
  return (
    <div className="pager">
      <span>
        Page {page.page} of {page.pages} · {page.total} in total
      </span>
      <div className="row">
        <button className="btn sm icon" aria-label="Previous page" disabled={page.page <= 1} onClick={() => onPage(page.page - 1)}>
          <ChevronLeft size={16} />
        </button>
        <button className="btn sm icon" aria-label="Next page" disabled={page.page >= page.pages} onClick={() => onPage(page.page + 1)}>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

/* ── Drawer ────────────────────────────────────────────────────────── */

export function Drawer({ open, onClose, title, sub, children, foot }: { open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; foot?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const last = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      last?.focus?.()
    }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" tabIndex={-1} ref={ref}>
        <div className="drawer-head">
          <div style={{ minWidth: 0 }}>
            <h2>{title}</h2>
            {sub && <p>{sub}</p>}
          </div>
          <button className="btn quiet icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
        {foot && <div className="drawer-foot">{foot}</div>}
      </aside>
    </>,
    document.body,
  )
}

/* ── Confirm dialog (call `confirm({...})` from anywhere) ──────────── */

interface Ask {
  title: string
  body?: string
  yes: string
  danger?: boolean
  reason?: string
  resolve: (v: false | { reason: string }) => void
}
const useAsk = create<{ ask: Ask | null }>(() => ({ ask: null }))

export function confirm(o: Omit<Ask, 'resolve'>): Promise<false | { reason: string }> {
  return new Promise((resolve) => useAsk.setState({ ask: { ...o, resolve } }))
}

export function ConfirmHost() {
  const ask = useAsk((s) => s.ask)
  const [reason, setReason] = useState('')
  useEffect(() => setReason(''), [ask])
  if (!ask) return null
  const close = (v: false | { reason: string }) => {
    ask.resolve(v)
    useAsk.setState({ ask: null })
  }
  const needsReason = ask.reason !== undefined
  return createPortal(
    <div className="dialog-wrap">
      <div className="scrim" onClick={() => close(false)} />
      <form
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        onSubmit={(e) => {
          e.preventDefault()
          close({ reason: reason.trim() })
        }}
      >
        <h2>{ask.title}</h2>
        {ask.body && <p>{ask.body}</p>}
        {needsReason && (
          <div style={{ marginBottom: 18, marginTop: ask.body ? 0 : 14 }}>
            <Field label={ask.reason!}>
              <textarea className="textarea" autoFocus required value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          </div>
        )}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={() => close(false)}>
            Keep as is
          </button>
          <button type="submit" autoFocus={!needsReason} className={`btn ${ask.danger ? 'solid-danger' : 'primary'}`}>
            {ask.yes}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}

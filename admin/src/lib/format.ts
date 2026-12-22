import { format, formatDistanceToNowStrict, isToday, isYesterday } from 'date-fns'

const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('en-NG', { notation: 'compact', maximumFractionDigits: 1 })
const plain = new Intl.NumberFormat('en-NG')

export const money = (n?: number | null) => naira.format(Number(n) || 0)
export const moneyShort = (n?: number | null) => `₦${compact.format(Number(n) || 0)}`
export const num = (n?: number | null) => plain.format(Number(n) || 0)

const toDate = (d?: string | Date | null) => (d ? new Date(d) : null)

export const when = (d?: string | Date | null) => {
  const date = toDate(d)
  if (!date || isNaN(+date)) return '—'
  if (isToday(date)) return `Today, ${format(date, 'h:mm a')}`
  if (isYesterday(date)) return `Yesterday, ${format(date, 'h:mm a')}`
  return format(date, 'd MMM yyyy')
}

export const ago = (d?: string | Date | null) => {
  const date = toDate(d)
  if (!date || isNaN(+date)) return '—'
  if (Date.now() - +date < 60_000) return 'just now'
  return formatDistanceToNowStrict(date, { addSuffix: true })
}

export const fullDate = (d?: string | Date | null) => {
  const date = toDate(d)
  if (!date || isNaN(+date)) return '—'
  return format(date, "d MMM yyyy, h:mm a")
}

export const shortId = (id?: string) => (id ? `#${String(id).slice(-6).toUpperCase()}` : '—')

export const initials = (name?: string) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')

export const label = (s?: string) => (s ? s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '—')

/** The populated customer on an order may be an object, an id, or missing. */
export const customerOf = (o: any): { name: string; email: string; id?: string } => {
  const u = o?.userId
  if (u && typeof u === 'object') return { name: u.name || 'Customer', email: u.email || '', id: u.id || u._id }
  return { name: o?.customerName || 'Customer', email: '', id: typeof u === 'string' ? u : undefined }
}

export const effectivePrice = (p: any) => {
  const discount = Number(p?.discount) || 0
  const expired = p?.discountExpiresAt && new Date(p.discountExpiresAt) < new Date()
  return discount > 0 && !expired ? Math.round(p.price * (1 - discount / 100)) : p?.price ?? 0
}

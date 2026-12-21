import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Package, Ship, Truck, Warehouse } from 'lucide-react'
import { subDays, format } from 'date-fns'
import { api } from '@/lib/api'
import { ago, customerOf, money, num } from '@/lib/format'
import { useAuth } from '@/lib/auth'
import { Head, Problem } from '@/ui/kit'
import { RevenueColumns, type Point } from '@/ui/charts'

const STATIONS = [
  { key: 'pending', name: 'Placed', icon: Package, note: 'waiting for you to start' },
  { key: 'processing', name: 'Processing', icon: Warehouse, note: 'being packed or sourced' },
  { key: 'shipped', name: 'Shipped', icon: Ship, note: 'on the way to the customer' },
  { key: 'delivered', name: 'Delivered', icon: Check, note: 'completed' },
] as const

const STALE_HOURS: Record<string, number> = { pending: 24, processing: 72, shipped: 24 * 21 }

interface Station {
  orders: any[]
  total: number
}

export default function Floor() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [stations, setStations] = useState<Record<string, Station> | null>(null)
  const [sums, setSums] = useState<Record<string, number>>({})
  const [queue, setQueue] = useState<any[] | null>(null)
  const [revenue, setRevenue] = useState<Point[] | null>(null)
  const [sellers, setSellers] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const lanes = await Promise.all(STATIONS.map((s) => api.get('/orders', { status: s.key, limit: 5 })))
      if (!alive) return
      if (lanes.every((l) => !l.ok)) return setError(lanes[0]!.message || 'The orders service didn’t answer.')
      setError(null)
      const next: Record<string, Station> = {}
      STATIONS.forEach((s, i) => {
        const l = lanes[i]!
        next[s.key] = { orders: l.ok ? l.data : [], total: l.page?.total ?? (l.data?.length || 0) }
      })
      setStations(next)

      const [stats, cancelled] = await Promise.all([api.get('/analytics/orders'), api.get('/orders', { status: 'cancelled', limit: 1 })])
      if (!alive) return
      const s: Record<string, number> = { cancelled: cancelled.page?.total ?? 0 }
      ;(stats.data?.byStatus || []).forEach((b: any) => (s[`sum:${b._id}`] = b.totalAmount))
      setSums(s)
    })()

    ;(async () => {
      const [refunds, tickets, reports, flagged, stock, unread] = await Promise.all([
        api.get('/refunds', { status: 'pending', limit: 1 }),
        api.get('/tickets', { status: 'open', limit: 50 }),
        api.get('/reports', { status: 'pending', limit: 1 }),
        api.get('/reviews/admin/all', { flagged: 'true', limit: 1 }),
        api.get('/analytics/products'),
        api.get('/messages/unread-count'),
      ])
      if (!alive) return
      const total = (r: any) => (r.ok ? r.page?.total ?? (Array.isArray(r.data) ? r.data.length : 0) : 0)
      const urgentTickets = tickets.ok ? (tickets.data || []).filter((t: any) => t.priority === 'urgent' || t.priority === 'high').length : 0
      const out = (stock.data?.lowStockProducts || []).filter((p: any) => p.stock === 0).length
      setQueue([
        { n: total(refunds), to: '/care/refunds', what: 'refund requests to decide', sub: 'Customers are waiting on an answer', urgent: true },
        { n: total(tickets), to: '/care/tickets', what: 'open support tickets', sub: urgentTickets ? `${urgentTickets} marked high or urgent` : 'None marked urgent', urgent: urgentTickets > 0 },
        { n: Number(unread.data?.unreadCount ?? unread.data?.count ?? 0), to: '/messages', what: 'unread customer messages', sub: 'Chats and quote requests' },
        { n: (stock.data?.lowStockProducts || []).length, to: '/products?stock=low', what: 'products running low', sub: out ? `${out} completely out of stock` : 'Fewer than 10 units left', urgent: out > 0 },
        { n: total(reports), to: '/care/reports', what: 'reports to review', sub: 'Flagged by customers in the app' },
        { n: total(flagged), to: '/care/reviews', what: 'flagged reviews', sub: 'Hidden until you decide' },
      ])
    })()

    ;(async () => {
      const [rev, sold] = await Promise.all([
        api.get('/analytics/revenue', { startDate: format(subDays(new Date(), 13), 'yyyy-MM-dd'), groupBy: 'day' }),
        api.get('/analytics/most-sold-products', { timeframe: '7d', limit: 5 }),
      ])
      if (!alive) return
      setRevenue(rev.ok ? fillDays(rev.data || [], 14) : [])
      setSellers(sold.ok ? sold.data || [] : [])
    })()

    return () => {
      alive = false
    }
  }, [tick])

  const waiting = stations ? stations.pending!.total : 0
  const week = (revenue || []).slice(-7)
  const weekNet = week.reduce((s, p) => s + p.net, 0)
  const weekOrders = week.reduce((s, p) => s + p.orders, 0)
  const lastWeekNet = (revenue || []).slice(0, 7).reduce((s, p) => s + p.net, 0)
  const change = lastWeekNet ? Math.round(((weekNet - lastWeekNet) / lastWeekNet) * 100) : null
  const todo = (queue || []).filter((q) => q.n > 0)

  return (
    <>
      <Head
        title={`${greeting()}, ${user?.name?.split(' ')[0] || 'there'}`}
        note={
          stations
            ? waiting
              ? `${waiting} ${waiting === 1 ? 'order is' : 'orders are'} waiting to be started, and ${todo.length ? `${todo.length} other things need a decision` : 'nothing else needs you'}.`
              : 'No new orders are waiting. Here’s where everything stands.'
            : 'Checking where everything stands…'
        }
      >
        <button className="btn" onClick={() => setTick((t) => t + 1)}>
          Refresh
        </button>
        <Link className="btn primary" to="/products/new">
          Add a product
        </Link>
      </Head>

      {error && <Problem message={error} retry={() => setTick((t) => t + 1)} />}

      <section className="route" aria-label="Where orders are">
        <div className="route-head">
          <h2>Where orders are right now</h2>
          <Link to="/orders" className="small">
            Open all orders
          </Link>
        </div>
        <div className="route-track">
          <div className="route-line" />
          {STATIONS.map((s) => {
            const st = stations?.[s.key]
            const Icon = s.icon
            return (
              <div key={s.key} className={`station ${s.key === 'pending' && st?.total ? 'hot' : ''}`}>
                <div className="station-dot">
                  <Icon size={14} strokeWidth={2.4} />
                </div>
                <div className="station-name">
                  <Link to={`/orders?status=${s.key}`}>{s.name}</Link>
                </div>
                <div className="station-count">{st ? num(st.total) : <span className="skeleton" style={{ display: 'inline-block', width: 60, height: 40 }} />}</div>
                <div className="station-sum">{sums[`sum:${s.key}`] != null ? money(sums[`sum:${s.key}`]) : <span className="faint">{s.note}</span>}</div>
                <div className="cargo">
                  {st?.orders.slice(0, 4).map((o) => {
                    const hours = (Date.now() - +new Date(o.updatedAt || o.createdAt)) / 36e5
                    const stale = STALE_HOURS[s.key] != null && hours > STALE_HOURS[s.key]!
                    return (
                      <button key={o.id} className={`crate ${stale ? 'stale' : ''}`} onClick={() => nav(`/orders/${o.id}`)}>
                        <b className="clip">{customerOf(o).name}</b>
                        <span className="money">{money(o.totalAmount)}</span>
                        <small>
                          {o.orderId || `#${String(o.id).slice(-6).toUpperCase()}`} · {stale ? `stuck here ${ago(o.updatedAt || o.createdAt).replace(' ago', '')}` : ago(o.createdAt)}
                        </small>
                      </button>
                    )
                  })}
                  {st && st.total > 4 && (
                    <Link to={`/orders?status=${s.key}`} className="small" style={{ paddingLeft: 4 }}>
                      {st.total - 4} more
                    </Link>
                  )}
                  {st && st.total === 0 && <span className="small faint">Nothing here.</span>}
                </div>
              </div>
            )
          })}
        </div>
        <div className="route-foot">
          <span>
            <Truck size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
            Highlighted orders have sat at one stage longer than usual.
          </span>
          {sums.cancelled ? (
            <span>
              <b>{sums.cancelled}</b> cancelled in total · <Link to="/orders?status=cancelled">view</Link>
            </span>
          ) : null}
        </div>
      </section>

      <div className="floor-grid">
        <section className="panel" aria-label="Needs a decision">
          <div className="panel-head">
            <h2>Needs you</h2>
            <span className="small faint">{queue ? `${todo.length} of ${queue.length} have something waiting` : ''}</span>
          </div>
          {!queue ? (
            <div className="stack">{[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 44 }} />)}</div>
          ) : todo.length === 0 ? (
            <div className="queue-clear">All clear. No refunds, tickets, reports or low stock waiting.</div>
          ) : (
            <ul className="queue">
              {[...todo].sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent)).map((q) => (
                <li key={q.to} className={q.urgent ? 'urgent' : 'some'}>
                  <Link to={q.to}>
                    <span className="qn">{q.n}</span>
                    <span>
                      <b>{q.what}</b>
                      <small>{q.sub}</small>
                    </span>
                    <span className="small faint">Open</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-label="Money this week">
          <div className="panel-head">
            <h2>Money, last 7 days</h2>
            <Link to="/money" className="small">
              Full breakdown
            </Link>
          </div>
          <dl className="tally">
            <div>
              <dt>Kept after refunds</dt>
              <dd className="money">{money(weekNet)}</dd>
            </div>
            <div>
              <dt>Orders</dt>
              <dd>{num(weekOrders)}</dd>
            </div>
            <div>
              <dt>Against the week before</dt>
              <dd style={{ color: change == null ? undefined : change >= 0 ? 'var(--leaf)' : 'var(--signal)' }}>{change == null ? '—' : `${change > 0 ? '+' : ''}${change}%`}</dd>
            </div>
          </dl>
          {revenue ? <RevenueColumns points={revenue.slice(-7)} height={170} labelEvery={1} /> : <div className="skeleton" style={{ height: 170 }} />}
          {sellers.length > 0 && (
            <>
              <h3 style={{ margin: '20px 0 10px' }}>Selling most this week</h3>
              <div className="lines">
                {sellers.slice(0, 4).map((p: any) => (
                  <div className="line" key={p.id}>
                    <img className="thumb" src={p.images?.[0]} alt="" />
                    <span className="clip">{p.name}</span>
                    <span className="small">
                      <b>{num(p.totalQuantitySold)}</b> sold
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </>
  )
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function fillDays(rows: Point[], days: number): Point[] {
  const map = new Map(rows.map((r) => [String(r.date).slice(0, 10), r]))
  return Array.from({ length: days }, (_, i) => {
    const d = format(subDays(new Date(), days - 1 - i), 'yyyy-MM-dd')
    return map.get(d) || { date: d, gross: 0, refunded: 0, net: 0, orders: 0 }
  })
}

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PackageOpen } from 'lucide-react'
import { api } from '@/lib/api'
import { customerOf, fullDate, label, money, when } from '@/lib/format'
import { useAction, useDebounced, useLoad } from '@/lib/hooks'
import { Drawer, Empty, Head, Pager, Problem, Rows, SearchBox, Stamp, Tabs, confirm } from '@/ui/kit'

const FILTERS = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const
type Filter = (typeof FILTERS)[number]
const NAMES: Record<Filter, string> = { all: 'All', pending: 'Placed', processing: 'Processing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' }

export default function Orders() {
  const [params, setParams] = useSearchParams()
  const { id } = useParams()
  const nav = useNavigate()
  const status = (params.get('status') as Filter) || 'all'
  const [q, setQ] = useState(params.get('q') || '')
  const [pageNo, setPageNo] = useState(1)
  const query = useDebounced(q)
  const [counts, setCounts] = useState<Record<string, number>>({})

  useEffect(() => setPageNo(1), [status, query])
  useEffect(() => {
    api.get('/analytics/orders').then((r) => {
      if (!r.ok) return
      const c: Record<string, number> = { all: r.data.totalOrders }
      ;(r.data.byStatus || []).forEach((b: any) => (c[b._id] = b.count))
      setCounts(c)
    })
  }, [])

  const list = useLoad(
    () =>
      query.trim()
        ? api.get('/search/orders', { q: query.trim(), limit: 50 })
        : api.get('/orders', { status: status === 'all' ? undefined : status, page: pageNo, limit: 20 }),
    [status, query, pageNo],
  )
  const rows: any[] = (list.data as any[]) || []
  const shown = query.trim() && status !== 'all' ? rows.filter((o) => o.status === status) : rows

  return (
    <>
      <Head title="Orders" note="Move each order along as it’s packed, shipped and delivered. Customers get a notification at every step." />
      <div className="toolbar">
        <Tabs
          value={status}
          onChange={(v) => setParams(v === 'all' ? {} : { status: v })}
          options={FILTERS.map((f) => ({ value: f, label: NAMES[f], count: counts[f] }))}
        />
        <SearchBox value={q} onChange={setQ} placeholder="Order number, customer name or email" />
      </div>

      {list.error ? (
        <Problem message={list.error} retry={() => list.reload()} />
      ) : (
        <div className="sheet">
          {list.loading && !list.data ? (
            <Rows />
          ) : shown.length === 0 ? (
            <Empty title={query ? `No orders match “${query}”` : `No ${status === 'all' ? '' : NAMES[status].toLowerCase() + ' '}orders`} icon={<PackageOpen size={30} />}>
              {query ? 'Try the full order number, or the customer’s email.' : 'New orders from the app will show up here.'}
            </Empty>
          ) : (
            <div className="ledger-wrap">
              <table className="ledger">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th className="hide-sm">Items</th>
                    <th className="r">Total</th>
                    <th className="hide-sm">Payment</th>
                    <th>Stage</th>
                    <th className="hide-sm">Placed</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((o) => {
                    const c = customerOf(o)
                    const qty = (o.items || []).reduce((s: number, it: any) => s + (it.quantity || 0), 0)
                    return (
                      <tr key={o.id} className="click" onClick={() => nav(`/orders/${o.id}${location.search}`)}>
                        <td>
                          <Link className="ref" to={`/orders/${o.id}${location.search}`} onClick={(e) => e.stopPropagation()}>
                            {o.orderId || `#${String(o.id).slice(-6).toUpperCase()}`}
                          </Link>
                        </td>
                        <td>
                          <div className="who">
                            <div style={{ minWidth: 0 }}>
                              <b className="clip">{c.name}</b>
                              <small className="clip">{c.email}</small>
                            </div>
                          </div>
                        </td>
                        <td className="hide-sm muted">
                          {qty} {qty === 1 ? 'unit' : 'units'} · {o.items?.length || 0} {o.items?.length === 1 ? 'product' : 'products'}
                        </td>
                        <td className="r money">{money(o.totalAmount)}</td>
                        <td className="hide-sm">
                          <span className="small muted">{o.paymentMethod || '—'}</span>
                          <br />
                          <Stamp status={o.paymentStatus === 'completed' ? 'completed' : o.paymentStatus}>{payLabel(o.paymentStatus)}</Stamp>
                        </td>
                        <td>
                          <Stamp status={o.status}>{NAMES[o.status as Filter] || label(o.status)}</Stamp>
                        </td>
                        <td className="hide-sm muted small">{when(o.createdAt)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {!query && <Pager page={list.page} onPage={setPageNo} />}
        </div>
      )}

      <OrderDrawer id={id} onClose={() => nav(`/orders${location.search}`)} onChanged={() => list.reload(true)} />
    </>
  )
}

const payLabel = (s?: string) => ({ pending: 'Unpaid', completed: 'Paid', failed: 'Failed', refunded: 'Refunded' } as Record<string, string>)[s || ''] || label(s)

const JOURNEY = ['pending', 'processing', 'shipped', 'delivered'] as const

export function OrderDrawer({ id, onClose, onChanged }: { id?: string; onClose: () => void; onChanged?: () => void }) {
  const order = useLoad(() => (id ? api.get(`/orders/${id}`) : Promise.resolve({ ok: true, data: null })), [id])
  const o: any = order.data
  const { busy, run } = useAction()
  const [tracking, setTracking] = useState('')
  useEffect(() => setTracking(o?.trackingNumber || ''), [o?.trackingNumber])

  async function move(status: string) {
    if (status === 'cancelled') {
      const ok = await confirm({ title: 'Cancel this order?', body: 'The customer will be told their order was cancelled. You can’t move it forward again afterwards.', yes: 'Cancel order', danger: true })
      if (!ok) return
    }
    if (status === 'shipped' && !tracking.trim()) {
      const ok = await confirm({ title: 'Ship without a tracking number?', body: 'Customers check tracking numbers most when an order is on its way. You can add one now or later.', yes: 'Mark shipped anyway' })
      if (!ok) return
    }
    const res = await run(() => api.patch(`/orders/${o.id}/status`, { status }), `Order marked ${status === 'pending' ? 'placed' : status}`)
    if (res.ok) {
      order.setData({ ...o, ...(res.data || {}), status, userId: o.userId })
      onChanged?.()
    }
  }

  async function saveTracking() {
    const res = await run(() => api.patch(`/orders/${o.id}/tracking`, { trackingNumber: tracking.trim() }), 'Tracking number saved')
    if (res.ok) {
      order.setData({ ...o, trackingNumber: tracking.trim() })
      onChanged?.()
    }
  }

  const c = o ? customerOf(o) : null
  const at = o ? JOURNEY.indexOf(o.status) : -1
  const closed = o?.status === 'cancelled' || o?.status === 'delivered'

  return (
    <Drawer
      open={!!id}
      onClose={onClose}
      title={o ? o.orderId || `Order #${String(o.id).slice(-6).toUpperCase()}` : 'Order'}
      sub={o ? `Placed ${fullDate(o.createdAt)}` : undefined}
      foot={
        o && !closed ? (
          <button className="btn danger" disabled={busy} onClick={() => move('cancelled')}>
            Cancel order
          </button>
        ) : undefined
      }
    >
      {order.error && <Problem message={order.error} retry={() => order.reload()} />}
      {!o && !order.error && <Rows n={8} />}
      {o && (
        <>
          <div className="block">
            <div className="spread" style={{ marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Stage</h3>
              {o.status === 'cancelled' && <Stamp status="cancelled" />}
            </div>
            <div className="journey" role="group" aria-label="Order stage">
              {JOURNEY.map((s, i) => (
                <button
                  key={s}
                  className={i < at ? 'past' : i === at ? 'now' : ''}
                  disabled={busy || o.status === 'cancelled' || i === at}
                  aria-pressed={i === at}
                  onClick={() => move(s)}
                >
                  {NAMES[s]}
                </button>
              ))}
            </div>
            {!closed && at >= 0 && at < 3 && (
              <p className="small faint" style={{ marginTop: 10 }}>
                Next: mark it {NAMES[JOURNEY[at + 1]!].toLowerCase()} when it’s ready. The customer is notified.
              </p>
            )}
          </div>

          <div className="block">
            <h3>Tracking number</h3>
            <div className="row">
              <input className="input" placeholder="e.g. container or courier number" value={tracking} onChange={(e) => setTracking(e.target.value)} />
              <button className="btn" disabled={busy || tracking.trim() === (o.trackingNumber || '')} onClick={saveTracking}>
                Save
              </button>
            </div>
          </div>

          <div className="block">
            <h3>Items</h3>
            <div className="lines">
              {(o.items || []).map((it: any, i: number) => (
                <div className="line" key={i}>
                  <img className="thumb" src={it.productImage} alt="" />
                  <div style={{ minWidth: 0 }}>
                    <div className="clip">{it.productName}</div>
                    <small className="faint">
                      {it.quantity} × {money(it.price)}
                    </small>
                  </div>
                  <span className="money">{money(it.subtotal ?? it.price * it.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="total-line">
              <span>Total</span>
              <span className="money">{money(o.totalAmount)}</span>
            </div>
          </div>

          <div className="block">
            <h3>Customer and delivery</h3>
            <dl className="facts">
              <dt>Customer</dt>
              <dd>{c?.id ? <Link to={`/customers/${c.id}`}>{c.name}</Link> : c?.name}</dd>
              {c?.email && (
                <>
                  <dt>Email</dt>
                  <dd>
                    <a href={`mailto:${c.email}`}>{c.email}</a>
                  </dd>
                </>
              )}
              <dt>Deliver to</dt>
              <dd>{[o.deliveryAddress?.street, o.deliveryAddress?.city, o.deliveryAddress?.state, o.deliveryAddress?.country].filter(Boolean).join(', ') || '—'}</dd>
              <dt>Payment</dt>
              <dd>
                {o.paymentMethod || '—'} · {payLabel(o.paymentStatus)}
              </dd>
              {o.deliveredAt && (
                <>
                  <dt>Delivered</dt>
                  <dd>{fullDate(o.deliveredAt)}</dd>
                </>
              )}
            </dl>
            {o.notes && (
              <div className="quote" style={{ marginTop: 12 }}>
                {o.notes}
              </div>
            )}
          </div>
        </>
      )}
    </Drawer>
  )
}

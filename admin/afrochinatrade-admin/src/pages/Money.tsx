import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, subDays, subMonths } from 'date-fns'
import { api } from '@/lib/api'
import { label, money, num } from '@/lib/format'
import { useLoad } from '@/lib/hooks'
import { Head, Problem, Stamp, Tabs } from '@/ui/kit'
import { RevenueColumns, type Point } from '@/ui/charts'

type Range = '7d' | '30d' | '90d' | '12m'
const RANGES: Record<Range, { label: string; start: () => Date; groupBy: string; sold: string }> = {
  '7d': { label: 'Last 7 days', start: () => subDays(new Date(), 6), groupBy: 'day', sold: '7d' },
  '30d': { label: 'Last 30 days', start: () => subDays(new Date(), 29), groupBy: 'day', sold: '30d' },
  '90d': { label: 'Last 90 days', start: () => subDays(new Date(), 89), groupBy: 'week', sold: '90d' },
  '12m': { label: 'Last 12 months', start: () => subMonths(new Date(), 11), groupBy: 'month', sold: 'all' },
}

export default function Money() {
  const [range, setRange] = useState<Range>('30d')
  const r = RANGES[range]
  const startDate = format(r.start(), 'yyyy-MM-dd')
  const revenue = useLoad(() => api.get('/analytics/revenue', { startDate, groupBy: r.groupBy }), [range])
  const orders = useLoad(() => api.get('/analytics/orders', { startDate }), [range])
  const sold = useLoad(() => api.get('/analytics/most-sold-products', { timeframe: r.sold, limit: 10 }), [range])
  const refunds = useLoad(() => api.get('/refunds/stats'), [])
  const stock = useLoad(() => api.get('/analytics/products'), [])

  const points: Point[] = useMemo(() => {
    const rows: Point[] = ((revenue.data as any[]) || []).map((p: any) => ({ date: p.date ?? p._id, gross: p.gross ?? p.total ?? 0, refunded: p.refunded ?? 0, net: p.net ?? p.total ?? 0, orders: p.orders ?? p.count ?? 0 }))
    if (r.groupBy !== 'day') return rows
    const map = new Map(rows.map((p) => [String(p.date).slice(0, 10), p]))
    const days = range === '7d' ? 7 : 30
    return Array.from({ length: days }, (_, i) => {
      const d = format(subDays(new Date(), days - 1 - i), 'yyyy-MM-dd')
      return map.get(d) || { date: d, gross: 0, refunded: 0, net: 0, orders: 0 }
    })
  }, [revenue.data, range, r.groupBy])

  const gross = points.reduce((s, p) => s + p.gross, 0)
  const refunded = points.reduce((s, p) => s + p.refunded, 0)
  const count = points.reduce((s, p) => s + p.orders, 0)
  const byStatus: any[] = orders.data?.byStatus || []
  const maxStatus = Math.max(1, ...byStatus.map((b) => b.totalAmount || 0))
  const soldRows: any[] = (sold.data as any[]) || []
  const maxSold = Math.max(1, ...soldRows.map((p) => p.totalQuantitySold || 0))
  const low: any[] = stock.data?.lowStockProducts || []

  return (
    <>
      <Head title="Money" note="What the store has taken in, what went back to customers as refunds, and what’s selling.">
        <Tabs value={range} onChange={setRange} options={(Object.keys(RANGES) as Range[]).map((k) => ({ value: k, label: RANGES[k].label }))} />
      </Head>

      {revenue.error && <Problem message={revenue.error} retry={() => revenue.reload()} />}

      <section className="panel">
        <dl className="tally" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div>
            <dt>Taken in</dt>
            <dd className="money">{money(gross)}</dd>
          </div>
          <div>
            <dt>Refunded</dt>
            <dd style={{ color: refunded ? 'var(--alert)' : undefined }}>{money(refunded)}</dd>
          </div>
          <div>
            <dt>Orders (not cancelled)</dt>
            <dd>{num(count)}</dd>
          </div>
          <div>
            <dt>Average order</dt>
            <dd>{count ? money(gross / count) : '—'}</dd>
          </div>
        </dl>
        {revenue.loading && !revenue.data ? <div className="skeleton" style={{ height: 240 }} /> : <RevenueColumns points={points} height={240} />}
        <p className="small faint" style={{ marginTop: 10 }}>
          Totals count every order that wasn’t cancelled, paid or not. Payment isn’t collected in the app yet, so check bank transfers against “Paid” orders.
        </p>
      </section>

      <div className="floor-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Best sellers</h2>
            <span className="small faint">by units sold</span>
          </div>
          {soldRows.length === 0 ? (
            <p className="muted small">No sales in this period.</p>
          ) : (
            <div className="bars">
              {soldRows.map((p) => (
                <div className="bar-row" key={p.id}>
                  <div style={{ minWidth: 0 }}>
                    <Link to={`/products/${p.id}/edit`} className="clip" style={{ display: 'block', color: 'var(--ink)', textDecoration: 'none' }}>
                      {p.name}
                    </Link>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${(p.totalQuantitySold / maxSold) * 100}%` }} />
                    </div>
                  </div>
                  <div className="right small">
                    <b>{num(p.totalQuantitySold)}</b> units
                    <div className="money">{money(p.totalRevenue)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="stack" style={{ gap: 22 }}>
          <section className="panel">
            <div className="panel-head">
              <h2>Order value by stage</h2>
            </div>
            <div className="bars">
              {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => {
                const b = byStatus.find((x) => x._id === s) || { count: 0, totalAmount: 0 }
                return (
                  <div className="bar-row" key={s}>
                    <div>
                      <Link to={`/orders?status=${s}`} style={{ color: 'var(--ink)', textDecoration: 'none' }}>
                        {s === 'pending' ? 'Placed' : label(s)}
                      </Link>{' '}
                      <span className="faint small">{b.count} orders</span>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${(b.totalAmount / maxStatus) * 100}%`, background: s === 'cancelled' ? 'var(--chart-refund)' : 'var(--chart-kept)' }} />
                      </div>
                    </div>
                    <div className="right small money">{money(b.totalAmount)}</div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Refunds, all time</h2>
              <Link to="/care/refunds" className="small">Open refunds</Link>
            </div>
            <div className="lines">
              {['pending', 'approved', 'processed', 'rejected'].map((s) => {
                const b = refunds.data?.byStatus?.[s]
                return (
                  <div key={s} className="spread small">
                    <Stamp status={s}>{s === 'processed' ? 'Paid back' : s === 'pending' ? 'To decide' : undefined}</Stamp>
                    <span>
                      {b?.count ?? 0} · <b>{money(b?.totalAmount)}</b>
                    </span>
                  </div>
                )
              })}
            </div>
          </section>

          {low.length > 0 && (
            <section className="panel">
              <div className="panel-head">
                <h2>Running low</h2>
                <Link to="/products?stock=low" className="small">See all</Link>
              </div>
              <div className="lines">
                {low.slice(0, 6).map((p) => (
                  <Link key={p.id} to={`/products/${p.id}/edit`} className="line" style={{ color: 'inherit', textDecoration: 'none' }}>
                    <img className="thumb" src={p.images?.[0]} alt="" />
                    <span className="clip">{p.name}</span>
                    {p.stock === 0 ? <Stamp status="cancelled">Sold out</Stamp> : <Stamp status="pending">{p.stock} left</Stamp>}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  )
}

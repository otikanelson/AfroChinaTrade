import { useEffect, useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { Flag, LifeBuoy, MessageSquareReply, Receipt, ShieldAlert, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { fullDate, label, money, when } from '@/lib/format'
import { useAction, useLoad } from '@/lib/hooks'
import { Drawer, Empty, Field, Head, Pager, Problem, Rows, Stamp, Stars, Tabs, confirm } from '@/ui/kit'

const TABS = [
  { key: 'refunds', label: 'Refunds' },
  { key: 'tickets', label: 'Support tickets' },
  { key: 'reports', label: 'Reports' },
  { key: 'reviews', label: 'Reviews' },
]

export default function Care() {
  const { tab = 'refunds' } = useParams()
  const [waiting, setWaiting] = useState<Record<string, number>>({})

  useEffect(() => {
    Promise.all([
      api.get('/refunds', { status: 'pending', limit: 1 }),
      api.get('/tickets', { status: 'open', limit: 1 }),
      api.get('/reports', { status: 'pending', limit: 1 }),
      api.get('/reviews/admin/all', { flagged: 'true', limit: 1 }),
    ]).then(([a, b, c, d]) => {
      const n = (r: any) => (r.ok ? r.page?.total ?? (r.data || []).length : 0)
      setWaiting({ refunds: n(a), tickets: n(b), reports: n(c), reviews: n(d) })
    })
  }, [tab])

  return (
    <>
      <Head title="Care" note="Requests from customers that need a person to decide: money back, problems, reports and reviews." />
      <nav className="section-tabs" aria-label="Care sections">
        {TABS.map((t) => (
          <NavLink key={t.key} to={`/care/${t.key}`} className={tab === t.key ? 'on' : ''}>
            {t.label}
            {waiting[t.key] ? <span className="pip">{waiting[t.key]} waiting</span> : null}
          </NavLink>
        ))}
      </nav>
      {tab === 'refunds' && <Refunds />}
      {tab === 'tickets' && <Tickets />}
      {tab === 'reports' && <Reports />}
      {tab === 'reviews' && <Reviews />}
    </>
  )
}

/* ── Refunds ───────────────────────────────────────────────────────── */

function Refunds() {
  const [status, setStatus] = useState('pending')
  const [pageNo, setPageNo] = useState(1)
  useEffect(() => setPageNo(1), [status])
  const list = useLoad(() => api.get('/refunds', { status: status === 'all' ? undefined : status, page: pageNo, limit: 20 }), [status, pageNo])
  const stats = useLoad(() => api.get('/refunds/stats'), [])
  const { busy, run } = useAction()
  const by = stats.data?.byStatus || {}

  async function decide(r: any, next: 'approved' | 'rejected' | 'processed') {
    let adminNotes = r.adminNotes || ''
    if (next === 'rejected') {
      const ok = await confirm({ title: 'Reject this refund?', body: 'The customer is notified and sees your reason.', yes: 'Reject refund', danger: true, reason: 'Reason for the customer' })
      if (!ok) return
      adminNotes = ok.reason
    }
    if (next === 'processed') {
      const ok = await confirm({ title: `Mark ${money(r.amount)} as paid back?`, body: 'Only do this once the money has left your account. It can’t be undone.', yes: 'Mark refunded' })
      if (!ok) return
    }
    const done = { approved: 'Refund approved. Pay it back, then mark it refunded.', rejected: 'Refund rejected', processed: 'Refund marked as paid back' }[next]
    const res = await run(() => api.patch(`/refunds/${r.id}/status`, { status: next, adminNotes }), done)
    if (res.ok) (list.reload(true), stats.reload(true))
  }

  const rows: any[] = (list.data as any[]) || []

  return (
    <>
      <div className="toolbar">
        <Tabs
          value={status}
          onChange={setStatus}
          options={[
            { value: 'pending', label: 'To decide', count: by.pending?.count },
            { value: 'approved', label: 'Approved, not yet paid', count: by.approved?.count },
            { value: 'processed', label: 'Paid back', count: by.processed?.count },
            { value: 'rejected', label: 'Rejected', count: by.rejected?.count },
            { value: 'all', label: 'All' },
          ]}
        />
        {stats.data?.total && (
          <span className="small muted">
            {money(stats.data.total.totalAmount)} requested across {stats.data.total.totalRefunds} refunds
          </span>
        )}
      </div>
      {list.error ? (
        <Problem message={list.error} retry={() => list.reload()} />
      ) : list.loading && !list.data ? (
        <Rows />
      ) : rows.length === 0 ? (
        <div className="sheet">
          <Empty title={status === 'pending' ? 'No refunds waiting' : 'Nothing here'} icon={<Receipt size={30} />}>
            Customers request refunds from their order screen.
          </Empty>
        </div>
      ) : (
        <div className="card-list">
          {rows.map((r) => {
            const order = typeof r.orderId === 'object' ? r.orderId : null
            return (
              <article key={r.id} className="card-row">
                <div className="spread" style={{ flexWrap: 'wrap' }}>
                  <div className="row wrap">
                    <b style={{ font: '700 20px var(--display)' }} className="money">
                      {money(r.amount)}
                    </b>
                    <span className="muted small">
                      {r.type === 'partial' ? 'Partial refund' : 'Full refund'}
                      {order && (
                        <>
                          {' '}of <Link to={`/orders/${order.id}`}>{order.orderId || `#${String(order.id).slice(-6).toUpperCase()}`}</Link> ({money(order.totalAmount)})
                        </>
                      )}
                    </span>
                  </div>
                  <div className="row">
                    <span className="small faint">{when(r.createdAt)}</span>
                    <Stamp status={r.status}>{r.status === 'processed' ? 'Paid back' : undefined}</Stamp>
                  </div>
                </div>
                <div className="quote">{r.reason}</div>
                {r.adminNotes && r.status !== 'pending' && <p className="small muted">Note: {r.adminNotes}</p>}
                {(r.status === 'pending' || r.status === 'approved') && (
                  <div className="row wrap">
                    {r.status === 'pending' && (
                      <>
                        <button className="btn go sm" disabled={busy} onClick={() => decide(r, 'approved')}>
                          Approve
                        </button>
                        <button className="btn danger sm" disabled={busy} onClick={() => decide(r, 'rejected')}>
                          Reject
                        </button>
                      </>
                    )}
                    {r.status === 'approved' && (
                      <button className="btn primary sm" disabled={busy} onClick={() => decide(r, 'processed')}>
                        Mark as paid back
                      </button>
                    )}
                  </div>
                )}
              </article>
            )
          })}
          <Pager page={list.page} onPage={setPageNo} />
        </div>
      )}
    </>
  )
}

/* ── Tickets ───────────────────────────────────────────────────────── */

const PRIORITY_ORDER: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 }

function Tickets() {
  const [status, setStatus] = useState('open')
  const [open, setOpen] = useState<any | null>(null)
  const list = useLoad(() => api.get('/tickets', { status: status === 'all' ? undefined : status, limit: 50 }), [status])
  const rows = [...((list.data as any[]) || [])].sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9) || +new Date(b.createdAt) - +new Date(a.createdAt))

  return (
    <>
      <div className="toolbar">
        <Tabs
          value={status}
          onChange={setStatus}
          options={[
            { value: 'open', label: 'New' },
            { value: 'in_progress', label: 'Working on it' },
            { value: 'resolved', label: 'Resolved' },
            { value: 'closed', label: 'Closed' },
            { value: 'all', label: 'All' },
          ]}
        />
        <span className="small muted">Most urgent first</span>
      </div>
      {list.error ? (
        <Problem message={list.error} retry={() => list.reload()} />
      ) : (
        <div className="sheet">
          {list.loading && !list.data ? (
            <Rows />
          ) : rows.length === 0 ? (
            <Empty title="No tickets here" icon={<LifeBuoy size={30} />}>Customers open tickets from Help and support in the app.</Empty>
          ) : (
            <div className="ledger-wrap">
              <table className="ledger">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>From</th>
                    <th className="hide-sm">Topic</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th className="hide-sm">Opened</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t) => (
                    <tr key={t.id} className="click" onClick={() => setOpen(t)}>
                      <td>
                        <b>{t.subject}</b>
                        <div className="small faint">{t.ticketNumber}</div>
                      </td>
                      <td className="small">{t.userId?.name || '—'}</td>
                      <td className="hide-sm small muted">{label(t.category)}</td>
                      <td>
                        <Stamp status={t.priority} />
                      </td>
                      <td>
                        <Stamp status={t.status}>{t.status === 'open' ? 'New' : t.status === 'in_progress' ? 'Working on it' : undefined}</Stamp>
                      </td>
                      <td className="hide-sm small muted">{when(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      <TicketDrawer ticket={open} onClose={() => setOpen(null)} onSaved={() => list.reload(true)} />
    </>
  )
}

function TicketDrawer({ ticket, onClose, onSaved }: { ticket: any | null; onClose: () => void; onSaved: () => void }) {
  const [reply, setReply] = useState('')
  const [status, setStatus] = useState('in_progress')
  const [unsuspend, setUnsuspend] = useState(false)
  const { busy, run } = useAction()
  useEffect(() => {
    if (!ticket) return
    setReply(ticket.adminResponse || '')
    setStatus(ticket.status === 'open' ? 'resolved' : ticket.status)
    setUnsuspend(false)
  }, [ticket])
  const appeal = ticket?.isSuspensionAppeal || ticket?.category === 'suspension_appeal'

  return (
    <Drawer
      open={!!ticket}
      onClose={onClose}
      title={ticket?.subject}
      sub={ticket ? `${ticket.ticketNumber} · opened ${fullDate(ticket.createdAt)}` : undefined}
      foot={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" form="ticket-form" disabled={busy}>Send reply</button>
        </>
      }
    >
      {ticket && (
        <>
          <div className="block">
            <div className="spread" style={{ marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>{ticket.userId?.name || 'Customer'}</h3>
              <div className="row">
                <Stamp status={ticket.priority} />
                <span className="small muted">{label(ticket.category)}</span>
              </div>
            </div>
            <p style={{ whiteSpace: 'pre-wrap' }}>{ticket.description}</p>
            {ticket.appealReason && <div className="quote" style={{ marginTop: 10 }}>{ticket.appealReason}</div>}
            {ticket.userId?.id && (
              <Link to={`/customers/${ticket.userId.id}`} className="small" style={{ display: 'inline-block', marginTop: 10 }}>
                Open customer
              </Link>
            )}
          </div>
          <form
            id="ticket-form"
            className="block stack"
            onSubmit={async (e) => {
              e.preventDefault()
              const res = await run(() => api.put(`/tickets/${ticket.id}`, { status, adminResponse: reply.trim(), unsuspendUser: appeal && unsuspend }), 'Reply sent')
              if (res.ok) (onSaved(), onClose())
            }}
          >
            <Field label="Your reply" hint="The customer sees this in the app and gets a notification.">
              <textarea className="textarea" required rows={5} value={reply} onChange={(e) => setReply(e.target.value)} />
            </Field>
            <Field label="Then set the ticket to">
              <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="in_progress">Working on it</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </Field>
            {appeal && (
              <label className="check">
                <input type="checkbox" checked={unsuspend} onChange={(e) => setUnsuspend(e.target.checked)} /> Lift this customer’s suspension
              </label>
            )}
          </form>
        </>
      )}
    </Drawer>
  )
}

/* ── Reports ───────────────────────────────────────────────────────── */

function Reports() {
  const [status, setStatus] = useState('pending')
  const list = useLoad(() => api.get('/reports', { status: status === 'all' ? undefined : status, limit: 50 }), [status])
  const { busy, run } = useAction()
  const rows: any[] = (list.data as any[]) || []
  const set = async (r: any, next: string) => {
    const res = await run(() => api.patch(`/reports/${r.id}/status`, { status: next }), next === 'resolved' ? 'Report resolved' : next === 'dismissed' ? 'Report dismissed' : 'Marked as investigating')
    if (res.ok) list.reload(true)
  }
  const link = (r: any) => {
    const id = r.reportedEntityId?.id || r.reportedEntityId
    if (!id) return null
    const to = { product: `/products/${id}/edit`, user: `/customers/${id}`, order: `/orders/${id}`, review: '/care/reviews' }[r.reportedEntityType as string]
    return to ? <Link to={to} className="small">Open the reported {r.reportedEntityType}</Link> : null
  }
  return (
    <>
      <div className="toolbar">
        <Tabs
          value={status}
          onChange={setStatus}
          options={[
            { value: 'pending', label: 'New' },
            { value: 'investigating', label: 'Investigating' },
            { value: 'resolved', label: 'Resolved' },
            { value: 'dismissed', label: 'Dismissed' },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>
      {list.error ? (
        <Problem message={list.error} retry={() => list.reload()} />
      ) : list.loading && !list.data ? (
        <Rows />
      ) : rows.length === 0 ? (
        <div className="sheet">
          <Empty title="No reports here" icon={<ShieldAlert size={30} />}>Customers can report products, reviews and other users from the app.</Empty>
        </div>
      ) : (
        <div className="card-list">
          {rows.map((r) => (
            <article key={r.id} className="card-row">
              <div className="spread" style={{ flexWrap: 'wrap' }}>
                <div className="row wrap">
                  <Stamp status={r.type === 'fraud' || r.type === 'abuse' ? 'urgent' : 'pending'}>{label(r.type)}</Stamp>
                  <span className="small muted">
                    A {r.reportedEntityType} reported by {r.reporterName || 'a customer'} · {when(r.createdAt)}
                  </span>
                </div>
                <Stamp status={r.status === 'investigating' ? 'processing' : r.status}>{label(r.status === 'pending' ? 'new' : r.status)}</Stamp>
              </div>
              <b>{r.reportedContent}</b>
              {r.description && <p className="small muted">{r.description}</p>}
              <div className="spread" style={{ flexWrap: 'wrap' }}>
                {link(r) || <span />}
                {(r.status === 'pending' || r.status === 'investigating') && (
                  <div className="row">
                    {r.status === 'pending' && (
                      <button className="btn sm" disabled={busy} onClick={() => set(r, 'investigating')}>
                        Investigate
                      </button>
                    )}
                    <button className="btn sm" disabled={busy} onClick={() => set(r, 'dismissed')}>
                      Dismiss
                    </button>
                    <button className="btn primary sm" disabled={busy} onClick={() => set(r, 'resolved')}>
                      Resolved
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}

/* ── Reviews ───────────────────────────────────────────────────────── */

function Reviews() {
  const [flagged, setFlagged] = useState<'all' | 'flagged'>('all')
  const [pageNo, setPageNo] = useState(1)
  useEffect(() => setPageNo(1), [flagged])
  const list = useLoad(() => api.get('/reviews/admin/all', { flagged: flagged === 'flagged' ? 'true' : undefined, page: pageNo, limit: 20 }), [flagged, pageNo])
  const { busy, run } = useAction()
  const [replying, setReplying] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const rows: any[] = (list.data as any[]) || []

  async function respond(r: any) {
    const res = await run(() => api.post(`/reviews/${r.id}/response`, { response: reply.trim() }), 'Reply posted under the review')
    if (res.ok) (setReplying(null), setReply(''), list.reload(true))
  }
  async function flag(r: any) {
    const res = await run(() => api.patch(`/reviews/${r.id}/flag`, { isFlagged: !r.isFlagged }), r.isFlagged ? 'Review is visible again' : 'Review flagged')
    if (res.ok) list.reload(true)
  }
  async function remove(r: any) {
    if (!(await confirm({ title: 'Delete this review?', body: 'It’s removed from the product and its rating is recalculated.', yes: 'Delete review', danger: true }))) return
    const res = await run(() => api.del(`/reviews/${r.id}`), 'Review deleted')
    if (res.ok) list.reload(true)
  }

  return (
    <>
      <div className="toolbar">
        <Tabs value={flagged} onChange={setFlagged} options={[{ value: 'all', label: 'Newest' }, { value: 'flagged', label: 'Flagged' }]} />
      </div>
      {list.error ? (
        <Problem message={list.error} retry={() => list.reload()} />
      ) : list.loading && !list.data ? (
        <Rows />
      ) : rows.length === 0 ? (
        <div className="sheet">
          <Empty title={flagged === 'flagged' ? 'No flagged reviews' : 'No reviews yet'} />
        </div>
      ) : (
        <div className="card-list">
          {rows.map((r) => {
            const p = typeof r.productId === 'object' ? r.productId : null
            return (
              <article key={r.id} className={`card-row ${r.isFlagged ? 'flagged' : ''}`}>
                <div className="spread" style={{ flexWrap: 'wrap' }}>
                  <div className="row">
                    <Stars n={r.rating} />
                    <b>{r.userName}</b>
                    <span className="small faint">{when(r.createdAt)}</span>
                  </div>
                  {p && (
                    <Link to={`/products/${p.id}/edit`} className="row small" style={{ gap: 8 }}>
                      {p.images?.[0] && <img className="thumb" style={{ width: 28, height: 28 }} src={p.images[0]} alt="" />}
                      <span className="clip" style={{ maxWidth: 260 }}>{p.name}</span>
                    </Link>
                  )}
                </div>
                <p>{r.comment}</p>
                {r.response && (
                  <div className="quote">
                    <b className="small">Your reply</b>
                    <div>{r.response}</div>
                  </div>
                )}
                {replying === r.id ? (
                  <form
                    className="stack"
                    onSubmit={(e) => {
                      e.preventDefault()
                      respond(r)
                    }}
                  >
                    <textarea className="textarea" autoFocus required value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Your reply shows publicly under the review." />
                    <div className="row">
                      <button type="button" className="btn sm" onClick={() => setReplying(null)}>Cancel</button>
                      <button className="btn primary sm" disabled={busy || !reply.trim()}>Post reply</button>
                    </div>
                  </form>
                ) : (
                  <div className="row wrap">
                    <button className="btn sm" onClick={() => (setReplying(r.id), setReply(r.response || ''))}>
                      <MessageSquareReply size={14} /> {r.response ? 'Edit reply' : 'Reply'}
                    </button>
                    <button className="btn sm" disabled={busy} onClick={() => flag(r)}>
                      <Flag size={14} /> {r.isFlagged ? 'Unflag' : 'Flag'}
                    </button>
                    <button className="btn danger sm" disabled={busy} onClick={() => remove(r)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                )}
              </article>
            )
          })}
          <Pager page={list.page} onPage={setPageNo} />
        </div>
      )}
    </>
  )
}

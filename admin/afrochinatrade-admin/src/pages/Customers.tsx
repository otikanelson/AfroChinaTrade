import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { addDays, format } from 'date-fns'
import { Users } from 'lucide-react'
import { api } from '@/lib/api'
import { ago, fullDate, label, money, when } from '@/lib/format'
import { useAction, useDebounced, useLoad } from '@/lib/hooks'
import { useAuth } from '@/lib/auth'
import { Avatar, Drawer, Empty, Field, Head, Pager, Problem, Rows, SearchBox, Stamp, Tabs } from '@/ui/kit'

type Status = 'all' | 'active' | 'suspended' | 'blocked' | 'deleted'

export default function Customers() {
  const [params, setParams] = useSearchParams()
  const { id } = useParams()
  const nav = useNavigate()
  const status = (params.get('status') as Status) || 'all'
  const [q, setQ] = useState(params.get('q') || '')
  const [pageNo, setPageNo] = useState(1)
  const query = useDebounced(q)
  const searching = !!query.trim()
  useEffect(() => setPageNo(1), [status, query])

  const list = useLoad(
    () => api.get('/users', { status: status === 'all' ? undefined : status, page: searching ? 1 : pageNo, limit: searching ? 100 : 20 }),
    [status, pageNo, searching],
  )
  const rows = useMemo(() => {
    const t = query.trim().toLowerCase()
    const r: any[] = (list.data as any[]) || []
    return t ? r.filter((u) => `${u.name} ${u.email} ${u.phone || ''}`.toLowerCase().includes(t)) : r
  }, [list.data, query])

  return (
    <>
      <Head title="Customers" note="Everyone with an account in the app. Open a customer to see what they’ve bought, or to suspend or block them." />
      <div className="toolbar">
        <Tabs
          value={status}
          onChange={(v) => setParams(v === 'all' ? {} : { status: v })}
          options={[
            { value: 'all', label: 'Everyone' },
            { value: 'active', label: 'Active' },
            { value: 'suspended', label: 'Suspended' },
            { value: 'blocked', label: 'Blocked' },
            { value: 'deleted', label: 'Deleted' },
          ]}
        />
        <SearchBox value={q} onChange={setQ} placeholder="Name, email or phone" />
      </div>
      {list.error ? (
        <Problem message={list.error} retry={() => list.reload()} />
      ) : (
        <div className="sheet">
          {list.loading && !list.data ? (
            <Rows />
          ) : rows.length === 0 ? (
            <Empty title={query ? `No one matches “${query}”` : 'No customers here'} icon={<Users size={30} />} />
          ) : (
            <div className="ledger-wrap">
              <table className="ledger">
                <thead>
                  <tr>
                    <th>Person</th>
                    <th className="hide-sm">Phone</th>
                    <th className="hide-sm">Role</th>
                    <th>Account</th>
                    <th className="hide-sm">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={u.id} className="click" onClick={() => nav(`/customers/${u.id}${location.search}`)}>
                      <td>
                        <div className="who">
                          <Avatar name={u.name} />
                          <div style={{ minWidth: 0 }}>
                            <b className="clip">{u.name}</b>
                            <small className="clip">{u.email}</small>
                          </div>
                        </div>
                      </td>
                      <td className="hide-sm muted">{u.phone || '—'}</td>
                      <td className="hide-sm">{u.role === 'customer' ? <span className="muted">Customer</span> : <b>{label(u.role)}</b>}</td>
                      <td>
                        <Stamp status={u.status} />
                        {u.status === 'suspended' && u.suspensionDuration && <div className="small faint">until {format(new Date(u.suspensionDuration), 'd MMM')}</div>}
                      </td>
                      <td className="hide-sm small muted">{when(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!searching && <Pager page={list.page} onPage={setPageNo} />}
        </div>
      )}
      <CustomerDrawer id={id} onClose={() => nav(`/customers${location.search}`)} onChanged={() => list.reload(true)} />
    </>
  )
}

function CustomerDrawer({ id, onClose, onChanged }: { id?: string; onClose: () => void; onChanged: () => void }) {
  const me = useAuth((s) => s.user)
  const nav = useNavigate()
  const empty = () => Promise.resolve({ ok: true, data: null } as any)
  const user = useLoad(() => (id ? api.get(`/users/${id}`) : empty()), [id])
  const activity = useLoad(() => (id ? api.get(`/users/${id}/activity`) : empty()), [id])
  const orders = useLoad(() => (id ? api.get(`/users/${id}/orders`, { limit: 10 }) : empty()), [id])
  const { busy, run } = useAction()
  const [mode, setMode] = useState<null | 'suspended' | 'blocked'>(null)
  const [reason, setReason] = useState('')
  const [until, setUntil] = useState(format(addDays(new Date(), 7), 'yyyy-MM-dd'))
  useEffect(() => (setMode(null), setReason('')), [id])

  const u: any = user.data?.user ?? user.data
  const act = activity.data?.activity
  const isSelf = u && me && (u.id === me.id || u.email === me.email)

  async function setStatus(status: 'active' | 'suspended' | 'blocked') {
    const body: any = { status }
    if (status !== 'active') body.reason = reason.trim()
    if (status === 'suspended') body.suspensionDuration = new Date(until + 'T23:59:59').toISOString()
    const res = await run(() => api.patch(`/users/${u.id}/status`, body), status === 'active' ? `${u.name} can use the app again` : status === 'suspended' ? `${u.name} is suspended` : `${u.name} is blocked`)
    if (res.ok) {
      setMode(null)
      setReason('')
      user.reload(true)
      activity.reload(true)
      onChanged()
    }
  }

  return (
    <Drawer open={!!id} onClose={onClose} title={u?.name || 'Customer'} sub={u ? `${u.email}${u.phone ? ` · ${u.phone}` : ''}` : undefined}>
      {user.error && <Problem message={user.error} retry={() => user.reload()} />}
      {!u && !user.error && <Rows n={8} />}
      {u && (
        <>
          <dl className="tally" style={{ marginBottom: 0 }}>
            <div>
              <dt>Orders</dt>
              <dd>{act ? act.orderCount : '—'}</dd>
            </div>
            <div>
              <dt>Spent</dt>
              <dd className="money">{act ? money(act.totalSpent) : '—'}</dd>
            </div>
            <div>
              <dt>Account</dt>
              <dd>
                <Stamp status={u.status} />
              </dd>
            </div>
          </dl>

          {u.status === 'suspended' && (
            <div className="quote">
              Suspended{u.suspensionDuration ? ` until ${fullDate(u.suspensionDuration)}` : ''}. {u.suspensionReason}
            </div>
          )}
          {u.status === 'blocked' && <div className="quote">Blocked. {u.blockReason}</div>}

          {u.status !== 'deleted' && !isSelf && (
            <div className="block stack">
              <h3 style={{ margin: 0 }}>Account access</h3>
              {mode ? (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    setStatus(mode)
                  }}
                >
                  <Field label={mode === 'suspended' ? 'Why are you suspending them?' : 'Why are you blocking them?'} hint="They see this reason in the app.">
                    <textarea className="textarea" required autoFocus value={reason} onChange={(e) => setReason(e.target.value)} />
                  </Field>
                  {mode === 'suspended' && (
                    <Field label="Suspended until">
                      <input className="input" type="date" required min={format(addDays(new Date(), 1), 'yyyy-MM-dd')} value={until} onChange={(e) => setUntil(e.target.value)} />
                    </Field>
                  )}
                  <div className="row">
                    <button type="button" className="btn" onClick={() => setMode(null)}>
                      Cancel
                    </button>
                    <button className="btn solid-danger" disabled={busy}>
                      {mode === 'suspended' ? 'Suspend account' : 'Block account'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="row wrap">
                  {u.status !== 'active' && (
                    <button className="btn go" disabled={busy} onClick={() => setStatus('active')}>
                      Restore access
                    </button>
                  )}
                  {u.status !== 'suspended' && (
                    <button className="btn danger" onClick={() => setMode('suspended')}>
                      Suspend for a while
                    </button>
                  )}
                  {u.status !== 'blocked' && (
                    <button className="btn danger" onClick={() => setMode('blocked')}>
                      Block
                    </button>
                  )}
                </div>
              )}
              <small className="faint">Suspended customers can still see past orders and contact support. Blocked customers can’t sign in.</small>
            </div>
          )}

          <div className="block">
            <h3>Recent orders</h3>
            {orders.loading && !orders.data ? (
              <Rows n={3} />
            ) : !(orders.data as any[])?.length ? (
              <p className="small faint">No orders yet.</p>
            ) : (
              <div className="lines">
                {(orders.data as any[]).map((o) => (
                  <button key={o.id} className="crate" style={{ gridTemplateColumns: '1fr auto auto', alignItems: 'center' }} onClick={() => nav(`/orders/${o.id}`)}>
                    <span>
                      <b>{o.orderId || `#${String(o.id).slice(-6).toUpperCase()}`}</b>
                      <small className="faint" style={{ display: 'block' }}>{when(o.createdAt)}</small>
                    </span>
                    <span className="money">{money(o.totalAmount)}</span>
                    <Stamp status={o.status}>{o.status === 'pending' ? 'Placed' : undefined}</Stamp>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="block">
            <h3>Details</h3>
            <dl className="facts">
              <dt>Role</dt>
              <dd>{label(u.role)}</dd>
              <dt>Joined</dt>
              <dd>{fullDate(u.createdAt)}</dd>
              {(u.lastLogin || act?.lastActive) && (
                <>
                  <dt>Last active</dt>
                  <dd>{ago(u.lastLogin || act?.lastActive)}</dd>
                </>
              )}
              {u.addresses?.[0] && (
                <>
                  <dt>Address</dt>
                  <dd>{[u.addresses[0].street, u.addresses[0].city, u.addresses[0].state].filter(Boolean).join(', ')}</dd>
                </>
              )}
            </dl>
          </div>

          {act?.auditLogs?.length > 0 && (
            <div className="block">
              <h3>Account history</h3>
              <div className="lines">
                {act.auditLogs.map((l: any) => (
                  <div key={l.id} className="small">
                    <b>{label(l.newStatus || l.action)}</b> by {l.adminId?.name || 'an admin'} · <span className="faint">{when(l.createdAt)}</span>
                    {l.reason && <div className="muted">{l.reason}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Drawer>
  )
}

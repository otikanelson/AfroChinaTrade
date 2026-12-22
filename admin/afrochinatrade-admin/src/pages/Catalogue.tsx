import { useEffect, useState } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { BadgeCheck, Layers, Pencil, Plus, Tag, Trash2, X } from 'lucide-react'
import { api } from '@/lib/api'
import { num, when } from '@/lib/format'
import { useAction, useLoad } from '@/lib/hooks'
import { Drawer, Empty, Field, Head, Problem, Rows, Stamp, Stars, Switch, confirm } from '@/ui/kit'

const TABS = [
  { key: 'categories', label: 'Categories' },
  { key: 'collections', label: 'Collections' },
  { key: 'tags', label: 'Tags' },
  { key: 'suppliers', label: 'Suppliers' },
]

export default function Catalogue() {
  const { tab = 'categories' } = useParams()
  return (
    <>
      <Head title="Catalogue" note="How products are grouped in the app, and the factories they come from." />
      <nav className="section-tabs" aria-label="Catalogue sections">
        {TABS.map((t) => (
          <NavLink key={t.key} to={`/catalogue/${t.key}`} className={tab === t.key ? 'on' : ''}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      {tab === 'categories' && <Categories />}
      {tab === 'collections' && <Collections />}
      {tab === 'tags' && <Tags />}
      {tab === 'suppliers' && <Suppliers />}
    </>
  )
}

/* ── Categories & subcategories ────────────────────────────────────── */

function Categories() {
  const cats = useLoad(() => api.get('/categories'), [])
  const subs = useLoad(() => api.get('/subcategories'), [])
  const { busy, run } = useAction()
  const [edit, setEdit] = useState<any | null>(null)
  const [adding, setAdding] = useState<Record<string, string>>({})

  async function addSub(c: any) {
    const name = (adding[c.id] || '').trim()
    if (!name) return
    const res = await run(() => api.post('/subcategories', { name, categoryId: c.id }), `Added “${name}” to ${c.name}`)
    if (res.ok) {
      setAdding((a) => ({ ...a, [c.id]: '' }))
      subs.reload(true)
    }
  }
  async function removeSub(s: any) {
    if (!(await confirm({ title: `Remove “${s.name}”?`, body: 'Products already in it keep the label, but customers can no longer browse by it.', yes: 'Remove', danger: true }))) return
    const res = await run(() => api.del(`/subcategories/${s.id}`), 'Subcategory removed')
    if (res.ok) subs.reload(true)
  }
  async function removeCat(c: any) {
    if (!(await confirm({ title: `Delete the “${c.name}” category?`, body: 'Move its products to another category first, or they won’t appear when customers browse.', yes: 'Delete category', danger: true }))) return
    const res = await run(() => api.del(`/categories/${c.id}`), 'Category deleted')
    if (res.ok) cats.reload(true)
  }

  if (cats.error) return <Problem message={cats.error} retry={() => cats.reload()} />
  if (!cats.data) return <Rows />
  const list = cats.data as any[]
  const subList = (subs.data as any[]) || []

  return (
    <>
      <div className="toolbar">
        <span className="muted">{list.length} categories</span>
        <button className="btn primary" onClick={() => setEdit({})}>
          <Plus size={16} /> New category
        </button>
      </div>
      {list.length === 0 ? (
        <div className="sheet">
          <Empty title="No categories yet" icon={<Layers size={30} />}>Create one so customers can browse products by type.</Empty>
        </div>
      ) : (
        <div className="tiles">
          {list.map((c) => {
            const mine = subList.filter((s) => s.categoryId === c.id || s.categoryId?.id === c.id || s.categoryName === c.name)
            return (
              <article key={c.id} className={`tile ${c.isActive === false ? 'off' : ''}`}>
                {c.imageUrl && <img className="cover" src={c.imageUrl} alt="" />}
                <div className="spread">
                  <h3>{c.name}</h3>
                  <div className="row">
                    <button className="btn quiet sm icon" aria-label={`Edit ${c.name}`} onClick={() => setEdit(c)}>
                      <Pencil size={15} />
                    </button>
                    <button className="btn quiet sm icon" aria-label={`Delete ${c.name}`} onClick={() => removeCat(c)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                {c.description && <p className="small muted">{c.description}</p>}
                <div className="chips">
                  {mine.map((s) => (
                    <span className="chip" key={s.id}>
                      {s.name}
                      <button aria-label={`Remove ${s.name}`} onClick={() => removeSub(s)}>
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                  {mine.length === 0 && <span className="small faint">No subcategories.</span>}
                </div>
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault()
                    addSub(c)
                  }}
                >
                  <input className="input" style={{ height: 34 }} placeholder="Add a subcategory" value={adding[c.id] || ''} onChange={(e) => setAdding((a) => ({ ...a, [c.id]: e.target.value }))} />
                  <button className="btn sm" disabled={busy || !(adding[c.id] || '').trim()}>
                    Add
                  </button>
                </form>
              </article>
            )
          })}
        </div>
      )}
      <CategoryForm value={edit} onClose={() => setEdit(null)} onSaved={() => cats.reload(true)} />
    </>
  )
}

function CategoryForm({ value, onClose, onSaved }: { value: any | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: '', description: '', imageUrl: '', isActive: true })
  const { busy, run } = useAction()
  useEffect(() => {
    if (value) setF({ name: value.name || '', description: value.description || '', imageUrl: value.imageUrl || '', isActive: value.isActive !== false })
  }, [value])
  const id = value?.id
  return (
    <Drawer
      open={!!value}
      onClose={onClose}
      title={id ? `Edit ${value.name}` : 'New category'}
      foot={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" form="cat-form" disabled={busy}>{id ? 'Save changes' : 'Create category'}</button>
        </>
      }
    >
      <form
        id="cat-form"
        className="block stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const res = await run(() => (id ? api.put(`/categories/${id}`, f) : api.post('/categories', f)), id ? 'Category saved' : 'Category created')
          if (res.ok) (onSaved(), onClose())
        }}
      >
        <Field label="Name">
          <input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Description" hint="Optional. Shown under the category name in the app.">
          <textarea className="textarea" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </Field>
        <ImageField value={f.imageUrl} onChange={(imageUrl) => setF({ ...f, imageUrl })} label="Cover image" />
        {id && (
          <label className="check">
            <input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Show this category in the app
          </label>
        )}
      </form>
    </Drawer>
  )
}

export function ImageField({ value, onChange, label }: { value: string; onChange: (url: string) => void; label: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <div className="field">
      <span>{label}</span>
      {value && <img src={value} alt="" style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8 }} />}
      <div className="row">
        <label className="btn sm">
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              setBusy(true)
              const r = await api.upload(file)
              setBusy(false)
              if (r.ok) onChange(r.data.url)
              else (await import('react-hot-toast')).default.error(r.message || 'Upload failed.')
            }}
          />
          {busy ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}
        </label>
        {value && (
          <button type="button" className="btn quiet sm" onClick={() => onChange('')}>
            Remove
          </button>
        )}
      </div>
    </div>
  )
}

/* ── Collections ───────────────────────────────────────────────────── */

const FILTER_TYPES: Record<string, { label: string; kind: 'text' | 'number' | 'range' }> = {
  category: { label: 'Category is', kind: 'text' },
  name_contains: { label: 'Name contains', kind: 'text' },
  tag: { label: 'Has tag', kind: 'text' },
  price_range: { label: 'Price between (₦)', kind: 'range' },
  rating_min: { label: 'Rating at least', kind: 'number' },
  discount_min: { label: 'Discount at least (%)', kind: 'number' },
  supplier: { label: 'From supplier', kind: 'text' },
}

const describe = (f: any) => {
  const t = FILTER_TYPES[f.type]?.label || f.type
  if (f.type === 'price_range' && typeof f.value === 'object') {
    const { min, max } = f.value || {}
    return `Price ${min ? `from ₦${num(min)}` : ''}${min && max ? ' ' : ''}${max ? `up to ₦${num(max)}` : ''}`
  }
  return `${t} ${f.value}`
}

function Collections() {
  const list = useLoad(() => api.get('/collections/admin/all'), [])
  const { run } = useAction()
  const [edit, setEdit] = useState<any | null>(null)

  async function toggle(c: any) {
    if (!c.isActive) {
      const ok = await confirm({ title: `Show “${c.name}” in the app?`, body: 'Every customer gets a push notification about it when you turn it on.', yes: 'Show and notify' })
      if (!ok) return
    }
    const res = await run(() => api.patch(`/collections/${c.id}/status`, { isActive: !c.isActive }), c.isActive ? 'Collection hidden' : 'Collection is live')
    if (res.ok) list.reload(true)
  }
  async function remove(c: any) {
    if (!(await confirm({ title: `Delete “${c.name}”?`, body: 'The products stay; only this grouping is removed.', yes: 'Delete collection', danger: true }))) return
    const res = await run(() => api.del(`/collections/${c.id}`), 'Collection deleted')
    if (res.ok) list.reload(true)
  }

  if (list.error) return <Problem message={list.error} retry={() => list.reload()} />
  if (!list.data) return <Rows />
  const rows = (list.data as any[]) || []

  return (
    <>
      <div className="toolbar">
        <span className="muted">Collections fill themselves with products that match their rules.</span>
        <button className="btn primary" onClick={() => setEdit({})}>
          <Plus size={16} /> New collection
        </button>
      </div>
      <div className="sheet">
        {rows.length === 0 ? (
          <Empty title="No collections yet">Group products for the home screen, like “Under ₦50k” or “Solar week”.</Empty>
        ) : (
          <div className="ledger-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>Collection</th>
                  <th>Rules</th>
                  <th className="r">Products</th>
                  <th>Live</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...rows].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)).map((c) => (
                  <tr key={c.id}>
                    <td>
                      <b>{c.name}</b>
                      {c.description && <div className="small faint">{c.description}</div>}
                    </td>
                    <td className="small muted">{(c.filters || []).map(describe).join(', and ') || 'No rules'}</td>
                    <td className="r">{c.productCount ?? '—'}</td>
                    <td>
                      <Switch checked={!!c.isActive} onChange={() => toggle(c)} label={`Show ${c.name} in the app`} />
                    </td>
                    <td className="r">
                      <div className="row" style={{ justifyContent: 'flex-end' }}>
                        <button className="btn quiet sm icon" aria-label={`Edit ${c.name}`} onClick={() => setEdit(c)}>
                          <Pencil size={15} />
                        </button>
                        <button className="btn quiet sm icon" aria-label={`Delete ${c.name}`} onClick={() => remove(c)}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <CollectionForm value={edit} onClose={() => setEdit(null)} onSaved={() => list.reload(true)} />
    </>
  )
}

function CollectionForm({ value, onClose, onSaved }: { value: any | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<{ name: string; description: string; filters: any[] }>({ name: '', description: '', filters: [] })
  const { busy, run } = useAction()
  useEffect(() => {
    if (value) setF({ name: value.name || '', description: value.description || '', filters: value.filters?.length ? value.filters : [{ type: 'category', value: '' }] })
  }, [value])
  const id = value?.id
  const setRule = (i: number, patch: any) => setF({ ...f, filters: f.filters.map((r, k) => (k === i ? { ...r, ...patch } : r)) })

  return (
    <Drawer
      open={!!value}
      onClose={onClose}
      title={id ? `Edit ${value.name}` : 'New collection'}
      sub="A product joins the collection when it matches every rule."
      foot={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" form="col-form" disabled={busy}>{id ? 'Save changes' : 'Create collection'}</button>
        </>
      }
    >
      <form
        id="col-form"
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const filters = f.filters.map((r) => {
            const kind = FILTER_TYPES[r.type]!.kind
            const operator = kind === 'number' ? 'gte' : r.type === 'name_contains' ? 'contains' : 'equals'
            if (kind === 'range') return { type: r.type, value: { min: r.value?.min ? Number(r.value.min) : undefined, max: r.value?.max ? Number(r.value.max) : undefined } }
            return { type: r.type, operator, value: kind === 'number' ? Number(r.value) : String(r.value).trim() }
          })
          const body = { name: f.name.trim(), description: f.description.trim(), filters }
          const res = await run(() => (id ? api.put(`/collections/${id}`, body) : api.post('/collections', body)), id ? 'Collection saved' : 'Collection created')
          if (res.ok) (onSaved(), onClose())
        }}
      >
        <div className="block stack">
          <Field label="Name">
            <input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
          <Field label="Description" hint="Shown to customers. Optional.">
            <input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          </Field>
        </div>
        <div className="block stack">
          <div className="spread">
            <h3 style={{ margin: 0 }}>Rules</h3>
            <button type="button" className="btn sm" onClick={() => setF({ ...f, filters: [...f.filters, { type: 'tag', value: '' }] })}>
              <Plus size={14} /> Add a rule
            </button>
          </div>
          {f.filters.map((r, i) => {
            const kind = FILTER_TYPES[r.type]?.kind || 'text'
            return (
              <div key={i} className="row wrap">
                <select className="select" style={{ flex: '1 1 170px' }} value={r.type} onChange={(e) => setRule(i, { type: e.target.value, value: FILTER_TYPES[e.target.value]!.kind === 'range' ? {} : '' })} aria-label="Rule type">
                  {Object.entries(FILTER_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
                {kind === 'range' ? (
                  <>
                    <input className="input" style={{ flex: '1 1 90px' }} type="number" placeholder="From" value={r.value?.min ?? ''} onChange={(e) => setRule(i, { value: { ...r.value, min: e.target.value } })} />
                    <input className="input" style={{ flex: '1 1 90px' }} type="number" placeholder="To" value={r.value?.max ?? ''} onChange={(e) => setRule(i, { value: { ...r.value, max: e.target.value } })} />
                  </>
                ) : (
                  <input className="input" style={{ flex: '2 1 160px' }} required type={kind} step="any" value={r.value ?? ''} onChange={(e) => setRule(i, { value: e.target.value })} aria-label="Rule value" />
                )}
                <button type="button" className="btn quiet icon" aria-label="Remove rule" disabled={f.filters.length === 1} onClick={() => setF({ ...f, filters: f.filters.filter((_, k) => k !== i) })}>
                  <X size={15} />
                </button>
              </div>
            )
          })}
        </div>
      </form>
    </Drawer>
  )
}

/* ── Tags ──────────────────────────────────────────────────────────── */

function Tags() {
  const list = useLoad(() => api.get('/tags/all'), [])
  const { busy, run } = useAction()
  const [name, setName] = useState('')
  if (list.error) return <Problem message={list.error} retry={() => list.reload()} />
  if (!list.data) return <Rows />
  const rows = [...((list.data as any[]) || [])].sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0))
  return (
    <>
      <form
        className="toolbar"
        onSubmit={async (e) => {
          e.preventDefault()
          const res = await run(() => api.post('/tags', { name: name.trim().toLowerCase() }), `Tag “${name.trim()}” added`)
          if (res.ok) (setName(''), list.reload(true))
        }}
      >
        <span className="muted">Tags help customers filter, and power collection rules.</span>
        <div className="row">
          <input className="input" placeholder="New tag" value={name} onChange={(e) => setName(e.target.value)} style={{ width: 200 }} />
          <button className="btn primary" disabled={busy || !name.trim()}>Add tag</button>
        </div>
      </form>
      <div className="sheet" style={{ padding: 18 }}>
        {rows.length === 0 ? (
          <Empty title="No tags yet" icon={<Tag size={30} />} />
        ) : (
          <div className="chips" style={{ gap: 10 }}>
            {rows.map((t) => (
              <span className="chip" key={t.id} style={{ fontSize: 14, padding: '6px 12px' }}>
                <b style={{ fontWeight: 600 }}>{t.name}</b>
                <span className="faint">{t.usageCount ?? 0}</span>
                <button
                  aria-label={`Delete tag ${t.name}`}
                  onClick={async () => {
                    if (!(await confirm({ title: `Delete the “${t.name}” tag?`, body: `It’s on ${t.usageCount ?? 0} products. They keep their other tags.`, yes: 'Delete tag', danger: true }))) return
                    const res = await run(() => api.del(`/tags/${t.id}`), 'Tag deleted')
                    if (res.ok) list.reload(true)
                  }}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  )
}

/* ── Suppliers ─────────────────────────────────────────────────────── */

function Suppliers() {
  const list = useLoad(() => api.get('/suppliers', { limit: 100 }), [])
  const { run } = useAction()
  const [edit, setEdit] = useState<any | null>(null)
  if (list.error) return <Problem message={list.error} retry={() => list.reload()} />
  if (!list.data) return <Rows />
  const rows = (list.data as any[]) || []
  return (
    <>
      <div className="toolbar">
        <span className="muted">{rows.length} factories and wholesalers. Verified suppliers show a badge in the app.</span>
        <button className="btn primary" onClick={() => setEdit({})}>
          <Plus size={16} /> Add a supplier
        </button>
      </div>
      <div className="sheet">
        {rows.length === 0 ? (
          <Empty title="No suppliers yet">Add the factories you buy from so products can be linked to them.</Empty>
        ) : (
          <div className="ledger-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th className="hide-sm">Contact</th>
                  <th>Rating</th>
                  <th className="hide-sm">Replies in</th>
                  <th>Status</th>
                  <th className="hide-sm">Added</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="click" onClick={() => setEdit(s)}>
                    <td>
                      <div className="who">
                        {s.logo ? <img className="thumb" src={s.logo} alt="" /> : <span className="thumb" />}
                        <div>
                          <b>{s.name}</b>
                          <small>{s.location}</small>
                        </div>
                      </div>
                    </td>
                    <td className="hide-sm small">
                      {s.email}
                      <div className="faint">{s.phone}</div>
                    </td>
                    <td>
                      {s.reviewCount ? (
                        <>
                          <Stars n={s.rating} /> <small className="faint">({s.reviewCount})</small>
                        </>
                      ) : (
                        <small className="faint">No reviews</small>
                      )}
                    </td>
                    <td className="hide-sm muted">{s.responseTime || '—'}</td>
                    <td>{s.verified ? <Stamp status="verified"><BadgeCheck size={13} /> Verified</Stamp> : <Stamp status="pending">Not verified</Stamp>}</td>
                    <td className="hide-sm small muted">{when(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <SupplierForm
        value={edit}
        onClose={() => setEdit(null)}
        onSaved={() => list.reload(true)}
        onDelete={async (s) => {
          if (!(await confirm({ title: `Delete ${s.name}?`, body: 'Products linked to this supplier will show no supplier until you reassign them.', yes: 'Delete supplier', danger: true }))) return false
          const res = await run(() => api.del(`/suppliers/${s.id}`), 'Supplier deleted')
          if (res.ok) list.reload(true)
          return res.ok
        }}
      />
    </>
  )
}

function SupplierForm({ value, onClose, onSaved, onDelete }: { value: any | null; onClose: () => void; onSaved: () => void; onDelete: (s: any) => Promise<boolean> }) {
  const empty = { name: '', email: '', phone: '', address: '', location: '', website: '', description: '', responseTime: '', logo: '', verified: false }
  const [f, setF] = useState(empty)
  const { busy, run } = useAction()
  useEffect(() => {
    if (value) setF({ ...empty, ...Object.fromEntries(Object.entries(value).filter(([k]) => k in empty)) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  const id = value?.id
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  return (
    <Drawer
      open={!!value}
      onClose={onClose}
      title={id ? value.name : 'Add a supplier'}
      foot={
        <>
          {id && (
            <button className="btn danger" style={{ marginRight: 'auto' }} onClick={async () => (await onDelete(value)) && onClose()}>
              <Trash2 size={15} /> Delete
            </button>
          )}
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" form="sup-form" disabled={busy}>{id ? 'Save changes' : 'Add supplier'}</button>
        </>
      }
    >
      <form
        id="sup-form"
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const res = await run(() => (id ? api.put(`/suppliers/${id}`, f) : api.post('/suppliers', f)), id ? 'Supplier saved' : 'Supplier added')
          if (res.ok) (onSaved(), onClose())
        }}
      >
        <div className="block stack">
          <Field label="Company name"><input className="input" required value={f.name} onChange={set('name')} /></Field>
          <div className="grid2">
            <Field label="Email"><input className="input" type="email" required value={f.email} onChange={set('email')} disabled={!!id} /></Field>
            <Field label="Phone"><input className="input" required value={f.phone} onChange={set('phone')} /></Field>
          </div>
          <Field label="City and province" hint="e.g. Guangzhou, Guangdong"><input className="input" required value={f.location} onChange={set('location')} /></Field>
          <Field label="Address"><input className="input" required value={f.address} onChange={set('address')} /></Field>
          <div className="grid2">
            <Field label="Website"><input className="input" type="url" placeholder="https://" value={f.website} onChange={set('website')} /></Field>
            <Field label="Usually replies in"><input className="input" placeholder="e.g. < 6 hours" value={f.responseTime} onChange={set('responseTime')} /></Field>
          </div>
          <Field label="About"><textarea className="textarea" value={f.description} onChange={set('description')} /></Field>
        </div>
        <div className="block stack">
          <ImageField label="Logo" value={f.logo} onChange={(logo) => setF({ ...f, logo })} />
          {id && (
            <label className="check">
              <input type="checkbox" checked={f.verified} onChange={(e) => setF({ ...f, verified: e.target.checked })} /> Verified supplier. We’ve checked their factory and documents.
            </label>
          )}
        </div>
      </form>
    </Drawer>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ImagePlus, PackageSearch, Pencil, Plus, Trash2, X } from 'lucide-react'
import { api } from '@/lib/api'
import { effectivePrice, money, num } from '@/lib/format'
import { useAction, useDebounced, useLoad } from '@/lib/hooks'
import { Drawer, Empty, Field, Head, Pager, Problem, Rows, SearchBox, Stamp, Stars, Switch, Tabs, confirm } from '@/ui/kit'

type View = 'all' | 'active' | 'inactive' | 'low'

export default function Products() {
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const loc = useLocation()
  const { id } = useParams()
  const creating = loc.pathname.endsWith('/new')
  const view = (params.get('stock') === 'low' ? 'low' : params.get('status') || 'all') as View
  const [q, setQ] = useState(params.get('q') || '')
  const [category, setCategory] = useState('')
  const [pageNo, setPageNo] = useState(1)
  const query = useDebounced(q)
  const categories = useLoad(() => api.get('/categories'), [])
  const { run } = useAction()

  // Search and low-stock are filtered here, so fetch a wider page for them.
  const wide = !!query.trim() || view === 'low'
  useEffect(() => setPageNo(1), [view, query, category])
  const list = useLoad(
    () =>
      api.get('/products/admin/all', {
        page: wide ? 1 : pageNo,
        limit: wide ? 100 : 20,
        category: category || undefined,
        status: view === 'active' || view === 'inactive' ? view : undefined,
      }),
    [view, category, pageNo, wide],
  )

  const rows = useMemo(() => {
    let r: any[] = (list.data as any[]) || []
    const t = query.trim().toLowerCase()
    if (t) r = r.filter((p) => `${p.name} ${p.category} ${p.subcategory || ''}`.toLowerCase().includes(t))
    if (view === 'low') r = r.filter((p) => p.stock < 10).sort((a, b) => a.stock - b.stock)
    return r
  }, [list.data, query, view])

  async function toggle(p: any, isActive: boolean) {
    list.setData(((list.data as any[]) || []).map((x) => (x.id === p.id ? { ...x, isActive } : x)))
    const res = await run(() => api.patch(`/products/${p.id}/status`, { isActive }), isActive ? `“${p.name}” is visible in the app` : `“${p.name}” is hidden from the app`)
    if (!res.ok) list.reload(true)
  }

  const setView = (v: View) => setParams(v === 'all' ? {} : v === 'low' ? { stock: 'low' } : { status: v })

  return (
    <>
      <Head title="Products" note="Everything customers can buy in the app. Hide a product to take it off sale without losing it.">
        <button className="btn primary" onClick={() => nav('/products/new')}>
          <Plus size={16} /> Add a product
        </button>
      </Head>
      <div className="toolbar">
        <Tabs
          value={view}
          onChange={setView}
          options={[
            { value: 'all', label: 'All' },
            { value: 'active', label: 'On sale' },
            { value: 'inactive', label: 'Hidden' },
            { value: 'low', label: 'Low stock' },
          ]}
        />
        <div className="row wrap" style={{ flex: 1, justifyContent: 'flex-end' }}>
          <select className="select" style={{ width: 'auto', minWidth: 180 }} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="">Every category</option>
            {((categories.data as any[]) || []).map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <SearchBox value={q} onChange={setQ} placeholder="Search products" />
        </div>
      </div>

      {list.error ? (
        <Problem message={list.error} retry={() => list.reload()} />
      ) : (
        <div className="sheet">
          {list.loading && !list.data ? (
            <Rows />
          ) : rows.length === 0 ? (
            <Empty title={query ? `No products match “${query}”` : view === 'low' ? 'Nothing is running low' : 'No products here yet'} icon={<PackageSearch size={30} />}>
              {view === 'low' ? 'Every product has 10 or more units in stock.' : query ? 'Try a shorter word, or another category.' : 'Add a product to start selling.'}
            </Empty>
          ) : (
            <div className="ledger-wrap">
              <table className="ledger">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="r">Price</th>
                    <th className="r">In stock</th>
                    <th className="hide-sm">Rating</th>
                    <th className="hide-sm r">Views</th>
                    <th>On sale</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const price = effectivePrice(p)
                    return (
                      <tr key={p.id} className="click" onClick={() => nav(`/products/${p.id}/edit${location.search}`)}>
                        <td>
                          <div className="who">
                            <img className="thumb" src={p.images?.[0]} alt="" loading="lazy" />
                            <div style={{ minWidth: 0, maxWidth: 360 }}>
                              <b className="clip">{p.name}</b>
                              <small className="clip">
                                {p.category}
                                {p.subcategory ? ` / ${p.subcategory}` : ''}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td className="r">
                          <span className="money">{money(price)}</span>
                          {price !== p.price && (
                            <small className="faint" style={{ display: 'block' }}>
                              <s>{money(p.price)}</s> −{p.discount}%
                            </small>
                          )}
                        </td>
                        <td className="r">
                          {p.stock === 0 ? <Stamp status="cancelled">Sold out</Stamp> : p.stock < 10 ? <Stamp status="pending">{p.stock} left</Stamp> : num(p.stock)}
                        </td>
                        <td className="hide-sm">
                          {p.reviewCount ? (
                            <>
                              <Stars n={p.rating} /> <small className="faint">({p.reviewCount})</small>
                            </>
                          ) : (
                            <small className="faint">No reviews</small>
                          )}
                        </td>
                        <td className="hide-sm r muted">{num(p.viewCount)}</td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <Switch checked={!!p.isActive} onChange={(v) => toggle(p, v)} label={`Show ${p.name} in the app`} />
                        </td>
                        <td className="r">
                          <button className="btn quiet sm icon" aria-label={`Edit ${p.name}`}>
                            <Pencil size={15} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {!wide && <Pager page={list.page} onPage={setPageNo} />}
        </div>
      )}

      <ProductForm
        open={creating || !!id}
        id={id}
        onClose={() => nav(`/products${location.search}`)}
        onSaved={() => list.reload(true)}
      />
    </>
  )
}

/* ── Product form ──────────────────────────────────────────────────── */

const blank = {
  name: '',
  description: '',
  price: '',
  stock: '',
  category: '',
  subcategory: '',
  supplierId: '',
  discount: '',
  discountExpiresAt: '',
  images: [] as string[],
  tags: [] as string[],
  specs: [] as { k: string; v: string }[],
  isActive: true,
  isFeatured: false,
  isSellerFavorite: false,
}

function ProductForm({ open, id, onClose, onSaved }: { open: boolean; id?: string; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState(blank)
  const [loaded, setLoaded] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [newTag, setNewTag] = useState('')
  const { busy, run } = useAction()
  const cats = useLoad(() => (open ? api.get('/categories') : Promise.resolve({ ok: true, data: [] })), [open])
  const subs = useLoad(() => (open ? api.get('/subcategories') : Promise.resolve({ ok: true, data: [] })), [open])
  const sups = useLoad(() => (open ? api.get('/suppliers', { limit: 100 }) : Promise.resolve({ ok: true, data: [] })), [open])
  const tags = useLoad(() => (open ? api.get('/tags/all') : Promise.resolve({ ok: true, data: [] })), [open])

  useEffect(() => {
    if (!open) return
    setLoaded(false)
    if (!id) {
      setF(blank)
      setLoaded(true)
      return
    }
    api.get(`/products/${id}`).then((r) => {
      const p = r.data?.product ?? r.data
      if (!r.ok || !p) return
      const specs = p.specifications && typeof p.specifications === 'object' ? Object.entries(p.specifications).map(([k, v]) => ({ k, v: String(v) })) : []
      setF({
        name: p.name || '',
        description: p.description || '',
        price: String(p.price ?? ''),
        stock: String(p.stock ?? ''),
        category: p.category || '',
        subcategory: p.subcategory || '',
        supplierId: typeof p.supplierId === 'object' ? p.supplierId?.id || p.supplierId?._id || '' : p.supplierId || '',
        discount: p.discount ? String(p.discount) : '',
        discountExpiresAt: p.discountExpiresAt ? String(p.discountExpiresAt).slice(0, 10) : '',
        images: p.images || [],
        tags: p.tags || [],
        specs,
        isActive: p.isActive !== false,
        isFeatured: !!p.isFeatured,
        isSellerFavorite: !!p.isSellerFavorite,
      })
      setLoaded(true)
    })
  }, [open, id])

  const set = (patch: Partial<typeof blank>) => setF((x) => ({ ...x, ...patch }))
  const subOptions = ((subs.data as any[]) || []).filter((s) => s.categoryName === f.category)

  async function addImages(files: FileList | null) {
    if (!files?.length) return
    setUploading(true)
    const urls: string[] = []
    for (const file of Array.from(files).slice(0, 10 - f.images.length)) {
      const r = await api.upload(file)
      if (r.ok && r.data.url) urls.push(r.data.url)
      else {
        const { default: toast } = await import('react-hot-toast')
        toast.error(r.message || `Couldn’t upload ${file.name}.`)
      }
    }
    setF((x) => ({ ...x, images: [...x.images, ...urls] }))
    setUploading(false)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const body = {
      name: f.name.trim(),
      description: f.description.trim(),
      price: Number(f.price),
      stock: Number(f.stock),
      category: f.category,
      subcategory: f.subcategory || undefined,
      supplierId: f.supplierId,
      discount: Number(f.discount) || 0,
      discountExpiresAt: f.discount && f.discountExpiresAt ? new Date(f.discountExpiresAt + 'T23:59:59').toISOString() : null,
      images: f.images,
      tags: f.tags,
      specifications: Object.fromEntries(f.specs.filter((s) => s.k.trim()).map((s) => [s.k.trim(), s.v.trim()])),
      isActive: f.isActive,
      isFeatured: f.isFeatured,
      isSellerFavorite: f.isSellerFavorite,
    }
    const res = await run(() => (id ? api.put(`/products/${id}`, body) : api.post('/products', body)), id ? 'Product saved' : 'Product added')
    if (res.ok) {
      onSaved()
      onClose()
    }
  }

  async function remove() {
    const ok = await confirm({ title: `Delete “${f.name}”?`, body: 'It disappears from the app and from every collection. Orders that already include it keep their record. To take it off sale for now, hide it instead.', yes: 'Delete product', danger: true })
    if (!ok) return
    const res = await run(() => api.del(`/products/${id}`), 'Product deleted')
    if (res.ok) {
      onSaved()
      onClose()
    }
  }

  const discounted = Number(f.price) && Number(f.discount) ? Math.round(Number(f.price) * (1 - Number(f.discount) / 100)) : null

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={id ? 'Edit product' : 'Add a product'}
      sub={id ? f.name : 'It goes on sale in the app as soon as you add it, unless you turn off “On sale”.'}
      foot={
        <>
          {id && (
            <button type="button" className="btn danger" style={{ marginRight: 'auto' }} onClick={remove} disabled={busy}>
              <Trash2 size={15} /> Delete
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="product-form" className="btn primary" disabled={busy || uploading || !loaded}>
            {busy ? 'Saving…' : id ? 'Save changes' : 'Add product'}
          </button>
        </>
      }
    >
      {!loaded ? (
        <Rows n={10} />
      ) : (
        <form id="product-form" className="stack" onSubmit={save}>
          <div className="block stack">
            <h3 style={{ margin: 0 }}>Photos</h3>
            <div className="uploader">
              {f.images.map((src, i) => (
                <div className="slot" key={src + i}>
                  <img src={src} alt={`Photo ${i + 1}`} />
                  <button type="button" aria-label="Remove photo" onClick={() => set({ images: f.images.filter((_, k) => k !== i) })}>
                    <X size={12} />
                  </button>
                </div>
              ))}
              {f.images.length < 10 && (
                <label>
                  <input type="file" accept="image/*" multiple hidden onChange={(e) => addImages(e.target.files)} />
                  <span>
                    <ImagePlus size={20} style={{ margin: '0 auto 4px' }} />
                    {uploading ? 'Uploading…' : 'Add photos'}
                  </span>
                </label>
              )}
            </div>
            <small className="faint">The first photo is the one customers see in lists. Up to 10.</small>
          </div>

          <div className="block stack">
            <Field label="Name">
              <input className="input" required value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. 20W USB-C fast charger (carton of 100)" />
            </Field>
            <Field label="Description">
              <textarea className="textarea" required value={f.description} onChange={(e) => set({ description: e.target.value })} />
            </Field>
            <div className="grid2">
              <Field label="Category">
                <select className="select" required value={f.category} onChange={(e) => set({ category: e.target.value, subcategory: '' })}>
                  <option value="">Choose…</option>
                  {((cats.data as any[]) || []).map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Subcategory">
                <select className="select" value={f.subcategory} onChange={(e) => set({ subcategory: e.target.value })} disabled={!subOptions.length}>
                  <option value="">{subOptions.length ? 'None' : 'Pick a category first'}</option>
                  {subOptions.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Supplier">
              <select className="select" required value={f.supplierId} onChange={(e) => set({ supplierId: e.target.value })}>
                <option value="">Choose…</option>
                {((sups.data as any[]) || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.verified ? '' : ' (not verified)'}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="block stack">
            <div className="grid2">
              <Field label="Price (₦)">
                <input className="input" type="number" min={0} step={1} required inputMode="numeric" value={f.price} onChange={(e) => set({ price: e.target.value })} />
              </Field>
              <Field label="Units in stock">
                <input className="input" type="number" min={0} step={1} required inputMode="numeric" value={f.stock} onChange={(e) => set({ stock: e.target.value })} />
              </Field>
              <Field label="Discount (%)" hint={discounted ? `Customers pay ${money(discounted)}` : 'Leave empty for no discount'}>
                <input className="input" type="number" min={0} max={90} value={f.discount} onChange={(e) => set({ discount: e.target.value })} />
              </Field>
              <Field label="Discount ends" hint="Leave empty to keep it running">
                <input className="input" type="date" value={f.discountExpiresAt} disabled={!Number(f.discount)} onChange={(e) => set({ discountExpiresAt: e.target.value })} />
              </Field>
            </div>
          </div>

          <div className="block stack">
            <h3 style={{ margin: 0 }}>Tags</h3>
            <div className="chips">
              {f.tags.map((t) => (
                <span className="chip" key={t}>
                  {t}
                  <button type="button" aria-label={`Remove tag ${t}`} onClick={() => set({ tags: f.tags.filter((x) => x !== t) })}>
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="row">
              <input
                className="input"
                list="known-tags"
                placeholder="Add a tag"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    const t = newTag.trim().toLowerCase()
                    if (t && !f.tags.includes(t)) set({ tags: [...f.tags, t] })
                    setNewTag('')
                  }
                }}
              />
              <datalist id="known-tags">
                {((tags.data as any[]) || []).map((t) => (
                  <option key={t.id} value={t.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="block stack">
            <div className="spread">
              <h3 style={{ margin: 0 }}>Specifications</h3>
              <button type="button" className="btn sm" onClick={() => set({ specs: [...f.specs, { k: '', v: '' }] })}>
                <Plus size={14} /> Add a row
              </button>
            </div>
            {f.specs.length === 0 && <small className="faint">Details like size, material, wattage or carton quantity.</small>}
            {f.specs.map((s, i) => (
              <div className="row" key={i}>
                <input className="input" placeholder="e.g. Wattage" value={s.k} onChange={(e) => set({ specs: f.specs.map((x, k) => (k === i ? { ...x, k: e.target.value } : x)) })} />
                <input className="input" placeholder="e.g. 450W" value={s.v} onChange={(e) => set({ specs: f.specs.map((x, k) => (k === i ? { ...x, v: e.target.value } : x)) })} />
                <button type="button" className="btn quiet icon" aria-label="Remove row" onClick={() => set({ specs: f.specs.filter((_, k) => k !== i) })}>
                  <X size={15} />
                </button>
              </div>
            ))}
          </div>

          <div className="block stack">
            <label className="check">
              <input type="checkbox" checked={f.isActive} onChange={(e) => set({ isActive: e.target.checked })} /> On sale in the app
            </label>
            <label className="check">
              <input type="checkbox" checked={f.isFeatured} onChange={(e) => set({ isFeatured: e.target.checked })} /> Feature on the home screen
            </label>
            <label className="check">
              <input type="checkbox" checked={f.isSellerFavorite} onChange={(e) => set({ isSellerFavorite: e.target.checked })} /> Show in “Seller favourites”
            </label>
          </div>
        </form>
      )}
    </Drawer>
  )
}

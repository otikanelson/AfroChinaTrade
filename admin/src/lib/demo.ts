/**
 * Sample data for "Explore with sample data" on the sign-in screen.
 * Responses mirror the real backend's shapes so every page works the same way.
 * Changes made in sample mode live in memory and reset on reload.
 */

let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)]!
const int = (a: number, b: number) => Math.floor(a + rand() * (b - a + 1))
const oid = () => Array.from({ length: 24 }, () => '0123456789abcdef'[int(0, 15)]).join('')
const daysAgo = (d: number, h = int(7, 21)) => {
  const t = new Date()
  t.setDate(t.getDate() - d)
  t.setHours(h, int(0, 59), 0, 0)
  return t.toISOString()
}
const img = (seedText: string) => `https://picsum.photos/seed/${encodeURIComponent(seedText)}/400/400`

const first = ['Chinedu', 'Aisha', 'Tunde', 'Ngozi', 'Emeka', 'Funke', 'Ibrahim', 'Zainab', 'Kelechi', 'Bola', 'Yusuf', 'Adaeze', 'Segun', 'Halima', 'Obinna', 'Temitope', 'Musa', 'Chiamaka', 'Femi', 'Amaka']
const last = ['Okafor', 'Bello', 'Adeyemi', 'Eze', 'Nwosu', 'Balogun', 'Lawal', 'Okeke', 'Abubakar', 'Ogunleye', 'Danjuma', 'Obi', 'Afolabi', 'Umar']
const cities: [string, string][] = [['Ikeja', 'Lagos'], ['Lekki', 'Lagos'], ['Wuse', 'FCT'], ['Onitsha', 'Anambra'], ['Aba', 'Abia'], ['Kano', 'Kano'], ['Port Harcourt', 'Rivers'], ['Ibadan', 'Oyo'], ['Enugu', 'Enugu']]

const categories = [
  { name: 'Phones & Accessories', subs: ['Chargers', 'Phone cases', 'Earbuds', 'Power banks'] },
  { name: 'Solar & Power', subs: ['Solar panels', 'Inverters', 'Batteries'] },
  { name: 'Hair & Beauty', subs: ['Wigs', 'Hair extensions', 'Skincare'] },
  { name: 'Fabrics & Fashion', subs: ['Ankara', 'Lace', 'Shoes', 'Bags'] },
  { name: 'Home & Kitchen', subs: ['Cookware', 'Blenders', 'Storage'] },
  { name: 'Machinery & Tools', subs: ['Generators parts', 'Hand tools', 'Packaging machines'] },
]

const productNames: Record<string, string[]> = {
  'Phones & Accessories': ['20W USB-C fast charger (carton of 100)', 'Clear shockproof iPhone cases (200 pcs)', 'TWS Bluetooth earbuds, bulk pack', '20,000mAh power bank (50 pcs)', 'Braided USB-C cables (500 pcs)'],
  'Solar & Power': ['450W mono solar panel', '5kVA hybrid inverter', '200Ah lithium battery', 'Solar street light, 100W', 'MPPT charge controller 60A'],
  'Hair & Beauty': ['Bone-straight human hair wig, 24"', 'Kinky curly extensions (bundle of 10)', 'Shea butter body lotion (carton)', 'Lash extension kits (100 sets)'],
  'Fabrics & Fashion': ['Ankara wax print, 6 yards (bale of 50)', 'French lace, assorted (20 pieces)', 'Men’s loafers, mixed sizes (60 pairs)', 'Ladies’ tote bags (100 pcs)'],
  'Home & Kitchen': ['Non-stick pot set, 5 pieces', '1.5L heavy-duty blender', 'Airtight food containers (set of 12)', 'Stainless kettle 2L (40 pcs)'],
  'Machinery & Tools': ['Generator carburettor (box of 30)', 'Cordless drill set 21V', 'Sachet water packaging machine', 'Hand tool kit, 108 pieces'],
}

const suppliers = [
  ['Shenzhen Lumen Electronics', 'Shenzhen, Guangdong'],
  ['Guangzhou Silkroad Textiles', 'Guangzhou, Guangdong'],
  ['Yiwu Everyday Goods Co.', 'Yiwu, Zhejiang'],
  ['Ningbo SunGrid Power', 'Ningbo, Zhejiang'],
  ['Xuchang Crown Hair', 'Xuchang, Henan'],
  ['Foshan HomeCraft', 'Foshan, Guangdong'],
].map(([name, location], i) => ({
  id: oid(),
  name,
  location,
  email: `sales@${name.split(' ')[0]!.toLowerCase()}.cn`,
  phone: `+86 1${int(30, 89)} ${int(1000, 9999)} ${int(1000, 9999)}`,
  address: `${int(1, 300)} Industrial Park Rd, ${location}`,
  description: 'Factory-direct supplier vetted by AfroChinaTrade.',
  website: '',
  logo: img(`sup${i}`),
  verified: i !== 2,
  rating: +(3.8 + rand() * 1.2).toFixed(1),
  reviewCount: int(4, 120),
  responseTime: pick(['< 2 hours', '< 6 hours', '< 24 hours']),
  createdAt: daysAgo(int(120, 400)),
}))

const users: any[] = Array.from({ length: 42 }, (_, i) => {
  const name = `${pick(first)} ${pick(last)}`
  const [city, state] = pick(cities)
  const status = i < 34 ? 'active' : i < 38 ? 'suspended' : i < 41 ? 'blocked' : 'deleted'
  return {
    id: oid(),
    name,
    email: `${name.toLowerCase().replace(/\s+/g, '.')}${i}@gmail.com`,
    phone: `+234 80${int(1, 9)} ${int(100, 999)} ${int(1000, 9999)}`,
    role: i === 0 ? 'admin' : 'customer',
    status,
    suspensionReason: status === 'suspended' ? 'Repeated cancelled orders after dispatch' : undefined,
    suspensionDuration: status === 'suspended' ? daysAgo(-int(3, 20)) : undefined,
    blockReason: status === 'blocked' ? 'Chargeback fraud reported by payment provider' : undefined,
    addresses: [{ street: `${int(1, 90)} Market Road`, city, state, country: 'Nigeria', postalCode: '', isDefault: true }],
    createdAt: daysAgo(int(2, 300)),
    lastLogin: daysAgo(int(0, 20)),
  }
})
const customers = users.filter((u) => u.role === 'customer' && u.status !== 'deleted')

const products: any[] = []
categories.forEach((c) =>
  productNames[c.name]!.forEach((name, j) => {
    const price = int(8, 900) * 1000
    const sup = pick(suppliers)
    products.push({
      id: oid(),
      name,
      description: `${name}. Shipped from ${sup.location} by sea freight; customs cleared at Apapa.`,
      price,
      currency: 'NGN',
      images: [img(name)],
      category: c.name,
      subcategory: c.subs[j % c.subs.length],
      supplierId: { id: sup.id, name: sup.name },
      rating: +(3.4 + rand() * 1.6).toFixed(1),
      reviewCount: int(0, 80),
      stock: rand() < 0.18 ? int(0, 9) : int(12, 600),
      tags: [pick(['bulk', 'best-seller', 'new-arrival', 'fast-shipping', 'factory-direct'])],
      discount: rand() < 0.3 ? pick([5, 10, 15, 20]) : 0,
      isFeatured: rand() < 0.2,
      isNewProduct: rand() < 0.25,
      isSellerFavorite: rand() < 0.15,
      isActive: rand() > 0.08,
      viewCount: int(20, 4000),
      createdAt: daysAgo(int(5, 200)),
    })
  }),
)

const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const
const orders: any[] = Array.from({ length: 96 }, (_, i) => {
  const age = Math.floor((i / 96) ** 1.6 * 90)
  const u = pick(customers)
  const items = Array.from({ length: int(1, 3) }, () => {
    const p = pick(products)
    const quantity = int(1, 6)
    return { productId: p.id, productName: p.name, productImage: p.images[0], quantity, price: p.price, subtotal: p.price * quantity }
  })
  const status =
    age < 2 ? pick(['pending', 'pending', 'processing']) : age < 6 ? pick(['processing', 'shipped', 'pending']) : age < 20 ? pick(['shipped', 'delivered', 'delivered', 'cancelled']) : pick(['delivered', 'delivered', 'delivered', 'cancelled'])
  const addr = u.addresses[0]
  return {
    id: oid(),
    orderId: `ACT-${String(10480 + 96 - i)}`,
    userId: { id: u.id, name: u.name, email: u.email },
    items,
    totalAmount: items.reduce((s, it) => s + it.subtotal, 0),
    status,
    paymentMethod: pick(['Bank transfer', 'Card', 'Pay on delivery']),
    paymentStatus: status === 'delivered' ? 'completed' : status === 'cancelled' ? pick(['failed', 'refunded']) : 'pending',
    trackingNumber: status === 'shipped' || status === 'delivered' ? `MSKU${int(1000000, 9999999)}` : undefined,
    deliveryAddress: { street: addr.street, city: addr.city, state: addr.state, country: 'Nigeria', postalCode: '' },
    notes: rand() < 0.2 ? 'Please call before delivery, warehouse gate closes 5pm.' : undefined,
    createdAt: daysAgo(age),
    updatedAt: daysAgo(Math.max(0, age - 1)),
  }
})

const refunds: any[] = orders
  .filter((o) => o.status === 'delivered' || o.status === 'cancelled')
  .slice(0, 11)
  .map((o, i) => ({
    id: oid(),
    orderId: { id: o.id, orderId: o.orderId, totalAmount: o.totalAmount, status: o.status },
    type: i % 3 ? 'full' : 'partial',
    amount: i % 3 ? o.totalAmount : Math.round(o.totalAmount * 0.4),
    reason: pick(['Items arrived damaged in transit', 'Wrong colour shipped', 'Quantity short by one carton', 'Order cancelled before dispatch', 'Product not as described']),
    status: i < 4 ? 'pending' : pick(['approved', 'rejected', 'processed']),
    adminNotes: i < 4 ? '' : 'Checked against warehouse photos.',
    createdAt: daysAgo(int(0, 30)),
  }))

const tickets: any[] = Array.from({ length: 14 }, (_, i) => {
  const u = pick(customers)
  const category = pick(['order', 'payment', 'product', 'account', 'technical', 'suspension_appeal', 'other'])
  return {
    id: oid(),
    ticketNumber: `TKT-${2300 + i}`,
    userId: { id: u.id, name: u.name, email: u.email },
    subject: pick(['Where is my container?', 'Payment debited twice', 'Can I change delivery address?', 'App crashes on checkout', 'Please review my suspension', 'Need invoice for customs', 'Supplier sent wrong model']),
    category,
    priority: pick(['low', 'medium', 'medium', 'high', 'urgent']),
    status: i < 6 ? pick(['open', 'open', 'in_progress']) : pick(['resolved', 'closed']),
    description: 'I placed an order last week and have not received any update since. Kindly help me check what is happening with it.',
    adminResponse: i < 6 ? '' : 'Thanks for reaching out — this has been sorted.',
    isSuspensionAppeal: category === 'suspension_appeal',
    createdAt: daysAgo(int(0, 25)),
  }
})

const reports: any[] = Array.from({ length: 8 }, (_, i) => ({
  id: oid(),
  type: pick(['spam', 'abuse', 'fraud', 'other']),
  reportedEntityType: pick(['product', 'review', 'user']),
  reportedContent: pick(['Listing photos copied from another seller', 'Review contains insults', 'User asked to pay outside the app', 'Fake discount claim']),
  reporterName: `${pick(first)} ${pick(last)}`,
  description: 'Reported from the mobile app.',
  status: i < 3 ? 'pending' : pick(['resolved', 'dismissed']),
  createdAt: daysAgo(int(0, 40)),
}))

const reviews: any[] = Array.from({ length: 24 }, (_, i) => {
  const p = pick(products)
  const rating = pick([5, 5, 4, 4, 3, 2, 1])
  return {
    id: oid(),
    productId: { id: p.id, name: p.name, images: p.images },
    userName: `${pick(first)} ${pick(last)}`,
    rating,
    comment:
      rating >= 4
        ? pick(['Arrived in good condition, will order again.', 'Exactly as described. My customers love it.', 'Shipping took 5 weeks but quality is solid.'])
        : pick(['Two cartons were crushed.', 'Colour is different from the picture.', 'Seller is a scam, do not buy!!!']),
    response: i % 5 === 0 ? 'Thanks — we have passed this to the supplier.' : undefined,
    isFlagged: i === 3 || i === 9,
    createdAt: daysAgo(int(0, 60)),
  }
})

const threads: any[] = customers.slice(0, 9).map((u, i) => {
  const p = i % 2 ? pick(products) : null
  const msgs = [
    { text: p ? `Hi, is the ${p.name} still available for 20 units?` : 'Good afternoon, my order has not moved for 4 days.', role: 'customer' },
    { text: 'Hello! Let me check with the warehouse and get back to you shortly.', role: 'admin' },
    { text: pick(['Okay thank you, I’m waiting.', 'Can you give a better price for 50?', 'Please what is the delivery time to Kano?']), role: 'customer' },
  ].slice(0, i % 3 === 0 ? 1 : 3)
  const threadId = `thread_${u.id.slice(-6)}`
  return {
    id: oid(),
    threadId,
    customerId: u.id,
    customerName: u.name,
    productName: p?.name,
    productImage: p?.images[0],
    threadType: p ? (i % 4 === 1 ? 'quote_request' : 'product_inquiry') : 'general',
    lastMessage: msgs[msgs.length - 1]!.text,
    lastMessageAt: daysAgo(i, 9 + i),
    status: 'active',
    unreadCount: msgs[msgs.length - 1]!.role === 'customer' ? int(1, 3) : 0,
    _messages: msgs.map((m, k) => ({
      id: oid(),
      threadId,
      senderName: m.role === 'admin' ? 'Store team' : u.name,
      senderRole: m.role,
      text: m.text,
      isRead: m.role === 'admin',
      createdAt: daysAgo(i, 8 + k),
    })),
  }
})

const categoryRows: any[] = categories.map((c, i) => ({
  id: oid(),
  name: c.name,
  description: '',
  subcategories: c.subs,
  imageUrl: img(c.name),
  isActive: true,
  createdAt: daysAgo(300 - i),
}))
const subcategoryRows: any[] = categoryRows.flatMap((c) =>
  c.subcategories.map((s: string) => ({ id: oid(), name: s, categoryId: c.id, categoryName: c.name, isActive: true, createdAt: c.createdAt })),
)
const tags: any[] = ['bulk', 'best-seller', 'new-arrival', 'fast-shipping', 'factory-direct', 'clearance'].map((name, i) => ({
  id: oid(),
  name,
  usageCount: products.filter((p) => p.tags.includes(name)).length,
  createdAt: daysAgo(200 - i),
}))
const collections: any[] = [
  { name: 'Power for small shops', filters: [{ type: 'category', operator: 'equals', value: 'Solar & Power' }] },
  { name: 'Under ₦50k bulk deals', filters: [{ type: 'price_range', value: { max: 50000 } }] },
  { name: 'Top rated this month', filters: [{ type: 'rating_min', operator: 'gte', value: 4.5 }] },
  { name: 'Clearance', filters: [{ type: 'discount_min', operator: 'gte', value: 15 }] },
].map((c, i) => ({ id: oid(), ...c, description: '', isActive: i !== 3, displayOrder: i, productCount: int(4, 20), createdAt: daysAgo(60 - i) }))

const ads: any[] = [
  ['Solar week: 10% off inverters', 'home', 'carousel'],
  ['New Ankara bales just landed', 'home', 'tile'],
  ['Ship with us from Guangzhou', 'app', 'splash'],
  ['Phone accessory restock', 'buy-now', 'carousel'],
].map(([title, where, kind], i) => ({
  id: oid(),
  title,
  description: '',
  imageUrl: img(`ad${i}`),
  linkPath: '/products',
  isActive: i !== 3,
  displayOrder: i,
  placement: { [where!]: kind },
  splashFrequency: kind === 'splash' ? 'daily' : undefined,
  views: int(300, 9000),
  createdAt: daysAgo(int(1, 40)),
}))

/* ── helpers ─────────────────────────────────────────────────────────── */

const ok = (data: any, extra: any = {}) => ({ status: 'success', data, ...extra })
const fail = (message: string) => ({ status: 'error', message })
const paged = (rows: any[], q: any = {}) => {
  const page = Number(q.page) || 1
  const limit = Number(q.limit) || 20
  return ok(rows.slice((page - 1) * limit, page * limit), {
    pagination: { page, limit, total: rows.length, pages: Math.max(1, Math.ceil(rows.length / limit)) },
  })
}
const byNewest = (a: any, b: any) => +new Date(b.createdAt) - +new Date(a.createdAt)
const find = (rows: any[], id: string) => rows.find((r) => r.id === id || r.threadId === id)
const remove = (rows: any[], id: string) => {
  const i = rows.findIndex((r) => r.id === id)
  if (i >= 0) rows.splice(i, 1)
  return ok(null)
}

function bucket(iso: string, groupBy: string) {
  const d = new Date(iso)
  if (groupBy === 'month') return iso.slice(0, 7)
  if (groupBy === 'week') {
    const start = new Date(d)
    start.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    return start.toISOString().slice(0, 10)
  }
  return iso.slice(0, 10)
}

/* ── router ──────────────────────────────────────────────────────────── */

export function demoRequest(method: string, rawUrl: string, body: any = {}, q: any = {}): any {
  const url = rawUrl.split('?')[0]!.replace(/\/$/, '')
  const m = (pattern: string) => {
    const re = new RegExp('^' + pattern.replace(/:\w+/g, '([^/]+)') + '$')
    return url.match(re)
  }
  let r: RegExpMatchArray | null

  // auth
  if (url === '/auth/me') return ok(users[0])
  if (url === '/auth/logout') return ok(null)

  // orders
  if (method === 'get' && url === '/orders') {
    let rows = [...orders].sort(byNewest)
    if (q.status) rows = rows.filter((o) => o.status === q.status)
    if (q.customerId) rows = rows.filter((o) => o.userId.id === q.customerId)
    return paged(rows, q)
  }
  if (url === '/search/orders') {
    const t = String(q.q || '').toLowerCase()
    return ok({ orders: orders.filter((o) => (o.orderId + o.userId.name + o.userId.email + o.id).toLowerCase().includes(t)).sort(byNewest) })
  }
  if ((r = m('/orders/:id')) && method === 'get') return ok(find(orders, r[1]!))
  if ((r = m('/orders/:id/status'))) return ok(Object.assign(find(orders, r[1]!), { status: body.status, updatedAt: new Date().toISOString() }))
  if ((r = m('/orders/:id/tracking'))) return ok(Object.assign(find(orders, r[1]!), { trackingNumber: body.trackingNumber }))

  // products
  if (url === '/products/admin/all') {
    let rows = [...products].sort(byNewest)
    if (q.category) rows = rows.filter((p) => p.category === q.category)
    if (q.status === 'active') rows = rows.filter((p) => p.isActive)
    if (q.status === 'inactive') rows = rows.filter((p) => !p.isActive)
    if (q.search) rows = rows.filter((p) => p.name.toLowerCase().includes(String(q.search).toLowerCase()))
    return paged(rows, q)
  }
  if (url === '/products' && method === 'post') {
    const p = { id: oid(), rating: 0, reviewCount: 0, viewCount: 0, isActive: true, createdAt: new Date().toISOString(), ...body }
    products.unshift(p)
    return ok(p)
  }
  if ((r = m('/products/:id/status'))) return ok(Object.assign(find(products, r[1]!), { isActive: body.isActive }))
  if ((r = m('/products/:id'))) {
    if (method === 'get') return ok(find(products, r[1]!))
    if (method === 'put') return ok(Object.assign(find(products, r[1]!), body))
    if (method === 'delete') return remove(products, r[1]!)
  }

  // catalogue
  const crud = (rows: any[], base: string, make: (b: any) => any = (b) => b) => {
    if (url === base && method === 'get') return ok(rows)
    if (url === base && method === 'post') {
      const row = { id: oid(), isActive: true, createdAt: new Date().toISOString(), ...make(body) }
      rows.unshift(row)
      return ok(row)
    }
    const hit = url.match(new RegExp(`^${base}/([^/]+)$`))
    if (hit) {
      if (method === 'put') return ok(Object.assign(find(rows, hit[1]!), body))
      if (method === 'delete') return remove(rows, hit[1]!)
      if (method === 'get') return ok(find(rows, hit[1]!))
    }
    return undefined
  }
  const catalogue =
    crud(categoryRows, '/categories', (b) => ({ subcategories: [], ...b })) ??
    crud(subcategoryRows, '/subcategories', (b) => ({ ...b, categoryName: find(categoryRows, b.categoryId)?.name })) ??
    crud(suppliers, '/suppliers', (b) => ({ rating: 0, reviewCount: 0, ...b })) ??
    crud(ads, '/ads', (b) => ({ views: 0, ...b }))
  if (catalogue) return catalogue

  if (url === '/tags/all') return ok(tags)
  if (url === '/tags' && method === 'post') {
    const t = { id: oid(), name: body.name, usageCount: 0, createdAt: new Date().toISOString() }
    tags.push(t)
    return ok(t)
  }
  if ((r = m('/tags/:id')) && method === 'delete') return remove(tags, r[1]!)

  if (url === '/collections/admin/all') return ok(collections)
  if (url === '/collections' && method === 'post') {
    const c = { id: oid(), productCount: 0, displayOrder: collections.length, createdAt: new Date().toISOString(), isActive: true, ...body }
    collections.push(c)
    return ok(c)
  }
  if ((r = m('/collections/:id/status'))) { const c = find(collections, r[1]!); c.isActive = !c.isActive; return ok({ collection: c }) }
  if ((r = m('/collections/:id'))) {
    if (method === 'put') return ok(Object.assign(find(collections, r[1]!), body))
    if (method === 'delete') return remove(collections, r[1]!)
  }

  // customers
  if (url === '/users') {
    let rows = [...users].sort(byNewest)
    if (q.status) rows = rows.filter((u) => u.status === q.status)
    if (q.role) rows = rows.filter((u) => u.role === q.role)
    if (q.search) rows = rows.filter((u) => (u.name + u.email).toLowerCase().includes(String(q.search).toLowerCase()))
    const page = Number(q.page) || 1
    const limit = Number(q.limit) || 20
    return ok({ users: rows.slice((page - 1) * limit, page * limit), pagination: { page, limit, total: rows.length, pages: Math.ceil(rows.length / limit) } })
  }
  if ((r = m('/users/:id/orders'))) return ok(orders.filter((o) => o.userId.id === r![1]).sort(byNewest))
  if ((r = m('/users/:id/activity'))) {
    const mine = orders.filter((o) => o.userId.id === r![1])
    const u = find(users, r![1]!)
    return { status: 'success', user: u, activity: { orderCount: mine.length, totalSpent: mine.reduce((s, o) => s + o.totalAmount, 0), joinedAt: u.createdAt, lastActive: u.lastLogin, auditLogs: u._log || [] } }
  }
  if ((r = m('/users/:id/status'))) {
    const u = find(users, r[1]!)
    u._log = [{ id: oid(), action: body.status === 'active' ? 'activated' : body.status, reason: body.reason, previousStatus: u.status, newStatus: body.status, adminId: { name: users[0].name }, createdAt: new Date().toISOString() }, ...(u._log || [])]
    Object.assign(u, { status: body.status, suspensionReason: body.status === 'suspended' ? body.reason : undefined, blockReason: body.status === 'blocked' ? body.reason : undefined, suspensionDuration: body.suspensionDuration })
    return ok(u)
  }
  if ((r = m('/users/:id'))) return ok(find(users, r[1]!))

  // messages
  if (url === '/messages/threads') return ok([...threads].sort((a, b) => +new Date(b.lastMessageAt) - +new Date(a.lastMessageAt)).map(({ _messages, ...t }) => t))
  if ((r = m('/messages/threads/:id'))) {
    const t = find(threads, r[1]!)
    t.unreadCount = 0
    t._messages.forEach((x: any) => (x.isRead = true))
    const { _messages, ...thread } = t
    return ok({ thread, messages: _messages })
  }
  if (url === '/messages' && method === 'post') {
    const t = find(threads, body.threadId)
    const msg = { id: oid(), threadId: t.threadId, senderName: 'Store team', senderRole: 'admin', text: body.text, isRead: true, createdAt: new Date().toISOString() }
    t._messages.push(msg)
    Object.assign(t, { lastMessage: body.text, lastMessageAt: msg.createdAt })
    return ok(msg)
  }
  if (url === '/messages/unread-count') return ok({ count: threads.reduce((s, t) => s + t.unreadCount, 0) })

  // care
  if (url === '/refunds/stats') {
    const byStatus: any = {}
    refunds.forEach((x) => {
      byStatus[x.status] ??= { count: 0, totalAmount: 0 }
      byStatus[x.status].count++
      byStatus[x.status].totalAmount += x.amount
    })
    const total = refunds.reduce((s, x) => s + x.amount, 0)
    return { success: true, data: { total: { totalRefunds: refunds.length, totalAmount: total, avgAmount: total / refunds.length }, byStatus } }
  }
  if (url === '/refunds') return paged([...refunds].filter((x) => !q.status || x.status === q.status).sort(byNewest), q)
  if ((r = m('/refunds/:id/status'))) return ok(Object.assign(find(refunds, r[1]!), body))

  if (url === '/tickets') {
    const rows = tickets.filter((t) => (!q.status || t.status === q.status) && (!q.priority || t.priority === q.priority)).sort(byNewest)
    return ok({ tickets: rows, pagination: { page: 1, limit: 50, total: rows.length, pages: 1 } })
  }
  if ((r = m('/tickets/:id')) && method === 'put') return ok(Object.assign(find(tickets, r[1]!), body))

  if (url === '/reports') {
    const rows = reports.filter((x) => !q.status || x.status === q.status).sort(byNewest)
    return { status: 'success', reports: rows, pagination: { page: 1, limit: 50, total: rows.length, pages: 1 } }
  }
  if ((r = m('/reports/:id/status'))) return ok(Object.assign(find(reports, r[1]!), body))

  if (url === '/reviews/admin/all') return paged(reviews.filter((x) => q.flagged !== 'true' || x.isFlagged).sort(byNewest), q)
  if ((r = m('/reviews/:id/response'))) return ok(Object.assign(find(reviews, r[1]!), { response: body.response, responseAt: new Date().toISOString() }))
  if ((r = m('/reviews/:id/flag'))) return ok(Object.assign(find(reviews, r[1]!), { isFlagged: body.isFlagged }))
  if ((r = m('/reviews/:id')) && method === 'delete') return remove(reviews, r[1]!)

  // analytics
  if (url === '/analytics/revenue') {
    const groupBy = q.groupBy || 'day'
    const from = q.startDate ? new Date(q.startDate) : new Date(0)
    const map = new Map<string, any>()
    orders
      .filter((o) => o.status !== 'cancelled' && new Date(o.createdAt) >= from)
      .forEach((o) => {
        const k = bucket(o.createdAt, groupBy)
        const row = map.get(k) || { date: k, gross: 0, refunded: 0, net: 0, orders: 0 }
        row.gross += o.totalAmount
        row.orders++
        map.set(k, row)
      })
    refunds
      .filter((x) => x.status === 'processed' && new Date(x.createdAt) >= from)
      .forEach((x) => {
        const row = map.get(bucket(x.createdAt, groupBy))
        if (row) row.refunded += x.amount
      })
    return [...map.values()].map((x) => ({ ...x, net: x.gross - x.refunded })).sort((a, b) => a.date.localeCompare(b.date))
  }
  if (url === '/analytics/orders') {
    const from = q.startDate ? new Date(q.startDate) : new Date(0)
    const rows = orders.filter((o) => new Date(o.createdAt) >= from)
    const by = statuses.map((s) => ({ _id: s, count: rows.filter((o) => o.status === s).length, totalAmount: rows.filter((o) => o.status === s).reduce((a, o) => a + o.totalAmount, 0) }))
    return { totalOrders: rows.length, totalRevenue: rows.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + o.totalAmount, 0), byStatus: by }
  }
  if (url === '/analytics/products') {
    return { totalProducts: products.filter((p) => p.isActive).length, topProducts: [...products].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 10), lowStockProducts: products.filter((p) => p.stock < 10 && p.isActive) }
  }
  if (url === '/analytics/most-sold-products') {
    const sold = new Map<string, any>()
    orders
      .filter((o) => o.status !== 'cancelled')
      .forEach((o) =>
        o.items.forEach((it: any) => {
          const row = sold.get(it.productId) || { id: it.productId, name: it.productName, images: [it.productImage], totalQuantitySold: 0, totalRevenue: 0, orderCount: 0 }
          row.totalQuantitySold += it.quantity
          row.totalRevenue += it.subtotal
          row.orderCount++
          sold.set(it.productId, row)
        }),
      )
    return ok([...sold.values()].sort((a, b) => b.totalQuantitySold - a.totalQuantitySold).slice(0, Number(q.limit) || 10))
  }

  if (url === '/notifications/broadcast') return ok({ sent: customers.length })

  return fail(`Sample mode has no data for ${method.toUpperCase()} ${url}.`)
}

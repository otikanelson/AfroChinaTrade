import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Search, Settings as Cog } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { initials } from '@/lib/format';

export const SECTIONS = [
  { to: '/', label: 'Floor', hint: 'Today at a glance', end: true },
  { to: '/orders', label: 'Orders', hint: 'Move orders along, add tracking' },
  { to: '/products', label: 'Products', hint: 'Stock, prices, discounts' },
  { to: '/catalogue', label: 'Catalogue', hint: 'Categories, collections, tags, suppliers' },
  { to: '/customers', label: 'Customers', hint: 'Accounts, suspensions, order history' },
  { to: '/messages', label: 'Messages', hint: 'Chats and quote requests' },
  { to: '/care', label: 'Care', hint: 'Refunds, tickets, reports, reviews' },
  { to: '/money', label: 'Money', hint: 'Revenue, refunds, best sellers' },
  { to: '/promotions', label: 'Promotions', hint: 'Ads and announcements' },
];

const JUMPS = [
  { to: '/products/new', label: 'Add a product', hint: 'Products' },
  { to: '/orders?status=pending', label: 'Orders waiting to be processed', hint: 'Orders' },
  { to: '/care/refunds', label: 'Refund requests', hint: 'Care' },
  { to: '/care/tickets', label: 'Support tickets', hint: 'Care' },
  { to: '/catalogue/suppliers', label: 'Suppliers', hint: 'Catalogue' },
  { to: '/promotions?new=ad', label: 'Create an ad', hint: 'Promotions' },
  { to: '/promotions?broadcast=1', label: 'Send an announcement', hint: 'Promotions' },
  { to: '/settings', label: 'Settings', hint: 'Account' },
];

/** Counts shown beside nav items: work waiting in each place. */
function useWaiting() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const [orders, msgs, refunds, tickets] = await Promise.all([
        api.get('/orders', { status: 'pending', limit: 1 }),
        api.get('/messages/unread-count'),
        api.get('/refunds', { status: 'pending', limit: 1 }),
        api.get('/tickets', { status: 'open', limit: 1 }),
      ]);
      if (!alive) return;
      const total = (r: any) => r.page?.total ?? (Array.isArray(r.data) ? r.data.length : 0);
      setCounts({
        '/orders': orders.ok ? total(orders) : 0,
        '/messages': msgs.ok ? Number(msgs.data?.count ?? msgs.data?.unreadCount ?? 0) : 0,
        '/care': (refunds.ok ? total(refunds) : 0) + (tickets.ok ? total(tickets) : 0),
      });
    };
    load();
    const t = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  return counts;
}

export default function Shell() {
  const { user, demo, signOut } = useAuth();
  const [menu, setMenu] = useState(false);
  const [jump, setJump] = useState(false);
  const counts = useWaiting();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setJump(v => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <a href="#main" className="sr">
        Skip to content
      </a>
      <div className="top">
        <div className="top-in">
          <Link to="/" className="brand" aria-label="AfroChinaTrade admin home">
            <img src="/logo.png" width={56} height={56} alt="" style={{ objectFit: 'cover' }} />{' '}
            <div>
              <b>AfroChinaTrade</b>
              <span> Store admin</span>
            </div>
          </Link>
          <nav className="nav" aria-label="Sections">
            {SECTIONS.map(s => (
              <NavLink
                key={s.to}
                to={s.to}
                end={s.end}
                className={({ isActive }) => (isActive ? 'on' : '')}
              >
                {s.label}
                {counts[s.to] ? (
                  <span className="pip" aria-label={`${counts[s.to]} waiting`}>
                    {counts[s.to]}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </nav>
          <div className="top-tools">
            <button className="jump" onClick={() => setJump(true)}>
              <Search size={15} />
              <span>Jump to</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="me"
              aria-label="Account"
              aria-expanded={menu}
              onClick={() => setMenu(v => !v)}
            >
              {initials(user?.name)}
            </button>
          </div>
        </div>
      </div>
      {menu && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 35 }} onClick={() => setMenu(false)} />
          <div className="menu" role="menu">
            <div className="menu-head">
              <b>{user?.name}</b>
              <div className="small faint">{user?.email}</div>
            </div>
            <Link to="/settings" role="menuitem" onClick={() => setMenu(false)}>
              <Cog size={16} /> Settings
            </Link>
            <button role="menuitem" onClick={() => signOut()}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </>
      )}
      {demo && (
        <div className="sample-bar">
          You’re looking at sample data. Nothing here is real and changes reset when you reload.{' '}
          <button onClick={() => signOut()}>Sign in to the live store</button>
        </div>
      )}
      <main id="main">
        <Outlet />
      </main>
      {jump && <JumpTo onClose={() => setJump(false)} />}
    </>
  );
}

function JumpTo({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const nav = useNavigate();
  const list = useRef<HTMLDivElement>(null);

  const items = useMemo(() => {
    const all = [
      ...SECTIONS.map(s => ({ to: s.to, label: s.label, hint: s.hint, group: 'Go to' })),
      ...JUMPS.map(j => ({ ...j, group: 'Do' })),
    ];
    const t = q.trim().toLowerCase();
    const hits = t ? all.filter(a => (a.label + ' ' + a.hint).toLowerCase().includes(t)) : all;
    if (/^(act-|#)?\w{4,}$/i.test(q.trim()) && t.length >= 4) {
      hits.push({
        to: `/orders?q=${encodeURIComponent(q.trim())}`,
        label: `Find order “${q.trim()}”`,
        hint: 'Orders',
        group: 'Search',
      });
    }
    if (t.length >= 2) {
      hits.push({
        to: `/products?q=${encodeURIComponent(q.trim())}`,
        label: `Products matching “${q.trim()}”`,
        hint: 'Products',
        group: 'Search',
      });
      hits.push({
        to: `/customers?q=${encodeURIComponent(q.trim())}`,
        label: `Customers matching “${q.trim()}”`,
        hint: 'Customers',
        group: 'Search',
      });
    }
    return hits;
  }, [q]);

  useEffect(() => setI(0), [q]);
  useEffect(() => {
    list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  }, [i]);

  const go = (to: string) => {
    onClose();
    nav(to);
  };

  return (
    <div className="cmd" role="dialog" aria-modal="true" aria-label="Jump to">
      <div className="scrim" onClick={onClose} />
      <div className="cmd-box">
        <input
          autoFocus
          value={q}
          placeholder="Go to a section, an order number, a product…"
          onChange={e => setQ(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowDown')
              (e.preventDefault(), setI(v => Math.min(v + 1, items.length - 1)));
            if (e.key === 'ArrowUp') (e.preventDefault(), setI(v => Math.max(v - 1, 0)));
            if (e.key === 'Enter' && items[i]) go(items[i]!.to);
          }}
        />
        <div className="cmd-list" ref={list}>
          {items.map((it, k) => (
            <div key={it.to + it.label}>
              {(k === 0 || items[k - 1]!.group !== it.group) && (
                <div className="cmd-group">{it.group}</div>
              )}
              <button
                className={k === i ? 'on' : ''}
                onMouseEnter={() => setI(k)}
                onClick={() => go(it.to)}
              >
                <b style={{ fontWeight: 600 }}>{it.label}</b>
                <small>{it.hint}</small>
              </button>
            </div>
          ))}
          {!items.length && <div className="empty small">Nothing matches “{q}”.</div>}
        </div>
      </div>
    </div>
  );
}

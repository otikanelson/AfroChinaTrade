import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BellRing, Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { num } from '@/lib/format';
import { useAction, useLoad } from '@/lib/hooks';
import { Drawer, Empty, Field, Head, Problem, Rows, Stamp, Switch, confirm } from '@/ui/kit';
import { ImageField } from './Catalogue';

const SPOTS: Record<string, { label: string; kinds: string[] }> = {
  home: { label: 'Home screen', kinds: ['carousel', 'tile'] },
  'buy-now': { label: 'Buy now screen', kinds: ['carousel', 'tile'] },
  'product-detail': { label: 'Product pages', kinds: ['carousel', 'tile'] },
  app: { label: 'When the app opens', kinds: ['splash'] },
};
const KIND: Record<string, string> = {
  carousel: 'Sliding banner',
  tile: 'Tile',
  splash: 'Full-screen splash',
};

export default function Promotions() {
  const [params, setParams] = useSearchParams();
  const ads = useLoad(() => api.get('/ads', { includeInactive: 'true' }), []);
  const { run } = useAction();
  const [edit, setEdit] = useState<any | null>(params.get('new') === 'ad' ? {} : null);
  const [broadcast, setBroadcast] = useState(params.get('broadcast') === '1');
  const rows: any[] = [...((ads.data as any[]) || [])].sort(
    (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
  );

  async function toggle(ad: any, isActive: boolean) {
    ads.setData(rows.map(x => (x.id === ad.id ? { ...x, isActive } : x)));
    const res = await run(
      () => api.put(`/ads/${ad.id}`, { isActive }),
      isActive ? `“${ad.title}” is showing` : `“${ad.title}” is paused`
    );
    if (!res.ok) ads.reload(true);
  }

  return (
    <>
      <Head
        title="Promotions"
        note="Banners customers see in the app, and announcements sent to every phone."
      >
        <button className="btn" onClick={() => setBroadcast(true)}>
          <BellRing size={16} /> Send an announcement
        </button>
        <button className="btn primary" onClick={() => setEdit({})}>
          <Plus size={16} /> New ad
        </button>
      </Head>
      {ads.error ? (
        <Problem message={ads.error} retry={() => ads.reload()} />
      ) : !ads.data ? (
        <Rows />
      ) : rows.length === 0 ? (
        <div className="sheet">
          <Empty title="No ads running" icon={<Megaphone size={30} />}>
            Add a banner for a sale, a new arrival or a shipping offer.
          </Empty>
        </div>
      ) : (
        <div className="tiles">
          {rows.map(ad => {
            const spots = Object.entries(ad.placement || {}).filter(([, v]) => v);
            return (
              <article key={ad.id} className={`tile ${ad.isActive ? '' : 'off'}`}>
                <img className="cover" src={ad.imageUrl} alt="" />
                <div className="spread">
                  <h3 className="clip">{ad.title}</h3>
                  <Switch
                    checked={!!ad.isActive}
                    onChange={v => toggle(ad, v)}
                    label={`Show ${ad.title}`}
                  />
                </div>
                <div className="chips">
                  {spots.map(([where, kind]) => (
                    <span key={where} className="chip">
                      {SPOTS[where]?.label || where} · {KIND[kind as string] || String(kind)}
                    </span>
                  ))}
                </div>
                <div className="spread small">
                  <span className="faint">
                    {ad.views != null ? (
                      `${num(ad.views)} views`
                    ) : ad.isActive ? (
                      <Stamp status="live">Showing</Stamp>
                    ) : (
                      <Stamp status="paused">Paused</Stamp>
                    )}
                  </span>
                  <div className="row">
                    <button
                      className="btn quiet sm icon"
                      aria-label={`Edit ${ad.title}`}
                      onClick={() => setEdit(ad)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      className="btn quiet sm icon"
                      aria-label={`Delete ${ad.title}`}
                      onClick={async () => {
                        if (
                          !(await confirm({
                            title: `Delete “${ad.title}”?`,
                            body: 'It disappears from the app straight away.',
                            yes: 'Delete ad',
                            danger: true,
                          }))
                        )
                          return;
                        const res = await run(() => api.del(`/ads/${ad.id}`), 'Ad deleted');
                        if (res.ok) ads.reload(true);
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AdForm
        value={edit}
        onClose={() => {
          setEdit(null);
          if (params.get('new')) setParams({});
        }}
        onSaved={() => ads.reload(true)}
        nextOrder={rows.length}
      />
      <Broadcast
        open={broadcast}
        onClose={() => {
          setBroadcast(false);
          if (params.get('broadcast')) setParams({});
        }}
      />
    </>
  );
}

function AdForm({
  value,
  onClose,
  onSaved,
  nextOrder,
}: {
  value: any | null;
  onClose: () => void;
  onSaved: () => void;
  nextOrder: number;
}) {
  const [f, setF] = useState<any>({});
  const { busy, run } = useAction();
  useEffect(() => {
    if (value)
      setF({
        title: '',
        description: '',
        imageUrl: '',
        linkPath: '',
        isActive: true,
        placement: { home: 'carousel' },
        splashFrequency: 'daily',
        splashDuration: 4000,
        displayOrder: nextOrder,
        ...value,
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const id = value?.id;
  const placement = f.placement || {};
  const setSpot = (where: string, kind: string | null) => {
    const next = { ...placement };
    if (kind) next[where] = kind;
    else delete next[where];
    setF({ ...f, placement: next });
  };

  return (
    <Drawer
      open={!!value}
      onClose={onClose}
      title={id ? 'Edit ad' : 'New ad'}
      foot={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn primary"
            form="ad-form"
            disabled={busy || !f.imageUrl || !Object.keys(placement).length}
          >
            {id ? 'Save changes' : 'Publish ad'}
          </button>
        </>
      }
    >
      <form
        id="ad-form"
        className="stack"
        onSubmit={async e => {
          e.preventDefault();
          const body = {
            title: f.title.trim(),
            description: f.description,
            imageUrl: f.imageUrl,
            linkPath: f.linkPath || undefined,
            isActive: f.isActive,
            displayOrder: Number(f.displayOrder) || 0,
            placement,
            splashFrequency: placement.app ? f.splashFrequency : undefined,
            splashDuration: placement.app ? Number(f.splashDuration) : undefined,
          };
          const res = await run(
            () => (id ? api.put(`/ads/${id}`, body) : api.post('/ads', body)),
            id ? 'Ad saved' : 'Ad published'
          );
          if (res.ok) (onSaved(), onClose());
        }}
      >
        <div className="block stack">
          <ImageField
            label="Banner image"
            value={f.imageUrl || ''}
            onChange={imageUrl => setF({ ...f, imageUrl })}
          />
          <Field label="Title" hint="Shown on the banner and to screen readers.">
            <input
              className="input"
              required
              value={f.title || ''}
              onChange={e => setF({ ...f, title: e.target.value })}
            />
          </Field>
          <Field
            label="Opens when tapped"
            hint="An app screen path, e.g. /products or /product-detail/<id>. Leave empty for no link."
          >
            <input
              className="input"
              value={f.linkPath || ''}
              onChange={e => setF({ ...f, linkPath: e.target.value })}
            />
          </Field>
        </div>
        <div className="block stack">
          <h3 style={{ margin: 0 }}>Where it appears</h3>
          {Object.entries(SPOTS).map(([where, s]) => (
            <div key={where} className="spread">
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!placement[where]}
                  onChange={e => setSpot(where, e.target.checked ? s.kinds[0]! : null)}
                />{' '}
                {s.label}
              </label>
              {placement[where] && s.kinds.length > 1 && (
                <select
                  className="select"
                  style={{ width: 170, height: 34 }}
                  value={placement[where]}
                  onChange={e => setSpot(where, e.target.value)}
                  aria-label={`Style on ${s.label}`}
                >
                  {s.kinds.map(k => (
                    <option key={k} value={k}>
                      {KIND[k]}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
          {placement.app && (
            <div className="grid2">
              <Field label="Show the splash">
                <select
                  className="select"
                  value={f.splashFrequency}
                  onChange={e => setF({ ...f, splashFrequency: e.target.value })}
                >
                  <option value="once">Once per customer</option>
                  <option value="daily">Once a day</option>
                  <option value="session">Every time the app opens</option>
                  <option value="always">On every visit to home</option>
                </select>
              </Field>
              <Field label="For (seconds)">
                <input
                  className="input"
                  type="number"
                  min={2}
                  max={15}
                  value={Math.round((f.splashDuration || 4000) / 1000)}
                  onChange={e => setF({ ...f, splashDuration: Number(e.target.value) * 1000 })}
                />
              </Field>
            </div>
          )}
        </div>
        <div className="block stack">
          <Field label="Order" hint="Lower numbers show first.">
            <input
              className="input"
              type="number"
              min={0}
              value={f.displayOrder ?? 0}
              onChange={e => setF({ ...f, displayOrder: e.target.value })}
            />
          </Field>
          <label className="check">
            <input
              type="checkbox"
              checked={!!f.isActive}
              onChange={e => setF({ ...f, isActive: e.target.checked })}
            />{' '}
            Showing in the app
          </label>
        </div>
      </form>
    </Drawer>
  );
}

function Broadcast({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const { busy, run } = useAction();
  useEffect(() => {
    if (open) (setTitle(''), setMessage(''));
  }, [open]);
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Send an announcement"
      sub="Goes to every customer who allows notifications. You can’t unsend it."
      foot={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn primary"
            form="bc-form"
            disabled={busy || !title.trim() || !message.trim()}
          >
            Send to everyone
          </button>
        </>
      }
    >
      <form
        id="bc-form"
        className="block stack"
        onSubmit={async e => {
          e.preventDefault();
          const ok = await confirm({
            title: 'Send this to every customer?',
            body: `“${title.trim()}” will arrive on their phones now.`,
            yes: 'Send now',
          });
          if (!ok) return;
          const res = await run(
            () =>
              api.post('/notifications/broadcast', {
                title: title.trim(),
                message: message.trim(),
                segment: 'all',
              }),
            'Announcement sent'
          );
          if (res.ok) onClose();
        }}
      >
        <Field label="Title" hint={`${title.length}/60`}>
          <input
            className="input"
            maxLength={60}
            required
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. New solar stock has landed"
          />
        </Field>
        <Field label="Message" hint={`${message.length}/180`}>
          <textarea
            className="textarea"
            maxLength={180}
            required
            value={message}
            onChange={e => setMessage(e.target.value)}
          />
        </Field>
      </form>
      <div>
        <p className="small faint" style={{ marginBottom: 8 }}>
          On a customer’s lock screen
        </p>
        <div style={{ background: 'var(--ink)', borderRadius: 22, padding: 18 }}>
          <div
            style={{
              background: 'var(--card)',
              borderRadius: 14,
              padding: '10px 12px',
              display: 'grid',
              gridTemplateColumns: '28px 1fr',
              gap: 10,
            }}
          >
            <img src="/favicon.png" width={28} height={28} alt="" style={{ borderRadius: 6 }} />{' '}
            <div style={{ minWidth: 0 }}>
              <div className="spread small">
                <b>AfroChinaTrade</b>
                <span className="faint">now</span>
              </div>
              <b className="small" style={{ display: 'block' }}>
                {title || 'Your title'}
              </b>
              <span className="small">{message || 'Your message shows here.'}</span>
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  );
}

import { useState } from 'react'
import { api, session } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { API_BASE_URL } from '@/lib/config'
import { label } from '@/lib/format'
import { useAction } from '@/lib/hooks'
import { Field, Head } from '@/ui/kit'

export default function Settings() {
  const { user, signOut } = useAuth()
  const { busy, run } = useAction()
  const [name, setName] = useState(user?.name || '')
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const demo = session.isDemo()

  return (
    <>
      <Head title="Settings" note="Your admin account and how this site connects to the store." />
      <div className="floor-grid" style={{ marginTop: 0 }}>
        <div className="stack" style={{ gap: 22 }}>
          <form
            className="panel stack"
            onSubmit={async (e) => {
              e.preventDefault()
              const res = await run(() => api.put('/auth/me', { name: name.trim() }), 'Name updated')
              if (res.ok) useAuth.setState({ user: { ...user!, name: name.trim() } })
            }}
          >
            <h2>Your account</h2>
            <Field label="Name">
              <input className="input" required value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <dl className="facts">
              <dt>Email</dt>
              <dd>{user?.email}</dd>
              <dt>Role</dt>
              <dd>{label(user?.role)}</dd>
            </dl>
            <div>
              <button className="btn primary" disabled={busy || !name.trim() || name.trim() === user?.name}>
                Save name
              </button>
            </div>
          </form>

          <form
            className="panel stack"
            onSubmit={async (e) => {
              e.preventDefault()
              if (pw.newPassword !== pw.confirm) return (await import('react-hot-toast')).default.error('The new passwords don’t match.')
              const res = await run(() => api.put('/users/profile/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword }), 'Password changed')
              if (res.ok) setPw({ currentPassword: '', newPassword: '', confirm: '' })
            }}
          >
            <h2>Change password</h2>
            <Field label="Current password">
              <input className="input" type="password" autoComplete="current-password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            </Field>
            <div className="grid2">
              <Field label="New password" hint="At least 8 characters">
                <input className="input" type="password" autoComplete="new-password" minLength={8} required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
              </Field>
              <Field label="New password again">
                <input className="input" type="password" autoComplete="new-password" required value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              </Field>
            </div>
            <div>
              <button className="btn primary" disabled={busy || demo}>Change password</button>
            </div>
          </form>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          <section className="panel stack">
            <h2>Connection</h2>
            <dl className="facts">
              <dt>Store server</dt>
              <dd>{demo ? 'Sample data (not connected)' : API_BASE_URL}</dd>
              <dt>Site version</dt>
              <dd>2.0.0</dd>
            </dl>
            <p className="small muted">To point this site at another server, set VITE_API_URL when you build it. See the README.</p>
          </section>
          <section className="panel stack">
            <h2>Sign out</h2>
            <p className="small muted">Signs you out on this browser only.</p>
            <div>
              <button className="btn danger" onClick={() => signOut()}>Sign out</button>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

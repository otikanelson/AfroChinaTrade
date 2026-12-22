import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { API_BASE_URL } from '@/lib/config';

export default function Login() {
  const { signIn, explore } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = await signIn(email, password);
    setBusy(false);
    if (err) setError(err);
    else nav('/', { replace: true });
  }

  return (
    <div className="signin">
      <div className="signin-art" aria-hidden>
        <div>
          <h2>Everything moving between Guangzhou and your customers, on one floor.</h2>
          <p>Orders, stock, customers and support for the AfroChinaTrade store.</p>
        </div>
      </div>
      <div className="signin-form">
        <div className="row">
          <img src="/logo.png" width={56} height={56} alt="" style={{ objectFit: 'cover' }} />{' '}
          <b style={{ font: '800 19px var(--display)' }}>AfroChinaTrade admin</b>
        </div>
        <form onSubmit={submit}>
          <h1 style={{ fontSize: 30 }}>Sign in</h1>
          <label className="field">
            <span>Email</span>
            <input
              className="input"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Password</span>
            <div style={{ position: 'relative' }}>
              <input
                className="input"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={{ paddingRight: 44 }}
              />
              <button
                type="button"
                className="btn quiet sm icon"
                style={{ position: 'absolute', right: 4, top: 4 }}
                aria-label={show ? 'Hide password' : 'Show password'}
                onClick={() => setShow(v => !v)}
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
          {error && (
            <div className="problem small" role="alert">
              {error}
            </div>
          )}
          <button className="btn primary" style={{ height: 44 }} disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="small faint">
            Only store admin accounts can sign in here. Connected to{' '}
            {API_BASE_URL.replace(/^https?:\/\//, '')}.
          </p>
        </form>
        <div className="or">or</div>
        <button
          className="btn"
          style={{ height: 44 }}
          onClick={async () => {
            await explore();
            nav('/', { replace: true });
          }}
        >
          Explore with sample data
        </button>
      </div>
    </div>
  );
}

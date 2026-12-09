import { useEffect, useState, type FormEvent } from 'react';
import { Monitor, Loader2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import VerifyEmail from '@/components/VerifyEmail';
import ForgotPassword from '@/components/ForgotPassword';
import ResetPassword from '@/components/ResetPassword';

function friendlyAuthError(message: string): string {
  if (message.includes('weak_password') || message.includes('pwned')) {
    return 'That password is too easy to guess (it appears in known password leaks). Please choose a longer one with a mix of letters, numbers and symbols.';
  }
  if (message.includes('rate limit')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  return message;
}

export default function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [view, setView] = useState<'auth' | 'forgot' | 'reset'>('auth');

  // When the user clicks the reset link in their email they land back here
  // with a recovery token in the URL; Supabase turns that into a
  // PASSWORD_RECOVERY event, which switches us to the new-password form.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setView('reset');
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) {
          // Email confirmation is disabled server-side; user is signed in directly.
          setNotice('Account created. Welcome to RemoteDesk.');
        } else if (data.user) {
          // Email confirmation is required: session stays null until the
          // user clicks the link in their inbox.
          setPendingVerifyEmail(email);
        } else {
          setNotice('Account created. Please sign in.');
          setMode('signin');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user && !data.session) {
          // Account exists but the email was never verified.
          setPendingVerifyEmail(email);
          return;
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setError(friendlyAuthError(message));
    } finally {
      setBusy(false);
    }
  }

  if (view === 'forgot') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-slate-950 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.15),transparent_60%)]">
        <div className="w-full max-w-md">
          <ForgotPassword onBack={() => setView('auth')} />
        </div>
      </div>
    );
  }

  if (view === 'reset') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-slate-950 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.15),transparent_60%)]">
        <div className="w-full max-w-md">
          <ResetPassword
            onDone={() => {
              setView('auth');
              setMode('signin');
            }}
          />
        </div>
      </div>
    );
  }

  if (pendingVerifyEmail) {
    return (
      <VerifyEmail
        email={pendingVerifyEmail}
        onBack={() => {
          setPendingVerifyEmail(null);
          setMode('signin');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-950 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.15),transparent_60%)]">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/20 border border-blue-500/30">
            <Monitor className="h-7 w-7 text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">RemoteDesk</h1>
          <p className="text-sm text-slate-400 text-center">
            Browser-based remote assistance for ChromeOS and Windows
          </p>
        </div>

        <div className="card p-6 shadow-2xl shadow-blue-950/20">
          <div className="flex gap-1 mb-6 rounded-lg bg-slate-800/60 p-1">
            {(['signin', 'signup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                  setNotice(null);
                }}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
                  mode === m
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-300">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-dark"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-300">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="input-dark"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-rose-900/50 bg-rose-950/40 px-3 py-2 text-sm text-rose-300">
                {error}
              </p>
            )}
            {notice && (
              <p className="rounded-lg border border-emerald-900/50 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-300">
                {notice}
              </p>
            )}

            <button
              type="button"
              onClick={() => setView('forgot')}
              className="-mt-1 text-xs text-blue-400 hover:text-blue-300 underline underline-offset-4"
            >
              Forgot password?
            </button>

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5" />
          Sessions require explicit approval from the device owner every time
        </p>
      </div>
    </div>
  );
}

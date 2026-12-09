import { useState, type FormEvent } from 'react';
import { MailQuestion, Loader2, MailCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Props {
  onBack: () => void;
}

/** Step 1 of password recovery: send the reset link to the user's inbox. */
export default function ForgotPassword({ onBack }: Props) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email);
    setBusy(false);
    if (err) {
      setError(
        err.message.includes('rate')
          ? 'Too many emails sent. Please wait a minute and try again.'
          : 'Could not send the reset email. Please check the address and try again.',
      );
      return;
    }
    setSent(true);
  }

  return (
    <div className="card p-6 shadow-2xl shadow-blue-950/20">
      {sent ? (
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/20 border border-blue-500/30">
            <MailCheck className="h-7 w-7 text-blue-400" />
          </div>
          <h1 className="text-xl font-bold text-white">Check your inbox</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            If an account exists for{' '}
            <span className="font-medium text-slate-200">{email}</span>, a password reset link is
            on its way. Click the link to choose a new password.
          </p>
          <button type="button" onClick={onBack} className="btn-secondary mt-6 w-full">
            Back to sign in
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/25">
              <MailQuestion className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <h1 className="font-semibold text-white">Reset your password</h1>
              <p className="text-xs text-slate-400">
                Enter your email and we will send you a reset link
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className="mb-1.5 block text-sm font-medium text-slate-300">
                Email
              </label>
              <input
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-dark"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-rose-900/50 bg-rose-950/40 px-3 py-2 text-sm text-rose-300">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Send reset link
            </button>
          </form>

          <button
            type="button"
            onClick={onBack}
            className="mt-4 w-full text-center text-sm text-slate-400 hover:text-slate-200 underline underline-offset-4"
          >
            Back to sign in
          </button>
        </>
      )}
    </div>
  );
}

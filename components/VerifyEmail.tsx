import { useState } from 'react';
import { MailCheck, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Props {
  email: string;
  onBack: () => void;
}

/**
 * Shown after sign-up when email confirmation is required. Supabase has sent
 * a confirmation link to the user's inbox; the session only becomes active
 * once the link is clicked. Resending is rate-limited by Supabase.
 */
export default function VerifyEmail({ email, onBack }: Props) {
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resend() {
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.resend({ type: 'signup', email });
    setBusy(false);
    if (err) {
      setError(
        err.message.includes('rate')
          ? 'Too many emails sent. Please wait a minute and try again.'
          : err.message,
      );
      return;
    }
    setResent(true);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-950 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.15),transparent_60%)]">
      <div className="w-full max-w-md">
        <div className="card p-8 text-center shadow-2xl shadow-blue-950/20">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/20 border border-blue-500/30">
            <MailCheck className="h-7 w-7 text-blue-400" />
          </div>
          <h1 className="text-xl font-bold text-white">Verify your email</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            We sent a verification link to{' '}
            <span className="font-medium text-slate-200">{email}</span>. Click the link in that
            email to prove it is you — your account becomes active immediately after.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Keep this tab open. The dashboard unlocks automatically once you verify.
          </p>

          {resent && (
            <p className="mt-4 rounded-lg border border-emerald-900/50 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-300">
              Verification email sent again. Check your inbox.
            </p>
          )}
          {error && (
            <p className="mt-4 rounded-lg border border-rose-900/50 bg-rose-950/40 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          <div className="mt-6 space-y-3">
            <button type="button" onClick={resend} disabled={busy} className="btn-secondary w-full">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Resend verification email
            </button>
            <button type="button" onClick={onBack} className="text-sm text-slate-400 hover:text-slate-200 underline underline-offset-4">
              Use a different email
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

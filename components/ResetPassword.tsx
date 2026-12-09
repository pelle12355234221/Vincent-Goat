import { useState, type FormEvent } from 'react';
import { KeyRound, Loader2, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Props {
  onDone: () => void;
}

/**
 * Step 2 of password recovery: the user arrived via the reset link in their
 * email, so Supabase has signed them into a recovery session. Setting a new
 * password updates the account; they then sign in with it as usual.
 */
export default function ResetPassword({ onDone }: Props) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function validate(): string | null {
    if (password.length < 8) {
      return 'Passwords must be at least 8 characters long.';
    }
    if (password !== confirm) {
      return 'The two passwords do not match.';
    }
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError(
        err.message.includes('weak_password') || err.message.includes('pwned')
          ? 'That password is too easy to guess (it appears in known password leaks). Please choose a different one.'
          : err.message.includes('session')
            ? 'Your reset link has expired. Please request a new reset email.'
            : 'Could not update the password. Please try again.',
      );
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="card p-8 text-center shadow-2xl shadow-blue-950/20">
        <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-emerald-400" />
        <h1 className="text-xl font-bold text-white">Password updated</h1>
        <p className="mt-3 text-sm text-slate-400">
          Your password has been changed. Sign in with your new password.
        </p>
        <button type="button" onClick={onDone} className="btn-primary mt-6 w-full">
          Go to sign in
        </button>
      </div>
    );
  }

  return (
    <div className="card p-6 shadow-2xl shadow-blue-950/20">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/25">
          <KeyRound className="h-5 w-5 text-blue-400" />
        </div>
        <div>
          <h1 className="font-semibold text-white">Choose a new password</h1>
          <p className="text-xs text-slate-400">You verified this request through your email</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium text-slate-300">
            New password
          </label>
          <input
            id="new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="input-dark"
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-medium text-slate-300">
            Confirm new password
          </label>
          <input
            id="confirm-password"
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Type it again"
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
          Update password
        </button>
      </form>
    </div>
  );
}

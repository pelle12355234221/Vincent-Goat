import { useState, type FormEvent } from 'react';
import { ArrowRight, Loader2, KeyRound, Clock, Hash } from 'lucide-react';

interface Props {
  onConnectById: (deviceId: string) => Promise<{ ok: boolean; message: string }>;
  onConnectByCode: (code: string) => Promise<{ ok: boolean; message: string }>;
}

export default function ConnectPanel({ onConnectById, onConnectByCode }: Props) {
  const [targetId, setTargetId] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'id' | 'code' | null>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function submitId(e: FormEvent) {
    e.preventDefault();
    setBusy('id');
    setResult(null);
    const res = await onConnectById(targetId);
    setResult(res);
    setBusy(null);
    if (res.ok) setTargetId('');
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    setBusy('code');
    setResult(null);
    const res = await onConnectByCode(code);
    setResult(res);
    setBusy(null);
    if (res.ok) setCode('');
  }

  return (
    <div className="card p-6">
      <div className="flex items-center gap-2.5">
        <ArrowRight className="h-5 w-5 text-blue-400" />
        <h2 className="font-semibold text-white">Connect to a device</h2>
      </div>

      <form onSubmit={submitId} className="mt-5 space-y-3">
        <label htmlFor="target-id" className="block text-sm font-medium text-slate-300">
          Remote device ID
        </label>
        <div className="flex gap-2">
          <input
            id="target-id"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value.toUpperCase())}
            placeholder="RD-XXXX-XXXX-XXXX"
            className="input-dark font-mono tracking-widest"
          />
          <button type="submit" disabled={busy !== null} className="btn-primary shrink-0">
            {busy === 'id' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            Connect
          </button>
        </div>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
        <span className="h-px flex-1 bg-slate-800" />
        or use a temporary code
        <span className="h-px flex-1 bg-slate-800" />
      </div>

      <form onSubmit={submitCode} className="space-y-3">
        <label htmlFor="code" className="block text-sm font-medium text-slate-300">
          Connection code
        </label>
        <div className="flex gap-2">
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="6-character code"
            maxLength={6}
            className="input-dark font-mono tracking-widest"
          />
          <button type="submit" disabled={busy !== null} className="btn-secondary shrink-0">
            {busy === 'code' ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Use code
          </button>
        </div>
      </form>

      {result && (
        <p
          className={`mt-4 rounded-lg border px-3 py-2 text-sm ${
            result.ok
              ? 'border-emerald-900/50 bg-emerald-950/40 text-emerald-300'
              : 'border-rose-900/50 bg-rose-950/40 text-rose-300'
          }`}
        >
          {result.message}
        </p>
      )}

      <div className="mt-5 flex flex-col gap-1.5 border-t border-slate-800 pt-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <Clock className="h-3 w-3" /> Connection codes expire after 10 minutes and work once
        </span>
        <span className="flex items-center gap-1.5">
          <Hash className="h-3 w-3" /> The other person must approve your request before sharing starts
        </span>
      </div>
    </div>
  );
}

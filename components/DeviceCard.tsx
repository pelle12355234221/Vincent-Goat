import { useState } from 'react';
import { Copy, Check, Monitor, LogOut, RefreshCw } from 'lucide-react';
import type { Device } from '@/lib/types';

interface Props {
  device: Device;
  email: string | null;
  onSignOut: () => void;
}

export default function DeviceCard({ device, email, onSignOut }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(device.device_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — ignore
    }
  }

  return (
    <div className="card p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/25">
            <Monitor className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <h2 className="font-semibold text-white">{device.device_name}</h2>
            <p className="text-xs text-slate-400">{email}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
            device.is_online
              ? 'border-emerald-800 bg-emerald-950/50 text-emerald-400'
              : 'border-slate-700 bg-slate-800/60 text-slate-400'
          }`}
        >
          <span className={`status-dot ${device.is_online ? 'bg-emerald-400' : 'bg-slate-500'}`} />
          {device.is_online ? 'Online' : 'Offline'}
        </span>
      </div>

      <div className="mt-5">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Your device ID</p>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 rounded-lg border border-slate-700 bg-slate-950/70 px-4 py-3 font-mono text-lg tracking-widest text-blue-300">
            {device.device_id}
          </code>
          <button
            type="button"
            onClick={copy}
            title="Copy device ID"
            className="btn-secondary shrink-0 px-3"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <RefreshCw className="h-3 w-3" />
          Share this ID with the person who will assist you
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
        <span className="text-xs capitalize text-slate-500">
          Platform: <span className="text-slate-300">{device.platform}</span>
        </span>
        <button type="button" onClick={onSignOut} className="btn-secondary text-xs px-3 py-1.5">
          <LogOut className="h-3.5 w-3.5" />
          Log out
        </button>
      </div>
    </div>
  );
}

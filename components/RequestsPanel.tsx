import { Inbox, Check, X, MonitorSmartphone, Send } from 'lucide-react';
import type { ConnectionRequest } from '@/lib/types';

interface Props {
  incoming: ConnectionRequest[];
  outgoing: ConnectionRequest[];
  onAccept: (requestId: string) => Promise<void>;
  onReject: (requestId: string) => Promise<void>;
  onCancel: (requestId: string) => Promise<void>;
}

function RequestRow({
  request,
  isIncoming,
  onAccept,
  onReject,
  onCancel,
}: {
  request: ConnectionRequest;
  isIncoming: boolean;
  onAccept: (id: string) => Promise<void>;
  onReject: (id: string) => Promise<void>;
  onCancel: (id: string) => Promise<void>;
}) {
  const peer = isIncoming ? request.from_device_data : request.to_device_data;
  const pending = request.status === 'pending';

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 border border-slate-700">
          {isIncoming ? (
            <MonitorSmartphone className="h-4 w-4 text-blue-400" />
          ) : (
            <Send className="h-4 w-4 text-slate-400" />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">
            {peer?.device_name ?? 'Remote device'}
          </p>
          <p className="font-mono text-xs tracking-wider text-slate-500">{peer?.device_id}</p>
          <p className="mt-0.5 text-xs capitalize text-slate-400">
            {isIncoming ? 'wants to view your screen' : `Request ${request.status}`}
            {request.status === 'accepted' && ' · session ready'}
          </p>
        </div>
      </div>

      {pending && (
        <div className="flex shrink-0 gap-2 self-end sm:self-center">
          {isIncoming ? (
            <>
              <button type="button" onClick={() => onAccept(request.id)} className="btn-primary px-3 py-1.5 text-xs">
                <Check className="h-3.5 w-3.5" /> Accept
              </button>
              <button type="button" onClick={() => onReject(request.id)} className="btn-danger px-3 py-1.5 text-xs">
                <X className="h-3.5 w-3.5" /> Reject
              </button>
            </>
          ) : (
            <button type="button" onClick={() => onCancel(request.id)} className="btn-secondary px-3 py-1.5 text-xs">
              Cancel
            </button>
          )}
        </div>
      )}
    </li>
  );
}

export default function RequestsPanel({ incoming, outgoing, onAccept, onReject, onCancel }: Props) {
  const empty = incoming.length === 0 && outgoing.length === 0;

  return (
    <div className="card p-6">
      <div className="flex items-center gap-2.5">
        <Inbox className="h-5 w-5 text-blue-400" />
        <h2 className="font-semibold text-white">Connection requests</h2>
        {incoming.some((r) => r.status === 'pending') && (
          <span className="ml-auto rounded-full bg-blue-600/20 border border-blue-500/30 px-2 py-0.5 text-xs font-medium text-blue-300">
            {incoming.filter((r) => r.status === 'pending').length} pending
          </span>
        )}
      </div>

      {empty ? (
        <p className="mt-5 rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500">
          No requests in the last 30 minutes. Requests appear here in real time.
        </p>
      ) : (
        <div className="mt-5 space-y-5">
          {incoming.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">Incoming</p>
              <ul className="space-y-2">
                {incoming.map((r) => (
                  <RequestRow key={r.id} request={r} isIncoming onAccept={onAccept} onReject={onReject} onCancel={onCancel} />
                ))}
              </ul>
            </div>
          )}
          {outgoing.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">Sent</p>
              <ul className="space-y-2">
                {outgoing.map((r) => (
                  <RequestRow key={r.id} request={r} isIncoming={false} onAccept={onAccept} onReject={onReject} onCancel={onCancel} />
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

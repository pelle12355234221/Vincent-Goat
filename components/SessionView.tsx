import { useEffect, useRef } from 'react';
import { PhoneOff, MonitorUp, Monitor, Loader2, ShieldAlert, AlertTriangle } from 'lucide-react';
import type { PeerState } from '@/lib/useWebRtcSession';
import type { RemoteSession } from '@/lib/types';

interface Props {
  session: RemoteSession;
  isTarget: boolean;
  peerState: PeerState;
  remoteStream: MediaStream | null;
  localStream: MediaStream | null;
  error: string | null;
  onEnd: () => void;
  onStartSharing: () => void;
  canStartSharing: boolean;
}

const STATE_LABEL: Record<PeerState, string> = {
  idle: 'Idle',
  waiting: 'Waiting for peer to join',
  connecting: 'Negotiating connection',
  connected: 'Connected',
  failed: 'Connection failed',
  ended: 'Session ended',
};

export default function SessionView({
  session,
  isTarget,
  peerState,
  remoteStream,
  localStream,
  error,
  onEnd,
  onStartSharing,
  canStartSharing,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stream = isTarget ? localStream : remoteStream;

  useEffect(() => {
    const el = videoRef.current;
    if (el && stream && el.srcObject !== stream) {
      el.srcObject = stream;
      el.play().catch(() => {});
    }
  }, [stream]);

  const live = peerState === 'connected';
  const dot =
    live ? 'bg-emerald-400' : peerState === 'failed' ? 'bg-rose-400' : 'bg-amber-400';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur">
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          {isTarget ? (
            <MonitorUp className="h-5 w-5 text-blue-400" />
          ) : (
            <Monitor className="h-5 w-5 text-blue-400" />
          )}
          <div>
            <p className="text-sm font-semibold text-white">
              {isTarget ? 'Sharing your screen' : 'Viewing remote screen'}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className={`status-dot ${dot}`} />
              {STATE_LABEL[peerState]}
            </p>
          </div>
        </div>
        <button type="button" onClick={onEnd} className="btn-danger">
          <PhoneOff className="h-4 w-4" />
          {isTarget ? 'Stop sharing' : 'Disconnect'}
        </button>
      </header>

      <div className="flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-6">
        {stream ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={isTarget}
            className="max-h-full w-full rounded-xl border border-slate-800 bg-black object-contain shadow-2xl"
          />
        ) : (
          <div className="flex max-w-md flex-col items-center gap-4 text-center">
            {peerState === 'failed' ? (
              <AlertTriangle className="h-12 w-12 text-rose-400" />
            ) : (
              <Loader2 className="h-12 w-12 animate-spin text-blue-400" />
            )}
            <p className="text-lg font-medium text-white">
              {isTarget ? 'Ready to share your screen' : 'Connecting to the remote screen'}
            </p>
            <p className="text-sm text-slate-400">
              {error ??
                (isTarget
                  ? 'Click Start sharing. Your browser will then ask which screen or window to share.'
                  : 'Once the other side approves and starts sharing, their screen will appear here.')}
            </p>
            {isTarget && peerState !== 'failed' && !localStream && (
              <button type="button" onClick={onStartSharing} disabled={!canStartSharing} className="btn-primary">
                <MonitorUp className="h-4 w-4" />
                Start sharing
              </button>
            )}
            {error && peerState === 'failed' && (
              <button type="button" onClick={onEnd} className="btn-secondary">
                Close session
              </button>
            )}
          </div>
        )}
      </div>

      <footer className="flex items-center justify-center gap-2 border-t border-slate-800 px-4 py-3 text-xs text-slate-500">
        <ShieldAlert className="h-3.5 w-3.5" />
        WebRTC media encrypted via DTLS/SRTP · the screen owner can end this session at any time
      </footer>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useDevice } from '@/lib/useDevice';
import { useDevicePresence } from '@/lib/presence';
import { useConnectionRequests } from '@/lib/useConnectionRequests';
import { useWebRtcSession } from '@/lib/useWebRtcSession';
import { generateCode, generateSessionToken, isValidDeviceId, formatTimeLeft } from '@/lib/utils';
import type { ConnectionCode, RemoteSession } from '@/lib/types';
import DeviceCard from '@/components/DeviceCard';
import ConnectPanel from '@/components/ConnectPanel';
import RequestsPanel from '@/components/RequestsPanel';
import SessionView from '@/components/SessionView';
import { KeyRound, Loader2, Timer } from 'lucide-react';

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const { device, loading: deviceLoading, error: deviceError } = useDevice(user);
  useDevicePresence(device);

  const [codes, setCodes] = useState<ConnectionCode[]>([]);
  const { incoming, outgoing } = useConnectionRequests(device);
  const [activeSession, setActiveSession] = useState<RemoteSession | null>(null);
  const {
    peerState,
    remoteStream,
    localStream,
    error: sessionError,
    isTarget,
    channelReady,
    startSharing,
    stopSharing,
  } = useWebRtcSession({ session: activeSession, myDeviceId: device?.id ?? '' });

  // Load live codes and subscribe to realtime inserts
  useEffect(() => {
    if (!device) return;
    let stopped = false;

    async function load() {
      if (!device) return;
      const { data } = await supabase
        .from('connection_codes')
        .select('*')
        .eq('device_id', device.id)
        .gt('expires_at', new Date().toISOString())
        .is('used_at', null)
        .order('created_at', { ascending: false });
      if (!stopped) setCodes((data ?? []) as ConnectionCode[]);
    }
    void load();
    const interval = setInterval(load, 10_000);
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, [device?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pick up sessions created when a request is accepted (both sides)
  useEffect(() => {
    if (!device || activeSession) return;
    const channel = supabase
      .channel(`sessions-${device.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sessions' }, (payload) => {
        const row = payload.new as RemoteSession;
        if (row.controller_device === device.id || row.target_device === device.id) {
          setActiveSession(row);
        }
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [device?.id, activeSession]); // eslint-disable-line react-hooks/exhaustive-deps

  // Also check for an accepted request's session when the accepted-request list changes
  useEffect(() => {
    if (!device || activeSession) return;
    const acceptedIds = incoming.filter((r) => r.status === 'accepted').map((r) => r.id);
    if (acceptedIds.length === 0) return;

    void (async () => {
      const { data } = await supabase
        .from('sessions')
        .select('*')
        .in('request_id', acceptedIds)
        .eq('status', 'active')
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) setActiveSession(data as RemoteSession);
    })();
  }, [incoming, device?.id, activeSession]); // eslint-disable-line react-hooks/exhaustive-deps

  async function createCode() {
    if (!device) return;
    const { data, error } = await supabase
      .from('connection_codes')
      .insert({
        device_id: device.id,
        code: generateCode(),
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      })
      .select()
      .single();
    if (!error && data) setCodes((c) => [data as ConnectionCode, ...c]);
  }

  async function handleConnectById(
    rawId: string,
  ): Promise<{ ok: boolean; message: string }> {
    if (!device) return { ok: false, message: 'Your device is still registering. Try again.' };
    const trimmed = rawId.trim().toUpperCase();
    if (!isValidDeviceId(trimmed)) {
      return { ok: false, message: 'That does not look like a valid device ID (format: RD-XXXX-XXXX-XXXX).' };
    }
    const { data, error } = await supabase.rpc('request_by_device_id', {
      p_from_device: device.id,
      p_device_id: trimmed,
    });
    if (error) {
      const msg = error.message;
      if (msg.includes('DEVICE_NOT_FOUND'))
        return { ok: false, message: 'No device found with that ID. Double-check it with the other person.' };
      if (msg.includes('OWN_DEVICE'))
        return { ok: false, message: 'That is your own device ID.' };
      return { ok: false, message: 'Could not send the request. Please try again.' };
    }
    const result = data as { duplicate: boolean; target_name: string };
    return {
      ok: true,
      message: result.duplicate
        ? `You already have a pending request to ${result.target_name}. Waiting for their approval.`
        : `Request sent to ${result.target_name}. You will connect as soon as they approve.`,
    };
  }

  async function handleConnectByCode(rawCode: string): Promise<{ ok: boolean; message: string }> {
    if (!device) return { ok: false, message: 'Your device is still registering. Try again.' };
    const trimmed = rawCode.trim().toUpperCase();
    if (trimmed.length !== 6) return { ok: false, message: 'Connection codes are 6 characters.' };
    const { data, error } = await supabase.rpc('request_by_code', {
      p_from_device: device.id,
      p_code: trimmed,
    });
    if (error) {
      const msg = error.message;
      if (msg.includes('CODE_INVALID')) return { ok: false, message: 'That code does not exist.' };
      if (msg.includes('CODE_EXPIRED')) return { ok: false, message: 'That code has expired. Ask for a new one.' };
      if (msg.includes('CODE_USED')) return { ok: false, message: 'That code was already used.' };
      if (msg.includes('OWN_DEVICE')) return { ok: false, message: 'That is your own connection code.' };
      return { ok: false, message: 'Could not use that code. Please try again.' };
    }
    const result = data as { target_name: string };
    return {
      ok: true,
      message: `Code accepted — request sent to ${result.target_name}. Waiting for their approval.`,
    };
  }

  async function handleAccept(requestId: string) {
    const { data, error } = await supabase.rpc('accept_request', { p_request_id: requestId });
    if (!error && data) setActiveSession(data as unknown as RemoteSession);
  }

  async function handleReject(requestId: string) {
    await supabase.rpc('reject_request', { p_request_id: requestId });
  }

  async function handleCancel(requestId: string) {
    await supabase.rpc('cancel_request', { p_request_id: requestId });
  }

  async function handleEndSession() {
    if (!activeSession) return;
    await supabase.rpc('end_session', { p_session_id: activeSession.id });
    setActiveSession(null);
  }

  if (deviceLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 text-slate-400">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading your device…
      </div>
    );
  }

  if (deviceError || !device) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="card max-w-md p-6 text-center">
          <p className="text-rose-300">Could not load your device: {deviceError ?? 'unknown error'}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">RemoteDesk Dashboard</h1>
            <p className="text-sm text-slate-400">Remote assistance for ChromeOS and Windows</p>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          <DeviceCard device={device} email={user?.email ?? null} onSignOut={signOut} />

          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5 text-blue-400" />
                <h2 className="font-semibold text-white">Temporary connection codes</h2>
              </div>
              <button type="button" onClick={createCode} className="btn-primary px-3 py-1.5 text-xs">
                Generate code
              </button>
            </div>

            {codes.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500">
                No active codes. Generate one and read it to the person assisting you — it expires in
                10 minutes and works once.
              </p>
            ) : (
              <ul className="mt-5 space-y-2">
                {codes.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-3"
                  >
                    <code className="font-mono text-lg tracking-[0.3em] text-blue-300">{c.code}</code>
                    <span className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Timer className="h-3.5 w-3.5" />
                      {formatTimeLeft(c.expires_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <ConnectPanel onConnectById={handleConnectById} onConnectByCode={handleConnectByCode} />

          <RequestsPanel
            incoming={incoming}
            outgoing={outgoing}
            onAccept={handleAccept}
            onReject={handleReject}
            onCancel={handleCancel}
          />
        </div>

        <p className="mt-8 text-center text-xs text-slate-600">
          RemoteDesk shares screens over an encrypted WebRTC connection. Controlling the other
          computer's keyboard and mouse requires the RemoteDesk desktop companion app — a browser
          cannot inject input into another operating system, and RemoteDesk never bypasses that
          security boundary.
        </p>
      </div>

      {activeSession && (
        <SessionView
          session={activeSession}
          isTarget={isTarget}
          peerState={peerState}
          remoteStream={remoteStream}
          localStream={localStream}
          error={sessionError}
          onStartSharing={() => void startSharing()}
          canStartSharing={channelReady}
          onEnd={() => {
            stopSharing();
            void handleEndSession();
          }}
        />
      )}
    </>
  );
}

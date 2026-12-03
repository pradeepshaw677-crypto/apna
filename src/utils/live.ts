/**
 * Storefront realtime client.
 *
 * Opens a single Server-Sent Events stream to `/api/public/events` (which is
 * fed by the shared `live_events` table) and fans every change out to the
 * components that asked for it. This is what makes an admin-panel edit appear
 * on the website without a page refresh.
 */

export interface LiveEvent {
  action: string;
  at: number;
  payload?: unknown;
}

const listeners = new Set<(event: LiveEvent) => void>();
const statusListeners = new Set<(connected: boolean) => void>();
let source: EventSource | null = null;
let connected = false;

function emitStatus(next: boolean): void {
  connected = next;
  statusListeners.forEach((listener) => listener(next));
}

function openSource(): void {
  if (source || typeof window === 'undefined' || typeof EventSource === 'undefined') return;
  const next = new EventSource('/api/public/events');
  source = next;
  next.onopen = () => emitStatus(true);
  next.onerror = () => emitStatus(false);
  next.onmessage = (message) => {
    if (!message.data) return;
    try {
      const parsed = JSON.parse(message.data);
      if (!parsed || parsed.type !== 'change') return;
      const event: LiveEvent = {
        action: String(parsed.action || 'change'),
        at: Number(parsed.at) || Date.now(),
        payload: parsed.payload,
      };
      listeners.forEach((listener) => listener(event));
    } catch {
      /* ignore malformed frames */
    }
  };
}

export function subscribeLive(listener: (event: LiveEvent) => void): () => void {
  listeners.add(listener);
  openSource();
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeLiveStatus(listener: (isConnected: boolean) => void): () => void {
  statusListeners.add(listener);
  listener(connected);
  openSource();
  return () => {
    statusListeners.delete(listener);
  };
}

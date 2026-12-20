import type { VisitStatus } from '../types.ts';

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }
  const method = (options.method || 'GET').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers.set('X-Requested-With', 'SIPETA-SMANSA-Client');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string' && data.error.length > 0
        ? data.error
        : 'Terjadi kesalahan saat memproses permintaan.';
    throw new Error(message);
  }
  return data as T;
}

export interface AdminRealtimeEvent {
  event: 'connected' | 'request_created' | 'request_updated' | 'request_deleted' | 'guestbook_updated';
  data: Record<string, unknown>;
}

/**
 * Subscribe to authenticated admin real-time Server-Sent Events (SSE) using fetch()
 * streaming so Bearer tokens remain in request headers (never query strings or storage).
 */
export function subscribeAdminEvents(
  onEvent: (ev: AdminRealtimeEvent) => void,
  onReconnect?: () => void
): () => void {
  let stopped = false;
  let hasConnectedOnce = false;
  let attempt = 0;
  let controller: AbortController | null = null;
  let reconnectTimer: number | null = null;

  const scheduleReconnect = () => {
    if (stopped) return;
    const delayMs = Math.min(2000 * Math.pow(1.5, attempt), 15000);
    attempt += 1;
    reconnectTimer = window.setTimeout(() => {
      void connect();
    }, delayMs);
  };

  const connect = async () => {
    if (stopped) return;
    controller = new AbortController();
    const headers = new Headers({ Accept: 'text/event-stream' });
    if (inMemoryAuthToken) {
      headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
    }

    try {
      const response = await fetch('/api/admin/events', {
        method: 'GET',
        headers,
        credentials: 'include',
        cache: 'no-store',
        signal: controller.signal,
      });

      if (response.status === 401 || response.status === 403) {
        // Session expired or unauthorized; stop retrying
        stopped = true;
        return;
      }

      if (!response.ok || !response.body) {
        scheduleReconnect();
        return;
      }

      attempt = 0;
      if (hasConnectedOnce && onReconnect) {
        onReconnect();
      }
      hasConnectedOnce = true;

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!stopped) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let boundaryIdx = buffer.indexOf('\n\n');
        while (boundaryIdx !== -1) {
          const rawBlock = buffer.slice(0, boundaryIdx);
          buffer = buffer.slice(boundaryIdx + 2);

          let eventName = 'message';
          const dataLines: string[] = [];
          for (const rawLine of rawBlock.split('\n')) {
            const line = rawLine.trimEnd();
            if (!line || line.startsWith(':')) continue;
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trimStart());
            }
          }

          if (dataLines.length > 0) {
            try {
              const parsed = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
              if (
                eventName === 'connected' ||
                eventName === 'request_created' ||
                eventName === 'request_updated' ||
                eventName === 'request_deleted' ||
                eventName === 'guestbook_updated'
              ) {
                onEvent({ event: eventName, data: parsed });
              }
            } catch {
              // ignore malformed SSE chunk
            }
          }

          boundaryIdx = buffer.indexOf('\n\n');
        }
      }

      if (!stopped) {
        scheduleReconnect();
      }
    } catch {
      if (!stopped) {
        scheduleReconnect();
      }
    }
  };

  void connect();

  return () => {
    stopped = true;
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
    }
    if (controller) {
      controller.abort();
    }
  };
}

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAYS_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function getLocalDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTimeStr(date: Date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function getLocalMonthStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatDateIndo(dateStr: string): string {
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return dateStr;
  return `${parts[2]} ${MONTHS_ID[parts[1] - 1]} ${parts[0]}`;
}

export function formatDateTimeIndo(isoStr: string): string {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return isoStr;
  const d = dt.getDate();
  const m = MONTHS_ID[dt.getMonth()];
  const y = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${d} ${m} ${y}, ${hh}:${mm} WIB`;
}

export function formatFullDateIndo(date: Date): string {
  return `${DAYS_ID[date.getDay()]}, ${date.getDate()} ${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const STATUS_STYLE_MAP: Record<
  VisitStatus,
  { bg: string; text: string; border: string; desc: string }
> = {
  'MENUNGGU PERSETUJUAN': {
    bg: 'bg-amber-500/15',
    text: 'text-amber-300',
    border: 'border-amber-400/35',
    desc: 'Pengajuan sudah diterima dan sedang menunggu pemeriksaan admin sekolah.',
  },
  DISETUJUI: {
    bg: 'bg-[#145EFF]/20',
    text: 'text-[#8BCBFF]',
    border: 'border-[#318BFF]/45',
    desc: 'Pengajuan telah disetujui. Silakan hadir sesuai jadwal dan tunjukkan nomor registrasi.',
  },
  DITOLAK: {
    bg: 'bg-red-500/15',
    text: 'text-red-300',
    border: 'border-red-400/35',
    desc: 'Pengajuan belum dapat disetujui. Periksa catatan alasan penolakan dari admin.',
  },
  SELESAI: {
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-300',
    border: 'border-emerald-400/35',
    desc: 'Pengunjung telah melaksanakan kunjungan dan proses penerimaan tamu selesai.',
  },
};

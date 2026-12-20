import { CheckCircle2, Clock, ShieldCheck, XCircle } from 'lucide-react';
import type { VisitStatus } from '../types.ts';
import { STATUS_STYLE_MAP } from '../lib/api.ts';

export function StatusLabel({ status, compact = false }: { status: VisitStatus; compact?: boolean }) {
  const style = STATUS_STYLE_MAP[status];
  const Icon =
    status === 'DISETUJUI'
      ? ShieldCheck
      : status === 'DITOLAK'
      ? XCircle
      : status === 'SELESAI'
      ? CheckCircle2
      : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-semibold whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${style.bg} ${style.text} ${style.border}`}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{status}</span>
    </span>
  );
}

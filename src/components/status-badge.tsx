import { STATUS_TONE, statusLabel, type RequestStatus, type Track } from "@/lib/requests";

export function StatusBadge({ status, track }: { status: RequestStatus; track: Track }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_TONE[status]}`}
    >
      {statusLabel(status, track)}
    </span>
  );
}

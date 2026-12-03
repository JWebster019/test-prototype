import Link from "next/link";
import {
  ACCESS_LEVELS,
  RESOURCE_TYPES,
  TRACKS,
  formatDate,
  type AccessRequest,
} from "@/lib/requests";
import { StatusBadge } from "./status-badge";

export type ListedRequest = AccessRequest & {
  requester?: { email: string } | null;
};

export function RequestList({
  requests,
  showRequester = false,
  empty,
}: {
  requests: ListedRequest[];
  showRequester?: boolean;
  empty: React.ReactNode;
}) {
  if (requests.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-white px-6 py-10 text-center text-muted">
        {empty}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
      {requests.map((r) => (
        <li key={r.id}>
          <Link
            href={`/requests/${r.id}`}
            className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-paper/60 sm:flex-row sm:items-center sm:gap-6"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                <span>#{r.id}</span>
                <span aria-hidden="true">·</span>
                <span>{TRACKS[r.track].label}</span>
              </div>
              <p className="mt-0.5 truncate font-semibold">
                {RESOURCE_TYPES[r.resource_type]}: {r.resource_name}
              </p>
              <p className="text-sm text-muted">
                {ACCESS_LEVELS[r.access_level]}
                {showRequester && r.requester && <> · {r.requester.email}</>}
              </p>
            </div>
            <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1">
              <StatusBadge status={r.status} track={r.track} />
              <span className="text-xs text-muted">Updated {formatDate(r.updated_at)}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="px-5 py-4">
          <div className="h-3 w-32 animate-pulse rounded bg-paper" />
          <div className="mt-2 h-4 w-64 animate-pulse rounded bg-paper" />
        </li>
      ))}
    </ul>
  );
}

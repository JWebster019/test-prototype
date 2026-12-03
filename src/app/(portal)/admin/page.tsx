import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/page-heading";
import { ListSkeleton, RequestList, type ListedRequest } from "@/components/request-list";
import { TRACKS, type RequestStatus, type Track } from "@/lib/requests";
import { createClient, requireAdmin } from "@/lib/supabase/server";

export const metadata = { title: "Review queue" };

const VIEWS: Record<string, { label: string; statuses: RequestStatus[]; empty: string }> = {
  review: { label: "Awaiting review", statuses: ["submitted"], empty: "Nothing waiting for review." },
  info: { label: "Waiting on requester", statuses: ["needs_info"], empty: "No requests waiting on a reply." },
  approved: {
    label: "Approved, not finished",
    statuses: ["approved"],
    empty: "No approved requests waiting on setup or verification.",
  },
  closed: {
    label: "Closed",
    statuses: ["completed", "rejected", "cancelled"],
    empty: "No closed requests yet.",
  },
};

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <PageHeading eyebrow="Admin" title="Review queue" />
      <Suspense fallback={<ListSkeleton rows={5} />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Queue({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin();
  const params = await searchParams;
  const viewKey = typeof params.view === "string" && params.view in VIEWS ? params.view : "review";
  const track =
    params.track === "report_access" || params.track === "report_maintenance"
      ? (params.track as Track)
      : null;
  const view = VIEWS[viewKey];

  const supabase = await createClient();
  let query = supabase
    .from("access_requests")
    .select("*, requester:profiles!access_requests_requester_id_fkey(email)")
    .in("status", view.statuses)
    .order(viewKey === "closed" ? "updated_at" : "created_at", { ascending: viewKey !== "closed" })
    .limit(200);
  if (track) query = query.eq("track", track);
  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const href = (v: string, t: Track | null) =>
    `/admin?view=${v}${t ? `&track=${t}` : ""}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1 rounded-lg bg-paper p-1" aria-label="Status">
          {Object.entries(VIEWS).map(([key, v]) => (
            <Link
              key={key}
              href={href(key, track)}
              aria-current={key === viewKey ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
                key === viewKey ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {v.label}
            </Link>
          ))}
        </nav>
        <nav className="flex gap-1 text-sm" aria-label="Track">
          {([null, "report_access", "report_maintenance"] as (Track | null)[]).map((t) => (
            <Link
              key={t ?? "all"}
              href={href(viewKey, t)}
              aria-current={t === track ? "page" : undefined}
              className={`rounded-full px-3 py-1 font-semibold ring-1 ring-inset ${
                t === track ? "bg-ink text-white ring-ink" : "text-muted ring-line hover:text-ink"
              }`}
            >
              {t ? TRACKS[t].label : "All tracks"}
            </Link>
          ))}
        </nav>
      </div>
      <RequestList requests={(data ?? []) as ListedRequest[]} showRequester empty={view.empty} />
    </div>
  );
}

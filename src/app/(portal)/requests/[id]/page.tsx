import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Eyebrow } from "@/components/brand";
import { Flash } from "@/components/flash";
import { StatusBadge } from "@/components/status-badge";
import { TrackSteps } from "@/components/track-steps";
import {
  ACCESS_LEVELS,
  ACTION_LABELS,
  RESOURCE_TYPES,
  TRACKS,
  availableActions,
  formatDate,
  formatDateTime,
  isActive,
  statusLabel,
  stepStates,
  type AccessRequest,
  type Profile,
  type RequestMessage,
  type StatusAction,
} from "@/lib/requests";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { addComment, changeStatus } from "../actions";

export const metadata = { title: "Request" };

export default function RequestPage({ params, searchParams }: PageProps<"/requests/[id]">) {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="h-40 animate-pulse rounded-lg bg-paper" />}>
        <Flash searchParams={searchParams} />
        <RequestDetail params={params} />
      </Suspense>
    </main>
  );
}

type FullRequest = AccessRequest & { requester: { email: string } | null };

async function RequestDetail({ params }: { params: PageProps<"/requests/[id]">["params"] }) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const viewer = await requireProfile();
  const supabase = await createClient();

  const [{ data: req, error }, { data: msgs, error: msgError }] = await Promise.all([
    supabase
      .from("access_requests")
      .select("*, requester:profiles!access_requests_requester_id_fkey(email)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("request_messages")
      .select("*, author:profiles!request_messages_author_id_fkey(email, role)")
      .eq("request_id", id)
      .order("created_at", { ascending: true }),
  ]);
  if (error) throw new Error(error.message);
  if (msgError) throw new Error(msgError.message);
  if (!req) notFound();

  const request = req as FullRequest;
  const messages = (msgs ?? []) as RequestMessage[];
  const lastChange = [...messages].reverse().find((m) => m.kind === "status_change");
  const states = stepStates(request.status, lastChange?.from_status ?? null);
  const actions = availableActions(request, viewer);
  const track = TRACKS[request.track];

  const fromQueue = viewer.role === "admin" && viewer.id !== request.requester_id;

  return (
    <>
      <Link
        href={fromQueue ? "/admin" : "/requests"}
        className="text-sm font-semibold text-muted hover:text-ink"
      >
        ← {fromQueue ? "Review queue" : "My requests"}
      </Link>
      <header className="space-y-3">
        <Eyebrow>
          Request #{request.id} / {track.label}
        </Eyebrow>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-4xl">{request.resource_name}</h1>
          <StatusBadge status={request.status} track={request.track} />
        </div>
        <p className="text-muted">
          {RESOURCE_TYPES[request.resource_type]} · {ACCESS_LEVELS[request.access_level]} · Submitted{" "}
          {formatDate(request.created_at)}
          {request.requester && viewer.id !== request.requester_id && <> by {request.requester.email}</>}
        </p>
      </header>

      <TrackSteps track={request.track} states={states} />

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <section className="space-y-4">
          <h2 className="font-serif text-2xl">Activity</h2>
          <ol className="space-y-3">
            {messages.map((m) => (
              <MessageItem key={m.id} message={m} request={request} viewer={viewer} />
            ))}
          </ol>
          {isActive(request.status) ? (
            <form action={addComment.bind(null, request.id)} className="space-y-3 rounded-lg border border-line bg-white p-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-semibold">Reply</span>
                {request.status === "needs_info" && viewer.id === request.requester_id && (
                  <span className="block text-sm text-muted">
                    Answering sends the request back to the review queue.
                  </span>
                )}
                <textarea name="body" required maxLength={4000} rows={3} className="field" />
              </label>
              <button className="btn btn-dark">Post reply</button>
            </form>
          ) : (
            <p className="rounded-lg bg-paper px-4 py-3 text-sm text-muted">
              This request is closed. Start a new request if you still need access.
            </p>
          )}
        </section>

        <aside className="order-first space-y-6 lg:order-none">
          {actions.length > 0 && <ActionPanel requestId={request.id} actions={actions} viewer={viewer} />}

          <dl className="space-y-4 rounded-lg border border-line bg-white p-5 text-sm">
            <Detail label="Track">{track.label}</Detail>
            <Detail label="Access to">
              {RESOURCE_TYPES[request.resource_type]}: {request.resource_name}
            </Detail>
            <Detail label="Access level">{ACCESS_LEVELS[request.access_level]}</Detail>
            <Detail label="Needed by">{request.needed_by ? formatDate(request.needed_by + "T12:00:00Z") : "No date given"}</Detail>
            <Detail label="Requester">{request.requester?.email ?? "You"}</Detail>
            <Detail label="Business need">
              <span className="whitespace-pre-wrap">{request.justification}</span>
            </Detail>
          </dl>
        </aside>
      </div>
    </>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

const ACTION_STYLE: Record<StatusAction, string> = {
  approve: "btn-primary",
  complete: "btn-primary",
  confirm: "btn-primary",
  request_info: "btn-outline",
  reject: "btn-ghost-danger",
  cancel: "btn-ghost-danger",
};

function ActionPanel({
  requestId,
  actions,
  viewer,
}: {
  requestId: number;
  actions: StatusAction[];
  viewer: Profile;
}) {
  const needsNote = actions.some((a) => a === "reject" || a === "request_info");
  return (
    <form className="space-y-3 rounded-lg border-2 border-coral/50 bg-white p-5">
      <h2 className="font-semibold">{viewer.role === "admin" ? "Decision" : "Your next step"}</h2>
      {actions.includes("confirm") && (
        <p className="text-sm text-muted">
          Operations has granted this access. Check it works (run a read-only query or open the
          designated tables), then confirm.
        </p>
      )}
      {actions.includes("complete") && (
        <p className="text-sm text-muted">
          Once access is set up in the operations system, mark it here so the requester knows.
        </p>
      )}
      <label className="block space-y-1.5">
        <span className="text-sm font-semibold">
          Note{" "}
          <span className="font-normal text-muted">
            {needsNote ? "(required to reject or ask for info)" : "(optional)"}
          </span>
        </span>
        <textarea name="note" maxLength={4000} rows={3} className="field" />
      </label>
      <div className="flex flex-col gap-2">
        {actions.map((a) => (
          <button
            key={a}
            formAction={changeStatus.bind(null, requestId, a)}
            className={`btn w-full ${ACTION_STYLE[a]}`}
          >
            {ACTION_LABELS[a]}
          </button>
        ))}
      </div>
    </form>
  );
}

function MessageItem({
  message: m,
  request,
  viewer,
}: {
  message: RequestMessage;
  request: AccessRequest;
  viewer: Profile;
}) {
  const who =
    m.author_id === viewer.id ? "You" : (m.author?.email ?? "Someone");
  const adminTag = m.author?.role === "admin" && (
    <span className="rounded bg-crimson/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-crimson">
      Admin
    </span>
  );

  if (m.kind === "status_change" && m.to_status) {
    const verb =
      m.from_status === null
        ? "submitted the request"
        : `changed status to “${statusLabel(m.to_status, request.track)}”`;
    return (
      <li className="flex gap-3">
        <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-coral" />
        <div className="min-w-0 flex-1">
          <p className="text-sm">
            <span className="font-semibold">{who}</span> {adminTag} {verb}
            <span className="text-muted"> · {formatDateTime(m.created_at)}</span>
          </p>
          {m.body && (
            <p className="mt-1.5 whitespace-pre-wrap rounded-lg bg-paper px-4 py-3 text-sm">{m.body}</p>
          )}
        </div>
      </li>
    );
  }

  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold uppercase text-white"
      >
        {(m.author?.email ?? "?").slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1 rounded-lg border border-line bg-white px-4 py-3">
        <p className="text-sm">
          <span className="font-semibold">{who}</span> {adminTag}
          <span className="text-muted"> · {formatDateTime(m.created_at)}</span>
        </p>
        <p className="mt-1 whitespace-pre-wrap">{m.body}</p>
      </div>
    </li>
  );
}

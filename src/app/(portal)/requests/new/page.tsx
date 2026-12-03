import Link from "next/link";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { PageHeading } from "@/components/page-heading";
import { TrackSteps } from "@/components/track-steps";
import { TRACKS, type Track } from "@/lib/requests";
import { createRequest } from "../actions";

export const metadata = { title: "New request" };

export default function NewRequestPage({ searchParams }: PageProps<"/requests/new">) {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <PageHeading eyebrow="New request" title="Request access" />
      <Suspense fallback={<TrackPicker selected={null} />}>
        <NewRequestBody searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function NewRequestBody({ searchParams }: { searchParams: PageProps<"/requests/new">["searchParams"] }) {
  const params = await searchParams;
  const track = params.track === "report_access" || params.track === "report_maintenance"
    ? (params.track as Track)
    : null;

  return (
    <>
      <Flash searchParams={searchParams} />
      <TrackPicker selected={track} />
      {track && <RequestForm track={track} />}
    </>
  );
}

function TrackPicker({ selected }: { selected: Track | null }) {
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">1. Choose a track</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(TRACKS) as Track[]).map((t) => {
          const on = selected === t;
          return (
            <Link
              key={t}
              href={`/requests/new?track=${t}`}
              aria-current={on ? "true" : undefined}
              className={`rounded-lg border-2 p-5 transition-colors ${
                on ? "border-crimson bg-white" : "border-line bg-white hover:border-coral"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-serif text-2xl">{TRACKS[t].label}</span>
                <span
                  className={`h-5 w-5 rounded-full border-2 ${
                    on ? "border-crimson bg-crimson shadow-[inset_0_0_0_3px_white]" : "border-line"
                  }`}
                />
              </div>
              <p className="mt-1 text-muted">{TRACKS[t].summary}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function RequestForm({ track }: { track: Track }) {
  const maintenance = track === "report_maintenance";

  return (
    <section className="space-y-6">
      <div className="space-y-3">
        <h2 className="font-semibold">What happens next</h2>
        <TrackSteps track={track} states={["current", "upcoming", "upcoming"]} />
      </div>

      <form action={createRequest} className="space-y-5 rounded-lg border border-line bg-white p-6">
        <h2 className="font-semibold">2. Request details</h2>
        <input type="hidden" name="track" value={track} />

        {maintenance && (
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Access to</span>
              <select name="resource_type" required className="field" defaultValue="schema">
                <option value="role">Role</option>
                <option value="schema">Schema</option>
                <option value="table">Table</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Access level</span>
              <select name="access_level" required className="field" defaultValue="read_only">
                <option value="read_only">Read-only queries</option>
                <option value="maintain">Maintain designated tables</option>
              </select>
            </label>
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">
            {maintenance ? "Role, schema or table name" : "Report name"}
          </span>
          <input
            name="resource_name"
            required
            maxLength={200}
            placeholder={maintenance ? "e.g. RPT_FINANCE or rpt_finance.monthly_census" : "e.g. Monthly census by unit"}
            className="field"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">Business need</span>
          <span className="block text-sm text-muted">
            {maintenance
              ? "What you'll query or maintain, and why. Operations uses this to grant and log access."
              : "Why you need this report. Your line manager checks this against your entitlement."}
          </span>
          <textarea name="justification" required maxLength={4000} rows={5} className="field" />
        </label>

        <label className="block space-y-1.5 sm:w-64">
          <span className="text-sm font-semibold">
            Needed by <span className="font-normal text-muted">(optional)</span>
          </span>
          <input type="date" name="needed_by" className="field" />
        </label>

        <div className="flex flex-wrap gap-3 pt-2">
          <button className="btn btn-primary">Submit request</button>
          <Link href="/requests" className="btn btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}

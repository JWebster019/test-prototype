import Link from "next/link";
import { Suspense } from "react";
import { Circles, Eyebrow } from "@/components/brand";
import { ListSkeleton, RequestList } from "@/components/request-list";
import { TrackSteps } from "@/components/track-steps";
import { ACTIVE_STATUSES, type AccessRequest } from "@/lib/requests";
import { createClient, requireProfile } from "@/lib/supabase/server";

export default function Overview() {
  return (
    <main>
      <section className="relative overflow-hidden bg-ink text-white">
        <Circles className="absolute -right-40 -top-40 w-[22rem] opacity-40 sm:-right-10 sm:-top-24 sm:w-[26rem] sm:opacity-90" />
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6">
          <Eyebrow>Reporting platform / Access</Eyebrow>
          <h1 className="mt-5 max-w-xl font-serif text-4xl leading-tight sm:text-5xl">
            Request access to reports and tables
          </h1>
          <p className="mt-4 max-w-lg text-lg text-white/75">
            Submit a request, follow it through approval, and keep a record of every decision.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/requests/new" className="btn btn-primary">
              New request
            </Link>
            <Link href="/requests" className="btn border border-white/25 text-white hover:bg-white/10">
              My requests
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-12 sm:px-6">
        <Suspense fallback={null}>
          <AdminSummary />
        </Suspense>

        <section className="space-y-4">
          <div>
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-2 font-serif text-3xl">Two request tracks</h2>
          </div>
          <div className="space-y-4">
            <TrackSteps track="report_access" href="/requests/new?track=report_access" />
            <TrackSteps track="report_maintenance" href="/requests/new?track=report_maintenance" />
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <Eyebrow>Your requests</Eyebrow>
              <h2 className="mt-2 font-serif text-3xl">In progress</h2>
            </div>
            <Link href="/requests" className="text-sm font-semibold text-crimson hover:underline">
              View all →
            </Link>
          </div>
          <Suspense fallback={<ListSkeleton />}>
            <ActiveRequests />
          </Suspense>
        </section>
      </div>
    </main>
  );
}

async function ActiveRequests() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("access_requests")
    .select("*")
    .eq("requester_id", profile.id)
    .in("status", ACTIVE_STATUSES)
    .order("updated_at", { ascending: false })
    .limit(5);
  if (error) throw new Error(error.message);

  return (
    <RequestList
      requests={(data ?? []) as AccessRequest[]}
      empty={
        <>
          Nothing in progress.{" "}
          <Link href="/requests/new" className="font-semibold text-crimson hover:underline">
            Start a request
          </Link>
        </>
      }
    />
  );
}

async function AdminSummary() {
  const profile = await requireProfile();
  if (profile.role !== "admin") return null;

  const supabase = await createClient();
  const counts = await Promise.all(
    (["submitted", "needs_info", "approved"] as const).map(async (status) => {
      const { count } = await supabase
        .from("access_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", status);
      return count ?? 0;
    }),
  );
  const tiles = [
    { label: "Awaiting review", value: counts[0], href: "/admin?view=review" },
    { label: "Waiting on requester", value: counts[1], href: "/admin?view=info" },
    { label: "Approved, not finished", value: counts[2], href: "/admin?view=approved" },
  ];

  return (
    <section className="space-y-4">
      <div>
        <Eyebrow>Admin</Eyebrow>
        <h2 className="mt-2 font-serif text-3xl">Review queue</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className="rounded-lg border border-line bg-white p-5 transition-colors hover:border-coral"
          >
            <p className="font-serif text-4xl text-crimson">{t.value}</p>
            <p className="mt-1 text-sm font-semibold text-muted">{t.label}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

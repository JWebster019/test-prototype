import Link from "next/link";
import { Suspense } from "react";
import { PageHeading } from "@/components/page-heading";
import { ListSkeleton, RequestList } from "@/components/request-list";
import { isActive, type AccessRequest } from "@/lib/requests";
import { createClient, requireProfile } from "@/lib/supabase/server";

export const metadata = { title: "My requests" };

export default function MyRequestsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <PageHeading eyebrow="Your requests" title="My requests">
        <Link href="/requests/new" className="btn btn-primary">
          New request
        </Link>
      </PageHeading>
      <Suspense
        fallback={
          <section className="space-y-3">
            <h2 className="font-serif text-2xl">Active</h2>
            <ListSkeleton />
          </section>
        }
      >
        <MyRequests />
      </Suspense>
    </main>
  );
}

async function MyRequests() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("access_requests")
    .select("*")
    .eq("requester_id", profile.id)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);

  const all = (data ?? []) as AccessRequest[];
  const active = all.filter((r) => isActive(r.status));
  const past = all.filter((r) => !isActive(r.status));

  return (
    <>
      <section className="space-y-3">
        <h2 className="font-serif text-2xl">
          Active <span className="text-muted">({active.length})</span>
        </h2>
        <RequestList
          requests={active}
          empty="No active requests. Requests you submit show here until they're complete."
        />
      </section>
      <section className="space-y-3">
        <h2 className="font-serif text-2xl">
          Past <span className="text-muted">({past.length})</span>
        </h2>
        <RequestList requests={past} empty="Completed, rejected and cancelled requests show here." />
      </section>
    </>
  );
}

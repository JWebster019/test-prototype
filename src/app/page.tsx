import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { logout } from "./login/actions";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16">
      <h1 className="text-3xl font-semibold">Welcome</h1>
      <Suspense fallback={<p className="text-black/50 dark:text-white/50">Loading…</p>}>
        <SignedInUser />
      </Suspense>
    </main>
  );
}

// Reads the session cookie, so it renders per request inside <Suspense>.
async function SignedInUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <p className="text-black/70 dark:text-white/70">
        You are signed in as <strong>{user.email}</strong>.
      </p>
      <form action={logout}>
        <button className="rounded-md bg-foreground px-4 py-2 font-medium text-background hover:opacity-90">
          Log out
        </button>
      </form>
    </>
  );
}

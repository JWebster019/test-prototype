import Link from "next/link";
import { logout } from "@/app/login/actions";
import { requireProfile } from "@/lib/supabase/server";
import { NavLink } from "./nav-link";

export function SiteHeaderShell({ children }: { children?: React.ReactNode }) {
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span aria-hidden="true" className="relative h-7 w-7">
            <span className="absolute right-0 top-0 h-5 w-5 rounded-full bg-crimson" />
            <span className="absolute bottom-0 left-0 h-5 w-5 rounded-full border-[1.5px] border-coral" />
          </span>
          <span className="font-serif text-xl">Access Requests</span>
        </Link>
        {children}
      </div>
    </header>
  );
}

// Nav and account menu. Reads the session, so render it inside <Suspense>.
export async function SiteHeaderNav() {
  const profile = await requireProfile();
  const admin = profile.role === "admin";

  return (
    <>
      <nav className="order-last -mx-1 flex w-full items-center gap-1 overflow-x-auto md:order-none md:mx-0 md:w-auto md:flex-1">
        <NavLink href="/">Overview</NavLink>
        <NavLink href="/requests" exclude="/requests/new">
          My requests
        </NavLink>
        <NavLink href="/requests/new">New request</NavLink>
        {admin && <NavLink href="/admin">Review queue</NavLink>}
      </nav>
      <div className="ml-auto flex items-center gap-3 text-sm">
        <span className="hidden text-white/70 lg:inline">{profile.email}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wider ${
            admin ? "bg-crimson text-white" : "bg-white/10 text-white/80"
          }`}
        >
          {admin ? "Admin" : "Regular"}
        </span>
        <form action={logout}>
          <button className="rounded-md border border-white/20 px-3 py-1.5 font-semibold text-white/90 hover:bg-white/10">
            Log out
          </button>
        </form>
      </div>
    </>
  );
}

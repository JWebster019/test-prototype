import { Suspense } from "react";
import { Circles, Eyebrow } from "@/components/brand";
import { Flash } from "@/components/flash";
import { login, signup } from "./actions";

export const metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="relative flex flex-1 overflow-hidden bg-ink text-white">
      <Circles className="absolute -right-48 -top-40 w-[30rem] opacity-40 sm:-right-16 sm:-top-20 sm:w-[34rem] sm:opacity-100 lg:right-0 lg:top-1/2 lg:w-[40rem] lg:-translate-y-1/2" />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col justify-center gap-10 px-4 py-16 sm:px-6 lg:flex-row lg:items-center lg:justify-start lg:gap-20">
        <div className="max-w-md">
          <Eyebrow>Reporting platform / Access</Eyebrow>
          <h1 className="mt-6 font-serif text-5xl leading-[1.05] sm:text-6xl">Access Requests</h1>
          <p className="mt-4 text-lg text-white/75">
            Request access to reports and tables, and track every approval.
          </p>
        </div>

        <form className="w-full max-w-sm space-y-5 rounded-xl bg-cream p-7 text-ink shadow-2xl">
          <h2 className="font-serif text-2xl">Log in</h2>

          <Suspense>
            <Flash searchParams={searchParams} />
          </Suspense>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Email</span>
            <input name="email" type="email" autoComplete="email" required className="field" />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-semibold">Password</span>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              minLength={6}
              required
              className="field"
            />
          </label>

          <div className="flex gap-3">
            <button formAction={login} className="btn btn-primary flex-1">
              Log in
            </button>
            <button formAction={signup} className="btn btn-outline flex-1">
              Sign up
            </button>
          </div>
          <p className="text-xs text-muted">New accounts start as regular users.</p>
        </form>
      </div>
    </main>
  );
}

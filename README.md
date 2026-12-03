# test-prototype

**Access Requests**: a portal for requesting and approving access to reporting tables and reports. Built with Next.js, **Supabase** (database and auth) and **Vercel** (hosting).

Provisioning access happens in a separate operations system. This app only records requests, replies and decisions.

## Roles and tracks

- **Regular** users submit requests and see their active and past requests with status.
- **Admins** reply in a request's thread, ask for more info, approve, reject, and mark report access as set up.

| Track | Step 1 | Step 2 | Step 3 |
| --- | --- | --- | --- |
| Report access | Report user submits | Line manager (admin) approves | Operations (admin) marks access set up |
| Report maintenance | Reporting analyst requests role/schema/table access | Operations (admin) grants and logs it | Analyst confirms access verified |

Statuses: Awaiting review → (Info requested ↔ Awaiting review) → Approved → Complete, or Rejected / Cancelled.
The rules live in the database (`change_request_status()` and row level security), so they hold even if someone calls the API directly.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Tailwind CSS)
- [Supabase](https://supabase.com) Auth with email and password, via `@supabase/ssr`
- Hosted on [Vercel](https://vercel.com)

## How auth works

| File | What it does |
| --- | --- |
| `src/proxy.ts` | Runs before every page. Refreshes the login session and sends signed-out visitors to `/login`. |
| `src/lib/supabase/proxy.ts` | The session refresh and redirect logic. Public paths are listed in `PUBLIC_PATHS`. |
| `src/lib/supabase/server.ts` | Supabase client for server code, plus `getCurrentUser()`. |
| `src/lib/supabase/client.ts` | Supabase client for browser code. |
| `src/app/login/page.tsx` | Login and sign-up form. |
| `src/app/login/actions.ts` | Server actions: `login`, `signup`, `logout`. |
| `src/app/auth/confirm/route.ts` | Handles the link in the sign-up confirmation email. |
| `src/app/(portal)/` | Signed-in pages: overview, my requests, new request, request detail, admin review queue. |
| `src/app/(portal)/requests/actions.ts` | Server actions: submit, reply, change status. |
| `src/lib/requests.ts` | Track steps, status labels and which actions each role can take. |
| `supabase/migrations/` | Database tables, triggers, status rules and row level security. |

Every page is private by default. To add a public page, add its path to `PUBLIC_PATHS` in `src/lib/supabase/proxy.ts`.
In any server component, `await getCurrentUser()` returns the signed-in user (or `null`).

## Setup

### 1. Supabase

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Go to **Project Settings > API Keys** and copy the **Publishable key** (starts with `sb_publishable_`).
   Older projects can use the `anon` key instead; it goes in the same variable.
3. Copy the **Project URL** (Project Settings > Data API, or the Connect button). It looks like `https://abcd1234.supabase.co`.
4. Go to **Authentication > URL Configuration**:
   - **Site URL**: your Vercel URL, e.g. `https://test-prototype.vercel.app`
   - **Redirect URLs**: add `http://localhost:3000/**` and `https://*-<your-vercel-team>.vercel.app/**` (for preview deploys) and your production URL with `/**`.
5. Email confirmation is on by default under **Authentication > Sign In / Providers > Email**. Leave it on, or turn off "Confirm email" while prototyping so sign-up logs you in right away.

### 2. Create the database tables

1. In Supabase, open **SQL Editor > New query**.
2. Paste the contents of `supabase/migrations/20261203000000_access_requests.sql` and click **Run**.
3. Make yourself an admin (use your login email):

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

Everyone who signs up afterwards starts as a regular user. Run the same `update` to promote someone, or set `role = 'regular'` to demote.

### 3. Run locally

```bash
cp .env.example .env.local   # then paste your URL and key into .env.local
npm install
npm run dev
```

Open http://localhost:3000. You will be sent to `/login`.

### 4. Vercel

1. At [vercel.com/new](https://vercel.com/new), import the `test-prototype` GitHub repo. Framework preset: Next.js (detected automatically).
2. Under **Environment Variables**, add both variables for Production, Preview and Development:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. Deploy. Every push to `main` redeploys production; every pull request gets a preview URL.
4. Whenever you add or change an environment variable, redeploy (Deployments > ⋯ > Redeploy). `NEXT_PUBLIC_` values are built into the site, so a missing one shows up as an Internal Server Error until the next deploy.

Alternatively, Vercel's Supabase integration (Vercel > Integrations > Supabase) can add the environment variables for you.

## Scripts

- `npm run dev`: start the dev server
- `npm run build`: production build
- `npm run lint`: lint

# test-prototype

A Next.js web app with login and logout, using **Supabase** for the database and authentication and **Vercel** for hosting.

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
| `src/app/page.tsx` | Home page for signed-in users, with a Log out button. |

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

### 2. Run locally

```bash
cp .env.example .env.local   # then paste your URL and key into .env.local
npm install
npm run dev
```

Open http://localhost:3000. You will be sent to `/login`.

### 3. Vercel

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

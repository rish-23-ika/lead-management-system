# Lead Management & Email Tracking System

A deployment-ready Next.js 14 application for capturing leads, sending personalized tracked emails via Resend, and monitoring open/click engagement from a live dashboard. Data is stored in Supabase (Postgres).

## Technologies

| Layer | Stack |
|-------|-------|
| Framework | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Database | Supabase (Postgres) |
| Email | [Resend](https://resend.com) (with optional Nodemailer + Gmail fallback) |
| AI (optional) | OpenAI `gpt-4o-mini` for lead classification |
| Deployment | Vercel (single app) |

## Architecture

```
┌─────────────┐     POST /api/submit      ┌──────────────────┐
│  Lead Form  │ ─────────────────────────►│  Next.js API     │
│  (/)        │                           │  Routes          │
└─────────────┘                           └────────┬─────────┘
                                                   │
                    ┌──────────────────────────────┼──────────────────────────────┐
                    │                              │                              │
                    ▼                              ▼                              ▼
            ┌───────────────┐            ┌─────────────────┐            ┌─────────────────┐
            │   Supabase    │            │     Resend      │            │  OpenAI (opt.)  │
            │   (leads)     │            │  (send email)   │            │  classify lead  │
            └───────────────┘            └─────────────────┘            └─────────────────┘
                    ▲
                    │  update opened / clicked
                    │
┌─────────────┐     GET /api/track/open   ┌──────────────────┐
│  Recipient  │ ◄── (1×1 pixel in email)  │  Tracking APIs   │
│  Email      │                           │                  │
│             │ ── GET /api/track/click ─►│  /track/open     │
│             │     (302 redirect)        │  /track/click    │
└─────────────┘                           └──────────────────┘

┌─────────────┐     GET /api/dashboard/stats
│  Dashboard  │ ◄────────────────────────── Supabase aggregates
│  (/dashboard)│     auto-refresh every 30s
└─────────────┘
```

### Request flow

1. User submits the lead form on `/`.
2. `POST /api/submit` inserts the row into Supabase, optionally classifies the requirement with OpenAI, sends a personalized email via Resend, then sets `email_sent = true`.
3. The email contains a **tracking pixel** and a **trackable "Learn more" link**.
4. When the recipient opens the email, their client loads the pixel → `GET /api/track/open?id={leadId}` → `opened` and `opened_at` are set.
5. When they click "Learn more", the browser hits `GET /api/track/click?id={leadId}&url=...` → `clicked` and `clicked_at` are set, then a **302 redirect** sends them to the destination URL.
6. `/dashboard` polls `/api/dashboard/stats` for live metrics and a recent-leads table.

## Email tracking

### Open tracking (pixel)

Emails include a hidden 1×1 image:

```html
<img src="{BASE_URL}/api/track/open?id={leadId}" width="1" height="1" />
```

When the email client loads images, it requests this URL. The API marks the lead as opened (only on the first open) and returns a transparent GIF with `Cache-Control: no-store, no-cache` so proxies don't cache a false "not opened" state.

**Note:** Some clients block images by default; open rates are approximate.

### Click tracking (redirect)

Links use the tracking endpoint instead of the final URL directly:

```
{BASE_URL}/api/track/click?id={leadId}&url=https://example.com
```

The API records the click, then responds with `302 Found` to the decoded `url` parameter.

All tracking URLs use `NEXT_PUBLIC_BASE_URL` so they resolve correctly on your deployed Vercel domain.

## Database setup

1. Create a [Supabase](https://supabase.com) project.
2. Open **SQL Editor** and run the contents of [`supabase/schema.sql`](./supabase/schema.sql):

```sql
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  company TEXT,
  requirement TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  opened BOOLEAN NOT NULL DEFAULT FALSE,
  opened_at TIMESTAMPTZ,
  clicked BOOLEAN NOT NULL DEFAULT FALSE,
  clicked_at TIMESTAMPTZ,
  ai_category TEXT,
  ai_priority TEXT
);
```

3. Copy **Project URL** and **service_role** key from **Settings → API** (never expose the service role key to the browser).

## Environment variables

Copy `.env.example` to `.env.local` and fill in values:

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_BASE_URL` | Yes | Public app URL (`http://localhost:3000` locally, `https://your-app.vercel.app` in production) |
| `SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key (server-only) |
| `RESEND_API_KEY` | Yes* | Resend API key |
| `RESEND_FROM_EMAIL` | No | Verified sender address (default: `onboarding@resend.dev`) |
| `OPENAI_API_KEY` | No | Enables AI category/priority classification; skipped if unset |

\* Or use the Gmail SMTP alternative documented in [`lib/email.ts`](./lib/email.ts).

### Resend free tier

Resend's free tier may only allow sending to your verified email. For arbitrary recipient addresses during development, see the commented **Nodemailer + Gmail** block in `lib/email.ts` and set `GMAIL_USER` + `GMAIL_APP_PASSWORD`.

## Local development

```bash
npm install
cp .env.example .env.local
# Edit .env.local with your credentials
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the lead form and [http://localhost:3000/dashboard](http://localhost:3000/dashboard) for metrics.

## Deploy to Vercel

1. Push the repo to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add all environment variables from `.env.example` in **Project Settings → Environment Variables**.
4. Set `NEXT_PUBLIC_BASE_URL` to your production URL (e.g. `https://your-app.vercel.app`).
5. Deploy.

`npm run build` must pass — run it locally before deploying:

```bash
npm run build
```

## API routes

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/submit` | Create lead, classify (optional), send email, mark sent |
| `GET` | `/api/track/open?id=` | Record email open, return 1×1 GIF |
| `GET` | `/api/track/click?id=&url=` | Record click, redirect to `url` |
| `GET` | `/api/dashboard/stats` | Aggregate metrics + recent leads |

## Security notes

- `SUPABASE_SERVICE_ROLE_KEY` is used only in server-side API routes and bypasses Row Level Security — keep it secret.
- The service role key is never imported in client components.
- Click redirect URLs are validated before redirect to avoid open redirects to malformed URLs.

## License

MIT

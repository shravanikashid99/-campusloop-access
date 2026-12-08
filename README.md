# Campus Loop

**Closed-loop campus facility reporting with voice triage, automatic duplicate merging, and reporter-verified closure.**

> **Live Demo:** [https://campusloop-access-27ez.vercel.app/](https://campusloop-access-27ez.vercel.app/)

---

## Problem

Across university campuses—hostels, teaching laboratories, and mechanical/woodworking workshops—broken or unsafe facilities are reported through scattered channels (WhatsApp groups, paper registers, word of mouth). As a result:
- The same fault is reported repeatedly without visibility into whether anyone is handling it.
- Maintenance staff can mark an issue "fixed" even when the underlying problem still persists.
- Housekeeping, hostel, and workshop staff or students who are not comfortable filling in English forms face friction when reporting issues.

## Chosen Vertical

**Campus** (hostels, teaching labs, and campus workshops). The same asset-QR + multilingual voice triage + reporter-verified closure workflow also applies directly to external research laboratories and industrial workshops.

## Solution

Campus Loop introduces a strict closed-loop workflow tied to physical asset QR codes:
1. **Scan & Report (Voice or Text):** Scanning an asset's QR code opens `/asset/[id]`, where a user can hold-to-record a voice note in any language or type a description.
2. **AI Triage with Deterministic Fallback:** A single server-side Gemini call transcribes, translates to English, and classifies `category` and safety `severity` (`low` | `medium` | `critical`). If the microphone is unavailable, `GEMINI_API_KEY` is omitted, or the AI call fails, a deterministic keyword classifier (`lib/fallbackClassifier.ts`) handles triage so the app remains fully functional without AI.
3. **Confirm Before Submit:** Reporters review and can edit the title, English translation, language, category, and severity before submitting.
4. **Automatic Duplicate Merging:** If an asset already has a non-`verified_closed` issue, new reports merge into that single issue (`report_count + 1`, highest severity across all reports) instead of creating duplicate tickets.
5. **Reporter-Only Fix Verification & Chronic Flagging:** Staff can mark work **In Progress** and **Post fix**, but can **never** set `verified_closed`. Only a `reporter_id` present in `issue_reports` for that issue can confirm **"Works now"** (`verified_closed`) or **"Still broken"** (reopens the same issue ID with `reopen_count + 1`). When total reopens across an asset reach `3`, the asset is automatically flagged as a **chronic failure** with a `system` status event.

## Approach & Architecture

```mermaid
flowchart TD
  A["Scan Asset QR (/asset/[id])"] --> B{"Active non-closed issue exists?"}
  B -- "Yes" --> C["Join existing issue ('I'm seeing this too')"]
  B -- "No" --> D["Voice (MediaRecorder) or Text Report"]
  D --> E["/api/triage: Gemini JSON or Keyword Fallback"]
  E --> F["Confirm & Edit Screen"]
  F --> G["/api/reports: Create open issue + status_event"]
  C --> G
  G --> H["Staff Queue (/dashboard): Start work -> Post fix (fix_posted)"]
  H --> I["Reporter Verification (/issue/[id])"]
  I -- "Works now" --> J["verified_closed"]
  I -- "Still broken" --> K["Reopen same issue (reopen_count + 1)"]
  K --> L{"Total asset reopens >= 3?"}
  L -- "Yes" --> M["Flag asset chronic_flag = true + system event"]
  L -- "No" --> H
  M --> H
```

- **Pure Domain Core (`lib/issueLogic.ts`):** All 6 business rules (report merging, max-severity escalation, staff closure prohibition, participant-only verification, chronic failure threshold, and `status_events` auditing) are implemented as pure TypeScript functions with zero database calls, tested directly with Vitest.
- **Server-Side Persistence (`lib/campusRepo.ts`, `lib/supabaseServer.ts`):** Next.js App Router Route Handlers validate inputs with Zod, invoke `lib/issueLogic.ts`, and persist to Supabase Postgres using the server-only service role key.
- **Database Schema (`supabase/schema.sql`, `supabase/seed.sql`):**
  - `assets` (`id`, `name`, `location`, `zone_type`, `chronic_flag`)
  - `issues` (`id`, `asset_id`, `title`, `category`, `severity`, `status`, `report_count`, `reopen_count`, `created_at`, `updated_at`) with a partial unique index enforcing at most one non-`verified_closed` issue per asset
  - `issue_reports` (`id`, `issue_id`, `reporter_id`, `raw_transcript`, `translated_text`, `language`, `severity`, `created_at`)
  - `status_events` (`id`, `issue_id`, `actor_role`, `action`, `note`, `created_at`)

### How the App Works (Step-by-Step)
1. **Landing, Search & "Post Problem Anywhere" (`/`):** Shows all campus assets (hostels, labs, workshops) with search, zone/open-issue filters, active issue status, severity, and chronic failure badges. Anyone (students or staff) can click **"+ Post Problem Anywhere"** to add a new campus facility/spot and report immediately. A top-bar toggle switches between **Reporter view** and **Staff view** without requiring login.
2. **QR Reporting, Voice Triage & Duplicate Merging (`/asset/[id]` & `/qr`):** Each asset has a printable QR code on `/qr`. Scanning or opening `/asset/[id]` lets reporters:
   - Tap **"I'm seeing this too"** if an active issue already exists (optionally adding a note or escalating severity).
   - Otherwise, hold the mic button to record up to 30s of voice (in any language), tap a quick student problem preset, or type a description, then review/edit the AI or keyword-fallback classification before submitting.
3. **Student "My Reports" Tracker (`/my-reports`):** Tracks every issue reported or joined by the user's browser `reporter_id`, highlighting any `fix_posted` issues awaiting their confirmation.
4. **Staff Triage & Live Queue (`/dashboard`):** Staff see active issues prioritized by `severity` → `report_count` → oldest first, with **Live (8s)** auto-refresh, queue filters (`All`, `Critical`, `Chronic`, `Awaiting confirmation`), and chronic assets highlighted with a *"Consider replacing"* hint. Staff can click **Start work** (`in_progress`) and **Post fix** (`fix_posted`, via an accessible modal), but cannot close issues themselves.
5. **Timeline & Reporter-Only Closure (`/issue/[id]`):** Displays the vertical `status_events` stepper (with reopen events highlighted) and merged reports. Only a `reporter_id` that reported or joined the issue sees **"Works now"** (`verified_closed`) and **"Still broken"** (reopens the same issue and flags the asset as chronic at 3 total reopens).

### Project Structure
- `app/` — Next.js App Router pages (`/`, `/my-reports`, `/asset/[id]`, `/issue/[id]`, `/dashboard`, `/qr`) and API routes (`/api/assets`, `/api/reports`, `/api/my-reports`, `/api/triage`, `/api/issues/[id]/staff-action`, `/api/issues/[id]/verify`, `/api/demo/reset`)
- `components/` — Feature components (`TopBar`, `Footer`, `DemoProvider`, `AssetsExplorerClient`, `MyReportsClient`, `AssetReportClient`, `VoiceTriageBox`, `DashboardClient`, `IssueDetailClient`, `QrPrintClient`) and reusable design system primitives in `components/ui/` (`Button`, `Card`, `Badge`, `StatCard`, `PageHeader`, `EmptyState`, `Skeleton`, `Toast`, `Banner`, `Modal`)
- `lib/` — Pure business rules (`issueLogic.ts`), fallback classifier (`fallbackClassifier.ts`), Gemini triage (`geminiTriage.ts`), Zod schemas (`schemas.ts`), rate limiter (`rateLimit.ts`), Supabase server client (`supabaseServer.ts`), and repository (`campusRepo.ts`)
- `supabase/` — `schema.sql` (tables, indexes, RLS, `service_role` grants) and `seed.sql` (6 assets, 5 issues)
- `tests/` — Vitest unit tests (`issueLogic.test.ts`, `fallbackClassifier.test.ts`, `rateLimit.test.ts`)

### Pages & Routes
- `/` — Landing page with hero, 4-step walkthrough, search & zone filters, **"+ Post Problem Anywhere"** modal, and asset grid
- `/my-reports` — Student/reporter tracker showing reported & joined issues and fixes awaiting confirmation
- `/asset/[id]` — Asset details, **"I'm seeing this too"** join flow, circular voice mic button, quick presets, and confirm-before-submit review
- `/issue/[id]` — Vertical `status_events` timeline stepper, merged reports, and participant-only **"Works now"** / **"Still broken"** controls
- `/dashboard` — Live-refreshing staff queue sorted by `severity` → `report_count` → oldest first, 4 stat cards, filters, chronic highlights, **"Start work"**, and **"Post fix"** modal
- `/qr` — Printable QR sheet generated with `qrcode` linking each asset to `/asset/[id]`

## Tech Stack

- **Framework:** Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS + `lucide-react`
- **Database:** Supabase Postgres (server-only via `@supabase/supabase-js` and service role key)
- **AI Triage:** Gemini API (`GEMINI_MODEL`, e.g. `gemini-3.5-flash-lite` or `gemini-2.5-flash`) + local keyword fallback
- **Validation:** Zod on every API route input and AI JSON output
- **QR Generation:** `qrcode`
- **Testing:** Vitest
- **Deployment:** Vercel

## Security & Testing Notes

- **Row Level Security (RLS):** Enabled on all four tables (`assets`, `issues`, `issue_reports`, `status_events`) with **no public policies**. Browser code never receives `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY`.
- **No Audio Storage:** Browser `MediaRecorder` clips (capped at 30 seconds and 1 MB) are held in memory only for the single `/api/triage` request and immediately discarded.
- **Rate Limiting:** `/api/triage` enforces an in-memory per-IP rate limit (`lib/rateLimit.ts`, 15 requests/minute) returning HTTP `429` with `Retry-After`.
- **Input & Output Validation:** Every API route validates payloads and route UUIDs with Zod; Gemini responses are parsed and validated against `triageResultSchema`.
- **Unit Tests:** Run `npm run test` (or `npm.cmd test` on Windows) to execute Vitest suites covering `lib/issueLogic.ts`, `lib/fallbackClassifier.ts`, and `lib/rateLimit.ts`.

## Assumptions (Demo Mode)

- **No Login / Authentication:** Reporters are anonymous—a random `reporter_id` is generated and persisted in `localStorage`, and sent with report and verification requests.
- **Role Toggle:** A top-bar switch toggles between **Reporter view** and **Staff view** for demonstration purposes without authentication.
- **Simulated Data:** A visible **"Simulated demo data"** banner is shown across all pages, and a **"Reset demo data"** button restores the 6 seeded assets and 5 sample issues.

## Setup Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your keys:
   ```env
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_MODEL=gemini-2.5-flash
   ```
   *(Leaving `GEMINI_API_KEY` blank still works via the keyword fallback classifier.)*
3. **Initialize Supabase database:**
   Run `supabase/schema.sql` and then `supabase/seed.sql` in your Supabase SQL Editor.
4. **Run tests & typecheck:**
   ```bash
   npm run test
   npm run typecheck
   ```
5. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

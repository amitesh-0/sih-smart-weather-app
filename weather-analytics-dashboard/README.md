# MetShield — National Weather Big Data Analytics Platform

**SIH26069 (Weather)** — Frontend module: Web Dashboard & Admin Moderation.

This repo contains the **frontend** portion of the platform: the analytics dashboard,
the filter system, and the admin moderation panel. It runs fully on realistic **mock
data**, so it works today without the backend. When the team's REST API is ready, it
connects by changing **one flag** — no component rewrites.

---

## Run it locally

Requirements: [Node.js](https://nodejs.org) (v18+) and [pnpm](https://pnpm.io)
(`npm install -g pnpm`).

```bash
pnpm install     # install dependencies (first time only)
pnpm dev         # start the dev server
```

Open **http://localhost:3000**

- `/` — analytics dashboard (stats, filters, reports table)
- `/admin` — moderation panel (review low-trust reports)

---

## Tech stack

- **Next.js 16** (App Router) + **React 19**
- **TypeScript** — everything is typed to the API contract
- **Tailwind CSS v4** — styling via design tokens
- **SWR** — data fetching, caching, and auto-revalidation
- **lucide-react** — icons

---

## Project structure

```
app/
  page.tsx              Dashboard page (wires filters -> data -> table)
  admin/page.tsx        Admin moderation page
  layout.tsx            Root layout + fonts
  globals.css           Theme tokens (emergency-ops palette)

components/
  filter-bar.tsx        Date range, event chips, severity toggles, status dropdown
  reports-table.tsx     Dense, readable data table
  stats-row.tsx         Summary metric cards
  moderation-panel.tsx  Approve / Flag as Fake / Escalate to NDRF
  app-shell.tsx         Header + navigation
  badges.tsx            Severity + verification status badges
  event-icon.tsx        Weather event icon + label mapping

lib/
  types.ts              Domain types = the API contract
  api.ts                THE SWAP SEAM (mock <-> real API)
  use-reports.ts        Filter state + SWR data hooks
  mock-data.ts          Realistic in-memory report generator
  format.ts             Date/number formatting helpers
```

---

## How the data flows

```
Filter control  ->  filter state (use-reports)  ->  SWR key
                                                       |
                                                       v
                              api.ts fetchReports()  ->  UI re-renders
```

- Every filter is a controlled input bound to one `ReportFilters` object.
- Changing any filter creates a new SWR cache key, which auto-refetches. No manual
  `useEffect` fetching, no race conditions.
- After a moderation action, `mutate()` revalidates so the screen stays in sync.

---

## Connecting the real API (later)

The whole app talks to the backend through **one file**: `lib/api.ts`.

1. Set the environment variable:
   ```
   NEXT_PUBLIC_API_URL=https://your-teammate-api.example.com
   ```
2. In `lib/api.ts`, flip:
   ```ts
   const USE_MOCK = false
   ```

That's it. `filtersToQuery()` already serializes filters into query params, and the
moderation actions already POST to `/reports/:id/moderate`. If field names differ,
adjust `lib/types.ts` — the components never change.

---

## Owner

Frontend / Web Dashboard & Admin module.

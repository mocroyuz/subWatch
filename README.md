# Banana Sub

Subscription management and price monitoring.

## Stack

React 19, Vite, TypeScript, Tailwind CSS 4, React Router, Supabase and Lucide React.

## Getting started

```bash
npm install
npm run dev
npm run build
npm run lint
```

## Environment

Configure these Vite environment variables before running the app:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`)

The app uses Supabase authentication and account-scoped subscription records. Sample data in `src/data/mock.ts` is intentionally retained for visual previews and demo sections; it is not a substitute for a user's persisted subscription data.

## Structure

```
src/
  components/
    ui/          Shared buttons, fields, modal, panels and badges
    layout/      App shell, sidebar, public site layout and route guards
    landing/     Marketing site sections
    dashboard/   Reusable subscription UI and logos
  context/       Authentication and retained demo subscription context
  services/      Supabase-backed subscription, notification and finance services
  data/          Sample data, legal details and static content
  lib/           Formatting, validation, Supabase client and savings helpers
  pages/         Public pages and authenticated dashboard pages
  types/         Shared TypeScript types
```

## Legal pages

The Terms of Service (`/terms`), Privacy Policy (`/privacy`) and Help & Support (`/help`) read publication facts from `src/data/legal.ts`. Complete every field marked REQUIRED with accurate information before making paid plans public. Update the privacy policy when data types, providers or browser storage change.

## Design tokens

Colors, radii and shadows are defined in `src/index.css` under `@theme`.

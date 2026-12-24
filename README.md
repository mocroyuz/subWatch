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

- `VITE_SITE_URL` (optional): the public address, without a final slash. Canonicals, sitemap, robots.txt and sharing cards use it. Default: `https://subwatch.onrender.com`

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

## Search engines and AI assistants

`npm run build` ends with `scripts/prerender.mjs`, which writes the public pages as plain HTML (most AI robots do not run JavaScript), a `noindex` file for each private page, `robots.txt` and `sitemap.xml`. `npm run check:seo` then reads `dist` as a robot would.

- A public page calls `useSeo` for its title, description, canonical and structured data. A page that does not is kept out of search results.
- New public page: add its route and its file in `src/App.tsx`, its address in `src/seo/site.ts` and `src/entry-prerender.tsx`.
- New private page: add its address to `privatePages` in `src/entry-prerender.tsx`.
- `src/data/product.ts` lists what the product does. The features page, the guides and the structured data read it: keep it true.
- `src/data/tools.ts` holds the sources of the comparison and the date they were read. Check them again before changing that date.
- Prices only enter the structured data once `paymentMode` is `live` in `src/data/legal.ts`.

## Blog

`/blog` lists the articles of `src/blog/posts.ts`, in French only. To add one: a line in that file, and `src/blog/articles/<slug>.tsx`. Address, sitemap, RSS feed (`/blog/rss.xml`) and structured data follow at the next build. `cover` picks one of the drawings of `src/blog/Cover.tsx`; `card` says that `public/blog/cards/<slug>.jpg` (1200 by 630) exists. When the facts are checked again, change `updated`.

## Legal pages

The Terms of Service (`/terms`), Privacy Policy (`/privacy`) and Help & Support (`/help`) read publication facts from `src/data/legal.ts`. Complete every field marked REQUIRED with accurate information before making paid plans public. Update the privacy policy when data types, providers or browser storage change.

## Design tokens

Colors, radii and shadows are defined in `src/index.css` under `@theme`.

# SubWatch

Subscription management and price monitoring. This repository contains the initial frontend: marketing site, authentication screens and dashboard, all running on mock data.

## Stack

React 19, Vite, TypeScript, Tailwind CSS 4, React Router, Lucide React.

## Getting started

```bash
npm install
npm run dev      # development server
npm run build    # type-check and production build
npm run lint
```

In demo mode any valid email and a non-empty password sign you in.

## Structure

```
src/
  components/
    ui/          Button, fields, modal, panel, stat card, badges (design system)
    layout/      AppLayout, Sidebar, SiteLayout, AuthLayout, route guards
    landing/     Navbar, hero, dashboard preview, features, pricing, footer
    dashboard/   Subscription table, lists, add-subscription modal
  context/       AuthContext, SubscriptionsContext
  services/      authService (interface + mock implementation)
  data/          Mock data and static content
  lib/           Formatting, validation, savings helpers
  pages/         Landing, login, sign up, info pages, dashboard/*
  types/         Shared TypeScript types
```

## Connecting real authentication

Components only depend on the `AuthService` interface in `src/services/authService.ts`. Implement it against a real backend and pass it to `<AuthProvider service={...} />`.

## Design tokens

Colors, radii and shadows are defined once in `src/index.css` under `@theme`.

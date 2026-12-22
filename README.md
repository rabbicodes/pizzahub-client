# PizzaHub — Pizza Ordering & Delivery Platform (Client)

Next.js frontend for PizzaHub: customers discover local pizza restaurants and
order, vendors (restaurant owners) publish menu items and manage orders, and
admins moderate users, menu items and payments.

- **Live site**: deployment pending — set `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL`
  to the production frontend URL when deploying (see Deployment below).
- **Server repository**: `pizzahub-server` (Express API — see that repo's README)
- **Client repository**: `pizzahub-client` (this repo)

## Features

- Public: home (hero, featured Premium items, categories, Why Choose PizzaHub,
  How It Works), Browse Menu with search / category / location filters, price
  sorting and pagination
- Auth: email/password (min 6 chars, upper + lower case enforced) and Google,
  role selection at signup (Customer or Vendor only — never Admin), optional
  profile image uploaded via the server ImgBB endpoint
- Private item details with customer-only ordering (delivery date + address)
- Role dashboards: Customer (overview, my orders, cancel pending, status
  timeline), Vendor (overview, menu CRUD + availability, customer orders
  accept/reject, Premium subscription via Stripe), Admin (overview with
  charts, user management + block/unblock, menu approvals, transactions)
- Dark/light mode, Framer Motion animations, Recharts dashboard graphs,
  Sonner toasts, loading skeletons, empty/error states, custom 404
- Optional features included: dark/light toggle and order status timeline

## Tech stack (npm packages)

- `next@16.5.1`, `react@19.3.1`, `react-dom@19.3.1` (App Router, Turborepo monorepo)
- `better-auth@1.7.31` (MongoDB adapter + JWT plugin), `mongodb` (adapter peer)
- `@workspace/ui` — shadcn/ui (Base UI) components, Tailwind CSS v4
- `framer-motion`, `lucide-react`, `next-themes`, `sonner`, `recharts`

## Architecture

Better Auth lives **only** in this Next.js app:

- `apps/web/lib/auth.ts` — server config: MongoDB adapter (reuses the
  singleton client in `lib/db.ts`), email/password, Google, JWT plugin
  (EdDSA, issuer = `BETTER_AUTH_URL`, audience `pizzahub-api`, 1h expiry),
  additional user fields (`role`, `isBlocked`, `businessName`,
  `subscriptionPlan`, `subscriptionExpiresAt`) with server-side hooks that
  reject non-customer/vendor signup roles and block role/plan changes via
  profile updates.
- `apps/web/lib/auth-client.ts` — browser client with `jwtClient()`.
- `apps/web/app/api/auth/[...all]/route.ts` — the **only** Next.js API route.
- `apps/web/lib/api.ts` — centralized Express client: fetches a fresh JWT via
  `authClient.token()` per protected call and sends
  `Authorization: Bearer <JWT>` (tokens are never stored in localStorage).
- All business APIs are in the Express server repo; it verifies JWTs with
  `jose` against `GET /api/auth/jwks` and re-reads role/plan/blocked from
  MongoDB on every request.

Mongo lifecycle (both apps): one cached, connected `MongoClient` per process,
reused for all requests, reset only after a failed initial connect, never
closed per request — preventing application-caused `MongoTopologyClosedError`.

## Run locally

```bash
npm install
cp apps/web/.env.example apps/web/.env.local   # fill in real values
npm run dev        # turbo: runs apps/web (Next.js) — http://localhost:3000
```

Build/typecheck/lint: `npm run build`, `npm run typecheck`, `npm run lint`
(from repo root, via Turborepo), or inside `apps/web`.

## Environment variables (names only — never commit values)

`BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `MONGODB_URI`, `MONGODB_DATABASE`,
`NEXT_PUBLIC_SERVER_URL`, `NEXT_PUBLIC_API_BASE_URL`, `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.

Server-only secrets (`STRIPE_SECRET_KEY`, `IMGBB_API_KEY`, webhook secret)
belong **only** in the server repo's `.env`.

## Advanced search & JWT (challenge notes)

- **Search/sort/filter** are server-driven: the Browse page sends
  `search`, `category`, `location`, `sort=price-asc|price-desc|newest`,
  `page`/`limit` to `GET /api/menu-items` on Express, which queries MongoDB
  and returns paginated `approved` items only. `featured=true` puts Premium
  vendors first (aggregation `$lookup`).
- **JWT verification** happens on Express with `jose`
  (`createRemoteJWKSet` created once, `jwtVerify` with issuer/audience/
  algorithm allowlist). Tokens come from Better Auth's JWT plugin via
  `authClient.token()`; expired/invalid tokens get 401, wrong roles 403.
  See the server README for the full flow and API list.

## Deployment

1. Deploy `apps/web` (Vercel recommended). Set all env vars above with
   production URLs (`BETTER_AUTH_URL`, `NEXT_PUBLIC_SERVER_URL` pointing to
   the deployed Express server). Add the production callback
   `https://<your-domain>/api/auth/callback/google` to Google OAuth settings.
2. Deploy the Express server separately (any persistent Node host) with its
   own env (`AUTH_ISSUER` = production frontend URL, `AUTH_JWKS_URL` =
   `https://<frontend>/api/auth/jwks`, `CLIENT_URL`/`FRONTEND_URL` = frontend
   origin for CORS, Stripe keys + webhook secret, ImgBB key).
3. In Stripe, create a webhook endpoint
   `https://<server>/api/stripe/webhook` for `checkout.session.completed`,
   `checkout.session.async_payment_succeeded`, `charge.refunded`, and put its
   signing secret in the server env. Premium activates only from that webhook.
4. Create the admin by signing up normally, then in MongoDB set that user's
   `role` to `"admin"` in the `user` collection of the `PizzaHub` database.

Direct-route reloads are safe: protected pages check the Better Auth session
client-side and every API call is authorized server-side by JWT + MongoDB role.

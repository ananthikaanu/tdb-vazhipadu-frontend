# Vazhipadu Booking

A small vazhipadu (temple offering) booking app for a temple board. Devotees pick a temple, browse its offerings,
add them to a cart and place an order for a person, birth star (nakshatra) and date. Temple staff look up,
filter and cancel orders.

There is no real backend. A typed mock API in `src/api/` keeps its data in memory and behaves like a slow,
unreliable network.

## Stack and why

| Tool | Why |
| --- | --- |
| React + TypeScript (strict) + Vite | Fast dev server and build, type safety across the mock API and UI |
| Tailwind CSS v4 (`@tailwindcss/vite`) | Responsive, accessible styling without separate CSS files |
| `react-router-dom` | Pages and URL search params (orders filters and page survive a refresh) |
| `@tanstack/react-query` | Loading, error, retry and mutation state for an API that is slow and fails |
| `zustand` (with `persist`) | Small cart store that survives a page refresh |
| `react-hook-form` + `zod` + `@hookform/resolvers` | Declarative order form validation with per-field messages |
| `date-fns` | Date parsing, formatting and comparison |
| `Intl.NumberFormat('en-IN')` | Indian rupee formatting (`₹1,25,000`) |
| `@faker-js/faker` (fixed seed) | Realistic, repeatable seed orders |
| Vitest + Testing Library + jsdom | Fast tests that query the UI the way users do (labels and roles) |
| oxlint | The linter shipped with the current Vite React TypeScript template |

## Folder structure

```
src/
  api/         mock API: types.ts, data.ts (seed), index.ts (functions)
  components/  reusable UI pieces
  pages/       one file per screen (OfferingsPage, CartPage, OrdersPage)
  store/       zustand stores
  lib/         small helpers and constants (format, nakshatras)
  test/        test setup
```

Tests sit next to the file they test as `*.test.ts(x)`.

## Run

```bash
npm ci
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

Other scripts: `npm run build`, `npm run lint`, `npm run preview`.

## Test

```bash
npm test
```

Use `npm test -- --run` for a single run without watch mode.

## Mock API

`src/api/index.ts` exports `getTemples()`, `getOfferings(templeId)`, `createOrder(request)`, `getOrders(query)` and
`cancelOrder(orderId)`. Every call returns a Promise that settles after a random 200 to 1000 ms and rejects with an
`Error` at the configured failure rate. The seed has 3 temples with 9 or 10 offerings each (some inactive) and 50
orders.

### Failure rate

The default failure rate is `0.1` (10% of calls fail).

- Set it for a dev session with an environment variable, for example in `.env.local`:

  ```bash
  VITE_FAILURE_RATE=0.5
  ```

  or on the command line: `VITE_FAILURE_RATE=0 npm run dev`.
- Set it in code or tests with `setFailureRate(rate)` from `src/api/index.ts`, where `rate` is between `0` and `1`.

## Pull requests

- P1: Offerings list (link to be added)
- P2: Offering cart and order form (link to be added)
- P3: Order confirmation (link to be added)
- P4: Orders list (link to be added)
- P5: Mobile and accessibility (link to be added)

# Web Application

This document describes the frontend application located in `apps/web`.

## Tech Stack

- React 19
- Vite 7
- React Router 7
- TanStack Query (server state / caching)
- Tailwind CSS 4
- TypeScript

## Responsibilities

- Rendering UI and managing local component state
- Managing authentication state via `AuthContext` (`src/context/`)
- Calling backend API endpoints (centralized in `src/api/`)
- Handling loading and error states
- Protecting routes via the `ProtectedRoute` wrapper

## Project Structure

```
apps/web/src/
├── api/          # API client modules, all built on request() in client.ts
├── components/
│   ├── ui/       # generic building blocks (Button, Panel, Dialog, Field, …)
│   ├── layout/   # app shell, page hero, navigation, sign-in layout
│   ├── filters/  # time frame, account and category filters
│   ├── charts/   # Recharts wrappers
│   └── …         # one folder per feature (dashboard, transactions, budgets, …)
├── context/      # AuthContext
├── hooks/        # data hooks over TanStack Query, plus small UI hooks
├── lib/          # pure helpers (formatting, date ranges, budget math)
├── pages/        # route-level views, loaded on demand
├── styles/       # global styles: tokens.css and base.css
└── main.tsx
```

## Styling

- Colors, fonts and radii are defined once, in `styles/tokens.css`. Tailwind turns them into utilities (`bg-panel`, `text-muted`, `rounded-panel`). Don't hardcode hex values in components.
- `font-display` (Newsreader) is for headlines and hero figures, `font-heading` for section titles. Everything else is Sora.
- Start from `components/ui` before writing a new element. `Dialog` is open for as long as it is mounted, so render it conditionally.
- Layouts are phone first. `md` widens the panels and `lg` swaps the tab bar for the sidebar.
- The logo lives in `components/ui/Logo.tsx`, with a copy for the browser tab in `public/favicon.svg`.

## API Communication

All API calls are centralized in the `api/` layer to keep components clean, standardize error handling, and simplify refactors. Requests use `fetch` with `credentials: "include"` so the auth cookie is sent. The base URL comes from `VITE_API_URL`.

Example pattern:

```ts
export const getTransactions = (filters: TransactionFilters = {}) =>
  request<TransactionsResponse>(`/transaction?${toQuery(filters)}`);
```

`request()` throws an `ApiError` on a failed response. Show it with `getErrorMessage()` from `lib/errors.ts`.

Data hooks in `hooks/` wrap these with TanStack Query for caching, pagination (`useInfiniteTransactions`), and cache invalidation after writes.

## Key Screens

- **Dashboard** — total balance, spending and income totals, spending by main category (open one to see its subcategories), and a running total of spending against the period before (transfers and card payments excluded from totals). A trends panel names the categories furthest from the user's usual this month, whatever time frame is selected.
- **Transactions** — searchable, filterable, paginated list with a running total for the filtered set; a detail sheet for recategorizing (with the optional "apply to all from this merchant" rule), notes, and tags.
- **Budgets** — monthly budgets per main category or subcategory, with spent-vs-limit.
- **Accounts** — connected banks and the Plaid Link flow.

## Notes

- The API decides each transaction's category (`effectiveCategory`). Names and subcategories are in `lib/categories.ts`, colors in `styles/tokens.css` (see `docs/architecture.md`).
- Environment: `apps/web/.env` needs `VITE_API_URL` (defaults to `http://localhost:3001`).

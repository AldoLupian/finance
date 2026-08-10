# Finanzas

Mobile-first personal finance app for Mexico (MXN), built with Expo / React Native and
Supabase (Postgres + Auth + Storage) as the backend.

Originally implemented from a Claude Design handoff (`Finanzas.dc.html`): drawer
navigation, dashboard with horizontal category bars, transactions with search/filter/sort,
per-bank statement uploads, bank management, month-over-month history with a custom
month comparison, and settings. All financial data now lives in Supabase — nothing is
stored locally as the source of truth.

## Backend setup (do this first)

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is fine).
2. **Apply the migration.** In the Supabase Dashboard → SQL Editor, paste and run
   `supabase/migrations/20260810120000_init_schema.sql` — or, with the
   [Supabase CLI](https://supabase.com/docs/guides/cli) installed and linked to your project:
   ```bash
   supabase db push
   ```
   This creates every table, enum, trigger, index, and RLS policy, plus the
   `bank-statements` and `tax-documents` private Storage buckets and their policies.
   It's been validated end-to-end against a real Postgres (RLS isolation between two
   users, ownership-guard triggers, duplicate/idempotency constraints, tax_calculations
   versioning) — see the comment block at the top of the migration file for what's
   deliberately *not* plain per-owner CRUD (`audit_logs`, `tax_rules`) and why.
3. **Copy `.env.example` to `.env`** and fill in your project's URL and anon key
   (Dashboard → Project Settings → API). Never put the `service_role` key here or
   anywhere in this app — it bypasses Row Level Security and belongs only in a trusted
   backend (an Edge Function's own environment, for instance).
4. `npm install && npm run web` (or `ios`/`android`). Sign up for an account in-app —
   `profiles` rows are created automatically by a trigger on `auth.users`.

## Run it

```bash
npm install
npm run web    # or: npm run ios / npm run android
```

## What's real vs. stubbed

- **Real**: auth, banks, categories, statement upload to Storage, duplicate/replace
  detection (by file hash and by bank+period), CSV parsing → transactions (idempotent —
  re-processing the same statement can't create duplicate rows), dashboard/history/
  comparisons computed from live Postgres data, RLS-enforced multi-user isolation.
- **Stubbed on purpose**: PDF and Excel statements are uploaded and stored, but not
  auto-parsed — no OCR/statement-parsing service is wired up (none was available in this
  environment). They're saved with `processing_status = needs_review` instead of faking
  extracted data. The CSV parser and its call site are in
  `src/context/AppContext.tsx` (`parseCsv`, used from `pickFile`) — replace that one
  function with a call to a real parser or an Edge Function without touching anything
  downstream, since the rest of the pipeline only depends on getting back a
  `ParsedTransaction[]`.
- **Schema-only, no UI yet**: `tax_profiles`, `tax_calculations`, `tax_transaction_reviews`,
  and `tax_rules` are fully modeled, RLS'd, and indexed, but there's no tax-module screen
  in the app yet — that table design is ready for when that UI gets built.

## A note on native dependency versions

`react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets`,
`react-native-screens`, `react-native-safe-area-context`, and
`@react-native-async-storage/async-storage` are pinned to **exact** versions (no `^`)
matching what this Expo SDK's Expo Go app has natively compiled in (see
`node_modules/expo/bundledNativeModules.json`). If a normal `npm install` is allowed to
drift these to newer majors/minors — e.g. gesture-handler v3, which Expo Go doesn't have
built in yet — the app crashes at runtime on device with `undefined is not a function` in
gesture-handler's `installUIRuntimeBindings`, even though it builds and looks fine in a
web bundle. If you outgrow Expo Go and switch to a custom dev client (`expo-dev-client` /
`expo run:android`), these can be unpinned and upgraded freely.

## Structure

```
App.tsx                        entry point: fonts, auth gate, navigation, providers
supabase/migrations/            full schema: tables, enums, triggers, RLS, storage buckets
src/
  theme.ts                      colors, fonts, radii
  navigation.ts                 drawer routes
  lib/
    supabase.ts                 Supabase client (anon key only)
    database.types.ts           hand-written DB types (regenerate with supabase gen types once live)
    api.ts                      every query/mutation the app makes
    format.ts                   money/date formatting helpers
  context/
    AuthContext.tsx             Supabase Auth session
    AppContext.tsx               app state, wired to lib/api.ts (no more mock data)
  components/                    shared UI (header, drawer, bottom sheet, chips, cards)
  screens/                        Auth, Dashboard, Transactions, Statements, Banks, History, Settings
  sheets/                          Category, CategoryDetail, AddBank, Upload
```

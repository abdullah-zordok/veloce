# VÉLOCE V01

VÉLOCE | Interactive electric vehicle configurator and 3D showroom

ديمو مستقل لسيارة كهربائية تصورية. كل الأسماء والأسعار والمواصفات تجريبية. يعمل محليًا دون حساب، ويتوفر حفظ اختياري عبر واجهة الخادم.

## Quick start

Node.js 24 and npm

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the local URL printed by the development server. The production build is in `dist/`.

This portfolio demo runs in the browser. Use sample data only.

[Asset credits and licensing](ASSETS.md)

## VÉLOCE guest workspace

Use the cloud button to explicitly save the active build, garage builds with camera presets, the ordered A/B comparison and the last scenario saved in Range comparison. The local configurator and 3D renderer remain usable offline. Save the scenario locally before closing the simulator. If a referenced car has been deleted, reselect both cars and save the scenario again.

Private garage labels and imported files stay on the device. The workspace sends validated catalogue codes, numeric presets, scenario settings and slot references. Restore reuses existing local labels for matching builds and generates neutral VÉLOCE labels otherwise. It replaces the garage, comparison, scenario and active build, then reopens the garage. Reset clears those local records and the two session drafts. Independent luggage layouts stay local.

The version 1 payload supports 200 garage slots and two comparison entries. The server validates combinations and required packs against the shared catalogue. It projects vehicles, options, unique configurations, itemised costs, concept quotes in USD and trip plans with both charging estimates. A VL reference identifies a distinct build and amount, including design choices. Reordering the comparison or changing a camera preset preserves it. The save confirmation lists references for the current build, comparison and remaining unique garage builds. Prices are fictional and the references are not credentials or purchase orders.

Run `node --experimental-strip-types --test qa/domain-cloud.test.mjs` on Node 24 to check the projection without a database.

## Guest workspace API

الحفظ السحابي اختياري لكل متصفح. استخدم بيانات تجريبية فقط. الحفظ والاستعادة والحذف تتم من زر السحابة. مسح ملفات تعريف الارتباط يفقدك الوصول للنسخة المحفوظة.

The local UI works offline after loading. A manual save sends a validated snapshot to a Node Vercel Function. No sign-in is required. The server uses Zod, Drizzle and PostgreSQL. A random HttpOnly cookie identifies this browser for 30 days of inactivity. Only its scoped hash is stored in the database. Restore explicitly before editing a copy from another tab. A version conflict preserves the local changes and rejects the write.

1. Use Node 24 and run `npm ci`. In a disposable local PostgreSQL database run `db/schema.sql` once as an administrator. Set the generated application role's password separately using psql's `\password`.
2. Set `DATABASE_URL` in the server process environment with that restricted role. Use a loopback host for local tests. Never expose the URL through a Vite variable.
3. Run `npm test`, `npm run build`, `npm run test:api` and `npm run preview:api`. The standard front-end dev server alone does not serve the API. Integration tests require a disposable local database.
4. Deploy with the normal build command and a sensitive `DATABASE_URL` pointing to Supabase's transaction pooler on port 6543. Schedule `db/expire.sql` hourly as the migration owner. The build generates the server bundle outside the static site.

The endpoint at `/api/workspace` requires the header `X-Workspace: 1`. GET reads the snapshot. PUT and DELETE require same-origin JSON and a matching version. Writes replace the snapshot and its domain rows in one transaction under row-level security. Limits include 512 KiB input, 2,500 projected rows and 40 writes per IP per minute. Only use sample data.


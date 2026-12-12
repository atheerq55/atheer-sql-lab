# Atheer SQL Lab

معمل أثير التفاعلي لقواعد البيانات

التطوير والتخصيص التعليمي: أثير محمد القاسم

© 2026 Atheer Qassem — Original Contributions

الرابط الرسمي:
https://atheerq55.github.io/atheer-sql-lab/

مبني على المشروع مفتوح المصدر pg-sandbox، مع المحافظة على حقوق المطور الأصلي وترخيصه.

---

# pg-sandbox

**Live: https://aviv-rs.github.io/pg-sandbox/**

A free, open-source Postgres playground that runs **entirely in your browser**.

A spiritual successor to [pg-sql.com](https://pg-sql.com/), which stopped being maintained and
now fails on CORS. This version has no backend to break: there is no API, no database server,
and no account. Real Postgres, compiled to WebAssembly ([PGlite](https://pglite.dev/)), executes
in a Web Worker inside your tab.

## Why this design

| Concern | How it's handled |
| --- | --- |
| Hosting cost | Static files on GitHub Pages. $0. |
| Maintenance | No server, no API keys, no database to babysit. |
| Per-user isolation | Each browser gets its own Postgres in OPFS. Nobody shares state, so nothing needs auth. |
| CORS | Impossible — there are no cross-origin requests. |
| Offline | Works after first load. |
| Arbitrary SQL safety | Your SQL only ever touches your own sandbox. `DROP DATABASE` is your problem, not ours. |

## Features

- Full Postgres 17 syntax — CTEs, window functions, `jsonb`, triggers, `PL/pgSQL`, extensions.
- Multi-statement scripts; one result tab per statement.
- Schema browser with types, primary keys and foreign keys, plus filter and click-to-insert.
- Schema-aware autocomplete in the editor.
- Query history, persisted locally, with rerun and load-into-editor.
- `Format` (sql-formatter), CSV export, shareable links (query encoded in the URL hash).
- `Reset Db` — drops every user schema and restores the starter dataset.
- Dark and light themes; drafts survive a refresh.

### Keyboard

| Shortcut | Action |
| --- | --- |
| `Cmd/Ctrl + Enter` | Run |
| `Cmd/Ctrl + Shift + F` | Format |

## Where your data lives

Nothing leaves your machine.

- **Database** — OPFS (`opfs-ahp://pg-sandbox`), per browser profile and origin.
- **Query history / draft / theme** — `localStorage`.

Clearing site data for the origin wipes all of it. There is no sync between devices by design.

## Run locally

```bash
npm install
npm run dev
```

## Deploy your own

1. Push to GitHub.
2. **Settings → Pages → Source: GitHub Actions**.
3. Push to `main`. `.github/workflows/deploy.yml` builds and publishes.

`vite.config.ts` uses `base: './'`, so it works both at `user.github.io/repo/` and on a custom
domain with no config change.

## Tests

An end-to-end smoke test drives a real Chrome and checks boot, DDL, multi-statement execution,
error reporting, OPFS persistence across reload, and `Reset Db`:

```bash
npm run build
npm run preview &          # serves on :4173
npm i -D playwright-core
node scripts/smoke.mjs   # boot, DDL, persistence, reset
node scripts/verify.mjs  # layout, Clear Db, empty-db persistence
```

## Starter dataset

`users`, `cities`, `photos`, `comments`, `likes` — the shape used by most intro-Postgres
courses, so existing exercises still work. It lives in `src/db/seed.sql`; edit it and
`Reset Db` picks up the change.

## Browser support

Needs OPFS with sync access handles in workers: Chrome/Edge 108+, Firefox 111+, Safari 17+.
First load pulls ~16 MB of WASM and data (~3.6 MB gzipped), then it is cached.

## License

MIT. Not affiliated with pg-sql.com or its author.

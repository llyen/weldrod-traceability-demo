# AGENTS.md

This project ships Rayfin agent context.
Load `.agents/skills/rayfin/SKILL.md` and the `rayfin` MCP server in `.mcp.json` before writing Rayfin code.

## Domain

WeldRod — traceability spawalniczych prętów/elektrod (welding rod / consumable traceability). Cel: zgodność z EN ISO 3834 / EN 10204 (atest 3.1), ewidencja partii (heat numbers), kontrola jakości, raportowanie wad.

## ⚠️ Experimental features

This template uses two **experimental** Rayfin features that may change or break:

1. **Username/password authentication** — `client.auth.signIn/signUp({ email, password })` for local dev only.
2. **Docker local hosting (`rayfin dev`)** — needs `RAYFIN_FEATURE_FLAGS=docker-local-dev` (set automatically by npm scripts).

Refer to `RayfinAuthService` for the auth implementation rather than MCP docs.

## Development workflows

- **`npm run dev:local`** — Docker backend + Vite (full local).
- **`npm run dev:local:stop|down|purge`** — manage local containers.
- **`npm run dev`** — Cloud backend (Fabric) + Vite.
- **`npm run up`** — Deploy to Fabric only (no dev server).
- **`npm run rayfin:db`** — apply local DB migrations.

## Rayfin docs

Use MCP tools `search_docs`, `get_doc`, `discover_packages`. Fallback: `npx -y @microsoft/rayfin-cli docs ...`.

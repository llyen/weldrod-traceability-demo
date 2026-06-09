# Rayfin

## Rayfin Docs

Rayfin's documentation is available via MCP tools and the `rayfin docs` CLI.
Use these for code examples, API details, and troubleshooting — not this skill.
Docs are version-locked to the Rayfin packages installed in the user's project.
Run MCP and CLI lookups from the project root so local `node_modules` wins whether the CLI/MCP package is installed locally, globally, or through `npx`.

**MCP tools** (if the `rayfin` MCP server is connected):

- `search_docs(query: '<topic>', module: 'guide')` — builder guides and tutorials
- `search_docs(query: '<topic>', module: 'ts-sdk')` — TypeScript SDK API reference
- `get_doc(symbol: '<decorator or class>')` — resolve a symbol to its docs
- `discover_packages(query: '<topic>')` — find missing or too-old Rayfin packages when installed docs do not cover the task

**CLI fallback** (when MCP is unavailable):

- `rayfin docs search '<topic>' --module guide`
- `rayfin docs search '<topic>' --module ts-sdk`
- `rayfin docs get --symbol '<decorator or class>'`
- `rayfin docs discover '<topic>'`

If `rayfin` is not on `PATH`, use `npx -y @microsoft/rayfin-cli docs ...` from the project root.

## Rules

### Platform

- Rayfin uses TC39 Stage 3 decorators — never enable `experimentalDecorators` or `emitDecoratorMetadata`.
- Include `ESNext.Decorators` in the tsconfig `lib` array.
- Two deployment targets: Rayfin Local (Docker, MSSQL or PostgreSQL) and Fabric Apps (managed, MSSQL only).

### Security

- Every entity must have an explicit permission decorator (`@role`, `@anonymous`, `@authenticated`).
- Add `policy: (claims, item) => claims.sub.eq(item.user_id)` for row-level filtering on user-scoped data.
- Publishable keys (`pk-*`) are safe for client-side code — never expose service secrets.

### Data Modeling

- Define entities with `@entity()` in `rayfin/data/` and register them in `rayfin/data/schema.ts`.
- Every field needs exactly one decorator.
- Fields are required by default — use `{ optional: true }` and `?` for nullable.
- `@text({ max: N })` — required on MSSQL, max 4000 (larger → leave off and you'll get NVARCHAR(MAX) which breaks the GraphQL schema; keep ≤ 4000).
- Use `import` (not `import type`) for entity classes referenced in `@one()`/`@many()`.
- FK columns referencing another entity (`{property}_id`) must use `@uuid()`.

### Querying

- Chain: `.select()` → `.where()` → `.orderBy()` → `.execute()`.
- Single record: `client.data.Entity.findById('uuid')`.
- Filter by FK columns using `{property}_id`.
- Sort directions lowercase: `'asc'` / `'desc'`.

### Deployment

- `rayfin up` — canonical command for deploy + schema apply.
- `rayfin up status` — verify endpoint health.

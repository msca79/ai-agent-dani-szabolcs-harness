# Customer Distance Service — Design

Date: 2026-07-19
Source requirements: `docs/project.md`, `docs/seed-customers.json`

## Summary

A small, self-contained REST service over Postgres that loads a seed list of
15 customers, geocodes their city to lat/lon using a local, bundled
reference (no external API calls, no LLM calls at runtime), and exposes two
read endpoints: a customer count and a customer list sorted by distance to
Budapest.

## Tech stack

- **Runtime**: Node.js + TypeScript
- **HTTP framework**: Fastify
- **Database**: Postgres 16, run locally via Docker Compose
- **ORM / migrations**: Prisma
- **Tests**: Jest
- **Postgres MCP**: `@modelcontextprotocol/server-postgres`, registered in
  `.mcp.json`, pointed at the local Docker Compose database, so the schema
  and data are inspectable during development.

## Project layout

```
prisma/schema.prisma       # Customer model + migration
prisma/seed.ts             # idempotent seed + geocoding
seed-data/seed-customers.json  # copy of docs/seed-customers.json used by the seed script
src/server.ts               # Fastify app bootstrap
src/routes/customers.ts     # GET /customers/count, GET /customers/by-distance
src/lib/geo-reference.ts    # static city -> lat/lon lookup + name normalization
src/lib/haversine.ts        # haversine distance function (unit tested)
docker-compose.yml          # local Postgres 16 container
.mcp.json                   # Postgres MCP server registration
README.md
```

## Data model (Prisma)

```prisma
model Customer {
  id        Int      @id @default(autoincrement())
  name      String   @unique
  telepules String
  lat       Float?
  lon       Float?
  budget    Int?
  note      String?
}
```

`id`, `name`, `telepules`, `lat`, `lon` are the required minimum fields per
the spec. `budget` and `note` are stored but optional. `name` is unique and
is the idempotency key for seeding: the seed script upserts by `name`, so
running it twice does not duplicate rows.

## Geocoding reference (`src/lib/geo-reference.ts`)

A static `Record<string, { lat: number; lon: number }>` covering the 15
cities present in `seed-customers.json`, with real-world city-center
coordinates:

| City | Country | lat | lon |
|---|---|---|---|
| Budapest | HU | 47.4979 | 19.0402 |
| Vienna | AT | 48.2082 | 16.3738 |
| Munich | DE | 48.1351 | 11.5820 |
| Milan | IT | 45.4642 | 9.1900 |
| Barcelona | ES | 41.3851 | 2.1734 |
| Lyon | FR | 45.7640 | 4.8357 |
| Kraków | PL | 50.0647 | 19.9450 |
| Prague | CZ | 50.0755 | 14.4378 |
| Lisbon | PT | 38.7223 | -9.1393 |
| Amsterdam | NL | 52.3676 | 4.9041 |
| Stockholm | SE | 59.3293 | 18.0686 |
| Ljubljana | SI | 46.0569 | 14.5058 |
| Bucharest | RO | 44.4268 | 26.1025 |
| Dublin | IE | 53.3498 | -6.2603 |
| Copenhagen | DK | 55.6761 | 12.5683 |

**Normalization** (`normalize(city: string): string`): trim whitespace,
lowercase, strip diacritics (Unicode NFD decomposition + remove combining
marks), collapse repeated internal whitespace to a single space.

**Lookup** (`lookup(city: string): { lat: number; lon: number } | null`):
normalizes the input and looks it up in the reference map (whose keys are
themselves pre-normalized). If the normalized string starts with
`"budapest"` (covers district notations like "Budapest XI. kerület"), it
resolves to the Budapest entry regardless of an exact map hit. If nothing
matches, returns `null` — this is not an error; the caller logs a warning
and continues with `lat = lon = null` for that customer.

## Seed / load (`prisma/seed.ts`)

- Reads `seed-data/seed-customers.json`.
- For each entry: looks up lat/lon via `geo-reference.lookup(city)`.
- Upserts a `Customer` row keyed on `name` (create if missing, update
  fields otherwise) — running the seed script twice does not create
  duplicate rows.
- Unknown cities are logged (`console.warn`) with the customer name and
  city, and processing continues — no crash.
- Run via `npm run seed` (invokes `prisma db seed`, configured via
  `package.json#prisma.seed`).

## Endpoints

### `GET /customers/count`

Returns `{ "count": <integer> }`, backed by `prisma.customer.count()`. The
count always matches the actual row count.

### `GET /customers/by-distance`

Returns the full customer list, each item augmented with a `distanceKm`
field:

- Fetches all customers.
- For each customer with non-null `lat`/`lon`, computes the haversine
  distance in km from the Budapest reference coordinate (47.4979,
  19.0402), rounded to 1 decimal place.
- Budapest customers land at `0.0` km (identical coordinates).
- Customers with null `lat`/`lon` get `distanceKm: null`.
- Sort order: ascending `distanceKm`, with `null`-distance customers
  placed at the end; ties broken by `name` using locale-aware comparison
  (`localeCompare('hu')`) so accented Hungarian names sort correctly.

## Testing (Jest)

`src/lib/haversine.test.ts` covers exactly what the spec requires:

1. A known distance: Budapest → Vienna ≈ 214 km (asserted within a small
   tolerance, e.g. ±2 km).
2. The 0 km case: identical coordinates (Budapest → Budapest).
3. Null-coordinate handling: the wrapper that derives `distanceKm` for a
   customer returns `null` when either coordinate is missing, without
   calling the haversine formula on invalid input.

No additional integration tests are added — the spec asks specifically for
haversine unit tests, and the two endpoints are thin enough (a Prisma query
plus the tested pure function) that extra test scaffolding would be
scope creep for this exercise.

## Local Postgres & MCP

- `docker-compose.yml` defines a single `postgres:16` service, database
  `customers`, user/password `postgres`/`postgres`, port `5432` mapped to
  host, with a named volume for persistence across restarts.
- `.mcp.json` registers a `postgres` MCP server:
  ```json
  {
    "mcpServers": {
      "postgres": {
        "command": "npx",
        "args": ["-y", "@modelcontextprotocol/server-postgres",
                 "postgres://postgres:postgres@localhost:5432/customers"]
      }
    }
  }
  ```
  This is a local-only development credential (default Docker Compose
  Postgres password), not a secret worth externalizing for this exercise.

## README

Documents, in order: prerequisites (Docker, Node.js), starting Postgres
(`docker compose up -d`), running the Prisma migration
(`npx prisma migrate dev`), seeding (`npm run seed`), starting the server
(`npm run dev`), and running tests (`npm test`).

## Commits

Work proceeds in small, focused commits reflecting the build order: Prisma
schema + migration, geo-reference + normalization, seed script, count
endpoint, by-distance endpoint, haversine tests, README, Docker
Compose + MCP wiring.

## Out of scope

- Write endpoints (create/update/delete customers) — not requested.
- Authentication/authorization — not requested for this internal exercise.
- External geocoding or LLM calls at runtime — explicitly forbidden by the
  spec; all geocoding is static/local.

# Customer Distance Service

Small offline REST service over Postgres: loads 15 seed customers, geocodes
their city via a local reference table (no external API calls, no LLM calls
at runtime), and exposes distance-sorted customer data relative to Budapest.

## Prerequisites

- Node.js 20+
- Docker (with Compose)

## Setup & run

```bash
# 1. Start Postgres
docker compose up -d

# 2. Configure environment
cp .env.example .env

# 3. Install dependencies
npm install

# 4. Run the migration
npm run migrate

# 5. Seed the database (safe to re-run — idempotent)
npm run seed

# 6. Start the server
npm run dev
```

The server listens on `http://localhost:3000`.

## Tests

```bash
npm test
```

Runs the haversine unit tests (known distance, 0 km case, null-coordinate
handling).

## API

- `GET /customers/count` → `{ "count": <integer> }`
- `GET /customers/by-distance` → customers sorted by ascending distance
  (km) from Budapest, each with a `distanceKm` field (1 decimal). Budapest
  customers are `0` km. Customers whose city isn't in the local geocoding
  reference have `distanceKm: null` and are listed last. Ties are broken by
  name.

## Postgres MCP

`.mcp.json` registers a `postgres` MCP server pointed at the local Docker
Compose database, so the schema and data can be inspected directly from the
development client while Postgres is running.

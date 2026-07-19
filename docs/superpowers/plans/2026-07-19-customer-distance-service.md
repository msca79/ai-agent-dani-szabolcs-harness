# Customer Distance Service Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a small offline REST service (Node.js/TypeScript/Fastify + Prisma/Postgres) that idempotently loads 15 seed customers, geocodes their city via a local reference table, and exposes `/customers/count` and `/customers/by-distance`.

**Architecture:** Fastify HTTP layer over a Prisma-modeled Postgres `Customer` table. A pure `haversine.ts` module computes distances; a pure `geo-reference.ts` module resolves city names (accent/case/whitespace-insensitive) to static lat/lon coordinates. The seed script and the `by-distance` route both reuse these two modules. Postgres runs locally via Docker Compose; a Postgres MCP server is registered in `.mcp.json` for schema/data inspection during development.

**Tech Stack:** Node.js, TypeScript, Fastify, Prisma, Postgres 16 (Docker Compose), Jest (ts-jest).

## Global Constraints

- Fully offline: no external geocoding API calls, no LLM calls at runtime.
- `Customer` minimum fields: `id`, `name`, `telepules`, `lat` (nullable), `lon` (nullable); `budget` and `note` stored but optional.
- Seed must be idempotent: running it twice must not duplicate rows.
- City matching must be accent-insensitive, case-insensitive, and trim whitespace. `"Budapest"` (and optionally its districts) must resolve to the capital's coordinates.
- Unknown city → `lat = lon = null`; this is not an error — log it and continue, never crash.
- `GET /customers/count` → `{ "count": <integer> }`, must equal the real row count.
- `GET /customers/by-distance` → ascending `distanceKm` (1 decimal) from Budapest; Budapest customers first at `0` km; null-coordinate customers last with `distanceKm: null`; ties broken by `name`.
- Unit tests for haversine: a known distance (Budapest–Vienna ≈ 214 km), the 0 km case, and null-coordinate handling.
- Small, focused commits throughout.
- README documenting: starting Postgres, migrating, seeding, running the server, running tests.
- Postgres MCP bound so schema/data are inspectable during development.

---

### Task 1: Project scaffolding & tooling

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `jest.config.js`
- Create: `.gitignore`
- Create: `.env.example`

**Interfaces:**
- Produces: npm scripts `build`, `dev`, `start`, `seed`, `migrate`, `test`, consumed by every later task's verification steps. `.env` (local, gitignored) holding `DATABASE_URL`, consumed by Prisma CLI and by the app at runtime via `node --env-file=.env`.

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "customer-distance-service",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc",
    "dev": "node --env-file=.env -r ts-node/register src/server.ts",
    "start": "node dist/server.js",
    "seed": "node --env-file=.env -r ts-node/register prisma/seed.ts",
    "migrate": "prisma migrate dev",
    "test": "jest"
  },
  "dependencies": {
    "@prisma/client": "^6.0.0",
    "fastify": "^5.0.0"
  },
  "devDependencies": {
    "@types/jest": "^29.5.0",
    "@types/node": "^22.0.0",
    "jest": "^29.7.0",
    "prisma": "^6.0.0",
    "ts-jest": "^29.2.0",
    "ts-node": "^10.9.0",
    "typescript": "^5.6.0"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run: `npm install`
Expected: exits 0, creates `node_modules/` and `package-lock.json`.

- [ ] **Step 3: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "lib": ["ES2022"],
    "outDir": "dist",
    "rootDir": ".",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*", "prisma/**/*"]
}
```

- [ ] **Step 4: Write `jest.config.js`**

```js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/*.test.ts'],
};
```

- [ ] **Step 5: Write `.gitignore`**

```
node_modules/
dist/
.env
*.log
```

- [ ] **Step 6: Write `.env.example`**

```
DATABASE_URL="postgres://postgres:postgres@localhost:5432/customers"
```

- [ ] **Step 7: Create local `.env`**

Run: `cp .env.example .env`
Expected: `.env` now exists locally (it is gitignored, so it will not be committed).

- [ ] **Step 8: Verify tooling**

Run: `npm run`
Expected: output lists `build`, `dev`, `start`, `seed`, `migrate`, `test` under "available via `npm run-script`".

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json tsconfig.json jest.config.js .gitignore .env.example
git commit -m "chore: scaffold Node/TypeScript project"
```

---

### Task 2: Haversine distance module (TDD)

**Files:**
- Create: `src/lib/haversine.ts`
- Test: `src/lib/haversine.test.ts`

**Interfaces:**
- Consumes: nothing (pure module, no dependencies on other tasks).
- Produces: `export interface Coordinates { lat: number; lon: number }`, `export function haversineKm(a: Coordinates, b: Coordinates): number`, `export function distanceKmFrom(reference: Coordinates, point: { lat: number | null; lon: number | null }): number | null`. Task 4 imports `Coordinates` from this file; Task 6/7 import `distanceKmFrom`.

- [ ] **Step 1: Write the failing test**

Create `src/lib/haversine.test.ts`:

```ts
import { haversineKm, distanceKmFrom, Coordinates } from './haversine';

const BUDAPEST: Coordinates = { lat: 47.4979, lon: 19.0402 };
const VIENNA: Coordinates = { lat: 48.2082, lon: 16.3738 };

describe('haversineKm', () => {
  it('computes a known distance (Budapest-Vienna ~214km)', () => {
    const km = haversineKm(BUDAPEST, VIENNA);
    expect(km).toBeGreaterThan(210);
    expect(km).toBeLessThan(218);
  });

  it('returns 0 for identical coordinates', () => {
    expect(haversineKm(BUDAPEST, BUDAPEST)).toBe(0);
  });
});

describe('distanceKmFrom', () => {
  it('rounds distance to 1 decimal place', () => {
    const result = distanceKmFrom(BUDAPEST, VIENNA);
    expect(result).not.toBeNull();
    expect(Number.isInteger((result as number) * 10)).toBe(true);
  });

  it('returns null when lat is null', () => {
    expect(distanceKmFrom(BUDAPEST, { lat: null, lon: 19.04 })).toBeNull();
  });

  it('returns null when lon is null', () => {
    expect(distanceKmFrom(BUDAPEST, { lat: 47.5, lon: null })).toBeNull();
  });

  it('returns 0 for Budapest itself', () => {
    expect(distanceKmFrom(BUDAPEST, BUDAPEST)).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest src/lib/haversine.test.ts`
Expected: FAIL — `Cannot find module './haversine'`.

- [ ] **Step 3: Write the implementation**

Create `src/lib/haversine.ts`:

```ts
export interface Coordinates {
  lat: number;
  lon: number;
}

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function haversineKm(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function distanceKmFrom(
  reference: Coordinates,
  point: { lat: number | null; lon: number | null }
): number | null {
  if (point.lat === null || point.lon === null) {
    return null;
  }
  const km = haversineKm(reference, { lat: point.lat, lon: point.lon });
  return Math.round(km * 10) / 10;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest src/lib/haversine.test.ts`
Expected: PASS — 5 tests passed.

- [ ] **Step 5: Commit**

```bash
git add src/lib/haversine.ts src/lib/haversine.test.ts
git commit -m "feat: add haversine distance calculation with tests"
```

---

### Task 3: Docker Compose Postgres + Prisma schema/migration + Prisma client

**Files:**
- Create: `docker-compose.yml`
- Create: `prisma/schema.prisma`
- Create: `src/lib/prisma.ts`

**Interfaces:**
- Consumes: `.env` `DATABASE_URL` from Task 1.
- Produces: a running local Postgres on `localhost:5432`, DB `customers`; Prisma `Customer` model with fields `id, name, telepules, lat, lon, budget, note`; `export const prisma: PrismaClient` from `src/lib/prisma.ts`, consumed by Task 5 (seed) and Task 6/7 (routes).

- [ ] **Step 1: Write `docker-compose.yml`**

```yaml
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: customers
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

- [ ] **Step 2: Start Postgres**

Run: `docker compose up -d`
Expected: container starts; `docker compose ps` shows the `postgres` service as `running`/`healthy`.

- [ ] **Step 3: Write `prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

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

- [ ] **Step 4: Run the migration**

Run: `npx prisma migrate dev --name init`
Expected: creates `prisma/migrations/<timestamp>_init/migration.sql`, applies it, ends with "Your database is now in sync with your schema." and generates the Prisma Client.

- [ ] **Step 5: Write `src/lib/prisma.ts`**

```ts
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();
```

- [ ] **Step 6: Verify the connection**

Run:
```bash
node --env-file=.env -r ts-node/register -e "(async () => { const { prisma } = require('./src/lib/prisma'); console.log(await prisma.customer.count()); await prisma.\$disconnect(); })()"
```
Expected: prints `0` (table exists and is empty).

- [ ] **Step 7: Commit**

```bash
git add docker-compose.yml prisma/schema.prisma prisma/migrations src/lib/prisma.ts
git commit -m "feat: add Postgres Docker Compose, Prisma schema and client"
```

---

### Task 4: Geo-reference module (city → lat/lon lookup)

**Files:**
- Create: `src/lib/geo-reference.ts`

**Interfaces:**
- Consumes: `Coordinates` type from `src/lib/haversine.ts` (Task 2).
- Produces: `export function normalize(city: string): string`, `export function lookup(city: string): Coordinates | null`, `export const BUDAPEST_COORDINATES: Coordinates`. Task 5 (seed) and Task 7 (by-distance route) consume `lookup` and `BUDAPEST_COORDINATES`.

- [ ] **Step 1: Write `src/lib/geo-reference.ts`**

```ts
import type { Coordinates } from './haversine';

const CITY_COORDINATES: Record<string, Coordinates> = {
  budapest: { lat: 47.4979, lon: 19.0402 },
  vienna: { lat: 48.2082, lon: 16.3738 },
  munich: { lat: 48.1351, lon: 11.582 },
  milan: { lat: 45.4642, lon: 9.19 },
  barcelona: { lat: 41.3851, lon: 2.1734 },
  lyon: { lat: 45.764, lon: 4.8357 },
  krakow: { lat: 50.0647, lon: 19.945 },
  prague: { lat: 50.0755, lon: 14.4378 },
  lisbon: { lat: 38.7223, lon: -9.1393 },
  amsterdam: { lat: 52.3676, lon: 4.9041 },
  stockholm: { lat: 59.3293, lon: 18.0686 },
  ljubljana: { lat: 46.0569, lon: 14.5058 },
  bucharest: { lat: 44.4268, lon: 26.1025 },
  dublin: { lat: 53.3498, lon: -6.2603 },
  copenhagen: { lat: 55.6761, lon: 12.5683 },
};

export function normalize(city: string): string {
  return city
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export function lookup(city: string): Coordinates | null {
  const key = normalize(city);
  if (key.startsWith('budapest')) {
    return CITY_COORDINATES.budapest;
  }
  return CITY_COORDINATES[key] ?? null;
}

export const BUDAPEST_COORDINATES: Coordinates = CITY_COORDINATES.budapest;
```

- [ ] **Step 2: Verify lookups manually**

Run:
```bash
node -r ts-node/register -e "const { lookup } = require('./src/lib/geo-reference'); console.log(lookup('Budapest')); console.log(lookup('  BUDAPEST  ')); console.log(lookup('Kraków')); console.log(lookup('Nonexistent City'));"
```
Expected:
```
{ lat: 47.4979, lon: 19.0402 }
{ lat: 47.4979, lon: 19.0402 }
{ lat: 50.0647, lon: 19.945 }
null
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/geo-reference.ts
git commit -m "feat: add local city geocoding reference"
```

---

### Task 5: Seed data + idempotent seed script

**Files:**
- Create: `seed-data/seed-customers.json`
- Create: `prisma/seed.ts`

**Interfaces:**
- Consumes: `prisma` from `src/lib/prisma.ts` (Task 3), `lookup` from `src/lib/geo-reference.ts` (Task 4).
- Produces: 15 rows in the `Customer` table after running `npm run seed`; running it again leaves the row count unchanged.

- [ ] **Step 1: Copy the seed data into the project**

Run:
```bash
mkdir -p seed-data
cp docs/seed-customers.json seed-data/seed-customers.json
```
Expected: `seed-data/seed-customers.json` exists with the 15 customer records.

- [ ] **Step 2: Write `prisma/seed.ts`**

```ts
import { prisma } from '../src/lib/prisma';
import { lookup } from '../src/lib/geo-reference';
import seedCustomers from '../seed-data/seed-customers.json';

interface SeedCustomer {
  name: string;
  budget: number;
  location: { city: string; countryCode: string };
  note: string;
}

async function main() {
  const customers = seedCustomers as SeedCustomer[];

  for (const customer of customers) {
    const coordinates = lookup(customer.location.city);
    if (!coordinates) {
      console.warn(
        `No geocoding reference for "${customer.location.city}" (customer: ${customer.name}); storing null lat/lon.`
      );
    }

    await prisma.customer.upsert({
      where: { name: customer.name },
      create: {
        name: customer.name,
        telepules: customer.location.city,
        lat: coordinates?.lat ?? null,
        lon: coordinates?.lon ?? null,
        budget: customer.budget,
        note: customer.note,
      },
      update: {
        telepules: customer.location.city,
        lat: coordinates?.lat ?? null,
        lon: coordinates?.lon ?? null,
        budget: customer.budget,
        note: customer.note,
      },
    });
  }

  console.log(`Seeded ${customers.length} customers.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

- [ ] **Step 3: Run the seed script**

Run: `npm run seed`
Expected: prints `Seeded 15 customers.` and no warnings (all 15 seed cities are in the reference table).

- [ ] **Step 4: Verify the row count**

Run:
```bash
node --env-file=.env -r ts-node/register -e "(async () => { const { prisma } = require('./src/lib/prisma'); console.log(await prisma.customer.count()); await prisma.\$disconnect(); })()"
```
Expected: prints `15`.

- [ ] **Step 5: Re-run the seed script to verify idempotency**

Run: `npm run seed` (again)
Expected: prints `Seeded 15 customers.` again, exits 0, no errors.

- [ ] **Step 6: Verify the row count is still 15**

Run the same command as Step 4.
Expected: prints `15` (not `30`).

- [ ] **Step 7: Commit**

```bash
git add seed-data/seed-customers.json prisma/seed.ts
git commit -m "feat: add idempotent customer seed script"
```

---

### Task 6: Fastify server + GET /customers/count

**Files:**
- Create: `src/routes/customers.ts`
- Create: `src/server.ts`

**Interfaces:**
- Consumes: `prisma` from `src/lib/prisma.ts` (Task 3).
- Produces: `export async function customerRoutes(app: FastifyInstance)` registering `GET /customers/count`; `export function buildServer(): FastifyInstance` from `src/server.ts`, extended by Task 7.

- [ ] **Step 1: Write `src/routes/customers.ts`**

```ts
import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';

export async function customerRoutes(app: FastifyInstance) {
  app.get('/customers/count', async () => {
    const count = await prisma.customer.count();
    return { count };
  });
}
```

- [ ] **Step 2: Write `src/server.ts`**

```ts
import Fastify from 'fastify';
import { customerRoutes } from './routes/customers';

export function buildServer() {
  const app = Fastify({ logger: true });
  app.register(customerRoutes);
  return app;
}

if (require.main === module) {
  const app = buildServer();
  const port = Number(process.env.PORT ?? 3000);
  app.listen({ port, host: '0.0.0.0' }).catch((error) => {
    app.log.error(error);
    process.exit(1);
  });
}
```

- [ ] **Step 3: Start the server and verify the endpoint**

Run (in background): `npm run dev`
Wait for the log line showing the server is listening on port 3000, then run:
```bash
curl -s http://localhost:3000/customers/count
```
Expected: `{"count":15}`

Stop the server afterwards (e.g. `kill` the background process).

- [ ] **Step 4: Commit**

```bash
git add src/routes/customers.ts src/server.ts
git commit -m "feat: add Fastify server with GET /customers/count"
```

---

### Task 7: GET /customers/by-distance

**Files:**
- Modify: `src/routes/customers.ts`

**Interfaces:**
- Consumes: `distanceKmFrom` from `src/lib/haversine.ts` (Task 2), `BUDAPEST_COORDINATES` from `src/lib/geo-reference.ts` (Task 4).
- Produces: `GET /customers/by-distance` route registered alongside `/customers/count`.

- [ ] **Step 1: Modify `src/routes/customers.ts`**

Replace the full file content with:

```ts
import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { distanceKmFrom } from '../lib/haversine';
import { BUDAPEST_COORDINATES } from '../lib/geo-reference';

export async function customerRoutes(app: FastifyInstance) {
  app.get('/customers/count', async () => {
    const count = await prisma.customer.count();
    return { count };
  });

  app.get('/customers/by-distance', async () => {
    const customers = await prisma.customer.findMany();

    const withDistance = customers.map((customer) => ({
      ...customer,
      distanceKm: distanceKmFrom(BUDAPEST_COORDINATES, {
        lat: customer.lat,
        lon: customer.lon,
      }),
    }));

    withDistance.sort((a, b) => {
      if (a.distanceKm === null && b.distanceKm === null) {
        return a.name.localeCompare(b.name, 'hu');
      }
      if (a.distanceKm === null) return 1;
      if (b.distanceKm === null) return -1;
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return a.name.localeCompare(b.name, 'hu');
    });

    return withDistance;
  });
}
```

- [ ] **Step 2: Start the server and verify the endpoint**

Run (in background): `npm run dev`
Wait for the listening log line, then run:
```bash
curl -s http://localhost:3000/customers/by-distance | head -c 400
```
Expected: a JSON array of 15 customers; the first entry is `"name":"Anna Kovács"` (Budapest) with `"distanceKm":0`; `distanceKm` values are non-decreasing across the array; no `null` distances appear (all 15 seed cities resolve via the reference table).

Stop the server afterwards.

- [ ] **Step 3: Commit**

```bash
git add src/routes/customers.ts
git commit -m "feat: add GET /customers/by-distance sorted endpoint"
```

---

### Task 8: Postgres MCP wiring

**Files:**
- Create: `.mcp.json`

**Interfaces:**
- Consumes: the local Postgres connection details from Task 3 (`docker-compose.yml`).
- Produces: a `postgres` MCP server definition available to the development client.

- [ ] **Step 1: Write `.mcp.json`**

```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-postgres",
        "postgres://postgres:postgres@localhost:5432/customers"
      ]
    }
  }
}
```

- [ ] **Step 2: Verify the MCP server is reachable**

Reconnect/reload MCP servers in the development client (e.g. restart the Claude Code session, or use its MCP reload command) with Postgres running (`docker compose up -d`).
Expected: a `postgres` MCP server/tool set becomes available, and listing its resources shows the `Customer` table.

- [ ] **Step 3: Commit**

```bash
git add .mcp.json
git commit -m "chore: wire up Postgres MCP server"
```

---

### Task 9: README

**Files:**
- Create: `README.md`

**Interfaces:**
- Consumes: all scripts and commands defined in Tasks 1–8.
- Produces: a README that lets a new developer run the whole system from scratch.

- [ ] **Step 1: Write `README.md`**

```markdown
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
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README with setup and run instructions"
```

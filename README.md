# Customer Distance REST API

Kicsi, önálló REST szolgáltatás Postgres fölött: betölti a `docs/seed-customers.json` ügyfeleit, lokális (offline) geokódolási referenciával lat/lon-t rendel hozzájuk, és két lekérdező végpontot szolgál ki. Nincs külső geokódoló API-hívás, nincs futásidejű LLM-hívás.

Részletek: [PRD](_bmad-output/planning-artifacts/prds/prd-ai-agent-harness-2026-07-19/prd.md) · [Architektúra gerinc](_bmad-output/planning-artifacts/architecture/architecture-ai-agent-harness-2026-07-19/ARCHITECTURE-SPINE.md)

## Stack

Node.js 24, TypeScript 6, Fastify 5, Prisma 6.19 + PostgreSQL 18 (docker-compose), vitest.

## Futtatás

### 1. Előfeltételek

- Node.js 24.x
- Docker + Docker Compose

### 2. Függőségek telepítése

```bash
npm install
```

### 3. Helyi Postgres indítása

```bash
docker compose up -d
```

Az 5432-es port helyett **5434**-en fut (elkerülve az esetleges helyi port-ütközést más futó Postgres konténerekkel). A kapcsolati adatokat a `.env` tartalmazza (`.env.example` alapján). A konténer healthcheck-kel indul; a `docker compose ps` `(healthy)` állapota jelzi, hogy készen áll a migrációra (első indításkor, image-letöltéssel, ez pár másodpercig tarthat).

### 4. Migráció

```bash
npx prisma migrate dev
```

Létrehozza a `customers` táblát.

### 5. Seed (idempotens)

```bash
npm run seed
```

Betölti a `docs/seed-customers.json` 15 ügyfelét, a `location.city`-hez a lokális geokódolási referenciából (`src/lib/geocoding-reference.ts`) rendel lat/lon-t. Bátran futtatható többször is: `name` alapján upsertel, nem duplikál. Ismeretlen település esetén `lat`/`lon: null` marad, és egy `[seed] no geocoding match for city: ...` figyelmeztetés íródik a konzolra — nem áll le hibával.

### 6. Szerver indítása

```bash
npm run dev
```

Alapértelmezetten a `3000`-es porton fut (`PORT` env-vel módosítható).

```bash
curl localhost:3000/customers/count
curl localhost:3000/customers/by-distance
```

### 7. Tesztek

```bash
npm test
```

Unit tesztek a `src/lib/`-ben: haversine-távolság (Budapest–Bécs ~214 km, 0 km-es eset, null-koordináta kezelés), település-normalizálás, geokódolási referencia lookup.

## Végpontok

- `GET /customers/count` → `{ "count": <egész szám> }`
- `GET /customers/by-distance` → ügyfelek listája Budapesthez képest növekvő távolság szerint (`distanceKm`, 1 tizedesre kerekítve; budapesti ügyfelek elöl 0 km-rel; ismeretlen koordinátájúak a lista végén, `distanceKm: null`; holtverseny esetén `name` szerint).

## Postgres MCP

A `.mcp.json` a `postgres` MCP szervert konfigurálja (`@henkey/postgres-mcp-server`, read-only módban indul alapból) a helyi docker-compose-os adatbázisra, hogy fejlesztés közben séma és adat közvetlenül lekérdezhető legyen. Az engedélyezést a `.claude/settings.local.json` `enabledMcpjsonServers` mezője adja meg; az MCP kapcsolat az editor/CLI újraindítása után aktiválódik.

A `.mcp.json`-ban szereplő adatbázis-jelszó triviális, csak helyi fejlesztésre szánt érték (nem éles titok) — a `docker-compose.yml`-ben definiált konténeren kívül máshol nem érvényes.

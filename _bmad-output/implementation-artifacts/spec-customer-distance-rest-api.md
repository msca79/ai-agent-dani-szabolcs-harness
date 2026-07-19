---
title: 'Customer Distance REST API'
type: 'feature'
created: '2026-07-19'
status: 'done'
review_loop_iteration: 1
baseline_commit: '812e2655776689f2a892b5b5a2f015d7a3332690'
context:
  - '{project-root}/_bmad-output/planning-artifacts/prds/prd-ai-agent-harness-2026-07-19/prd.md'
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-ai-agent-harness-2026-07-19/ARCHITECTURE-SPINE.md'
  - '{project-root}/docs/project.md'
  - '{project-root}/docs/seed-customers.json'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Nincs még kód a repóban: egy kicsi, offline REST szolgáltatás kell Postgres fölött, ami betölti a 15 ügyfeles seedet lokális geokódolással, és két lekérdező végpontot szolgál ki (darabszám, Budapesthez viszonyított távolság szerint rendezve).

**Approach:** Scaffold TS/Node projekt az ARCHITECTURE-SPINE.md szerint (Fastify 5 + Prisma 6.19.2 + Postgres 18 docker-compose-ban), réteges felépítés (routes → services → lib/data), idempotens seed script, vitest unit tesztek a haversine-ra, README a futtatáshoz.

## Boundaries & Constraints

**Always:** Kövesd az ARCHITECTURE-SPINE.md AD-1–AD-9-et szó szerint (stack verziók, réteg-határok, DTO-alak, sort/tiebreak szemantika, full-sync upsert, oszloptípusok, log-formátum). Kövesd a PRD FR-1–FR-5 "Következmények" pontjait tesztelhető elfogadási kritériumként. Kis, fókuszált commitok logikai egységenként (séma+migráció / geokódolás+normalizálás / haversine+teszt / seed / végpontok / README).

**Ask First:** Ha bármelyik AD-vel ütköző, architektúra-szintű döntés merülne fel implementáció közben (pl. a rögzített stack verziók valamelyike nem telepíthető), állj meg és kérdezz, mielőtt eltérnél a spine-tól.

**Never:** Külső geokódoló API-hívás. Futásidejű LLM-hívás. Írási (POST/PUT/DELETE) végpont. Auth. Pagination a `/customers/by-distance`-en.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Count után seed | Seed lefutott 1x | `GET /customers/count` → `{ count: 15 }` | N/A |
| Idempotens seed | Seed script 2x lefuttatva ugyanazzal a fájllal | 15 sor marad (nem 30) | N/A |
| Seed-fájl módosítva | `budget`/`note`/`telepules` változott egy sornál, seed újrafuttatva (AD-5) | A sor frissül a DB-ben (full-sync upsert) | N/A |
| Ismert település | pl. "Budapest" | `lat`/`lon` a referenciából, `distanceKm: 0` (raw), first a listában | N/A |
| Ismeretlen település | Nincs a geokódolási referenciában | `lat`/`lon: null`, `distanceKm: null`, lista végén, `name` szerint rendezve a null-csoporton belül (AD-4) | `console.warn("[seed] no geocoding match for city: <telepules>")` (AD-6), nem crashel |
| Ékezet/case eltérés | "szekesfehervar" vs "Székesfehérvár" | Ugyanarra a referencia-bejegyzésre illeszkedik (FR-2) | N/A |
| Holtverseny | Két ügyfél raw távolsága pontosan egyezik | `name` szerint ábécésorrendben (AD-4, nyers érték alapján, nem kerekített) | N/A |
| by-distance válasz alak | — | Minden elem: `{ id, name, telepules, lat, lon, distanceKm }` — `budget`/`note` nincs benne (AD-9) | N/A |
| Haversine unit teszt | Budapest–Bécs koordináták | ~214 km | N/A |
| Haversine unit teszt | Budapest–Budapest | 0 km | N/A |
| Haversine unit teszt | null koordináta bemenet | `null` visszatérés, nem dob kivételt | N/A |

</frozen-after-approval>

## Code Map

- `prisma/schema.prisma` -- Customer modell (AD-3 oszloptípusok), migráció forrása
- `docker-compose.yml` -- helyi Postgres 18 (AD-8)
- `src/lib/haversine.ts` -- tiszta távolságszámítás (AD-4, AD-7)
- `src/lib/normalize-city.ts` -- ékezet/case/whitespace normalizálás (AD-2/FR-2)
- `src/lib/geocoding-reference.ts` -- statikus település → {lat, lon} tábla (AD-6)
- `src/db/client.ts` -- Prisma client singleton, `DATABASE_URL`-ből (AD-8)
- `src/db/seed.ts` -- idempotens, full-sync upsert seed script (AD-5)
- `src/services/customer-distance.ts` -- by-distance lekérdezés, rendezés, DTO-map (AD-4, AD-9)
- `src/routes/customers.ts` -- `GET /customers/count`, `GET /customers/by-distance` (AD-2)
- `src/server.ts` -- Fastify bootstrap
- `README.md` -- Postgres indítás, migráció, seed, szerver, tesztek

## Tasks & Acceptance

**Execution:**
- [x] `package.json`, `tsconfig.json`, `docker-compose.yml` -- projekt scaffold + helyi Postgres -- AD-1, AD-8 stack alapja
- [x] `prisma/schema.prisma` + migráció -- `customers` tábla AD-3 szerinti típusokkal -- adatmodell alap
- [x] `src/lib/haversine.ts` + `src/lib/haversine.test.ts` -- tiszta távolságszámítás + unit teszt (Bp-Bécs ~214km, 0km, null) -- FR-5
- [x] `src/lib/normalize-city.ts`, `src/lib/geocoding-reference.ts` (+ tesztek) -- robusztus település-egyeztetés -- FR-2
- [x] `src/db/seed.ts` -- idempotens, full-sync upsert seed a `docs/seed-customers.json`-ból -- FR-1
- [x] `src/services/customer-distance.ts`, `src/routes/customers.ts`, `src/server.ts` -- két GET végpont -- FR-3, FR-4
- [x] `README.md` -- futtatási útmutató -- MVP 6.1
- [x] `src/services/customer-distance.test.ts` -- unit teszt a sort/tiebreak/DTO-allowlist logikára (I/O mátrix: rendezés, holtverseny, null-csoport, DTO-alak) -- pótolva review-loopback után (lásd Spec Change Log)
- [x] `src/db/seed.test.ts` -- unit teszt a seed-validációra és duplikált név detekcióra -- pótolva review-loopback után
- [x] `src/lib/resolve-port.test.ts` -- unit teszt a PORT env var validációra -- pótolva review-loopback után
- [x] `src/lib/haversine.test.ts` kiegészítve near-antipodal esettel -- pótolva review-loopback után

**Acceptance Criteria:**
- Given a betöltött 15 soros seed, when `GET /customers/count`-ot hívom, then `{ "count": 15 }` érkezik.
- Given a seed script kétszeri, azonos adatú lefuttatása, when megszámolom a `customers` sorokat, then a sorszám nem változik.
- Given a `by-distance` lekérdezés, when a válaszban végigmegyek, then minden elem tartalmazza a `distanceKm`-et 1 tizedesre kerekítve, budapesti ügyfelek elöl, ismeretlen koordinátájúak a végén.
- Given `npm test`, when lefut, then minden vitest teszt zöld.

## Spec Change Log

- **bad_spec** (review_loop_iteration 1, Blind Hunter + Edge Case Hunter): a spec sablon saját szabálya ("If an I/O Matrix is present, include a task to unit-test its edge cases") nem lett követve a Tasks & Acceptance-nél -- az I/O mátrix rendezés/tiebreak/null-csoport/DTO-alak sorai mellé nem került teszt-task, csak a haversine (FR-5) kapott expliciten. Amendment: 4 új task hozzáadva a Tasks & Acceptance-hez (lásd fent). **Nem lett kód-revert végrehajtva** -- a meglévő route/service implementáció a manuális curl-ellenőrzés és mindkét review pozitív visszajelzése szerint helyes és AD-4/AD-9-nek megfelelő volt, ezért a hiányzó tesztek tisztán additív pótlásként készültek, munka-eldobás nélkül. **KEEP:** a `customer-distance.ts` meglévő sort/DTO logikáját megtartottam, csak egy tiszta `buildDistanceSortedDtos` függvénybe emeltem ki DB-független tesztelhetőség céljából -- a viselkedés nem változott.
- **patch** (review_loop_iteration 1): haversine near-antipodal float-drift clamp, seed.ts per-ügyfél try/catch + malformed-entry szűrés + duplikált név figyelmeztetés, PORT env var validáció (`src/lib/resolve-port.ts`), Postgres docker healthcheck + mount-konvenció komment, `.mcp.json`/README megjegyzés a triviális dev-jelszóról.
- **reject** (review_loop_iteration 1): "pnpm-style `allowScripts` dead config" (Blind Hunter) -- téves, ez valódi npm 11 `approve-scripts` metaadat, működik; "docker volume mount unverified deviation" (Blind Hunter) -- már verifikálva korábban (postgres:18 image ténylegesen megköveteli ezt a mountot, az induláskori hiba bizonyította); "Fastify listen() sync throw" (Edge Case Hunter) -- elméleti, Fastify 5 dokumentáltan promise-alapú.
- **defer** (review_loop_iteration 1): HTTP/integrációs szintű automatizált tesztek a két végpontra (jelenleg csak manuális curl + a service-szintű unit teszt fedi); graceful shutdown (`SIGINT`/`SIGTERM` -> `prisma.$disconnect()`) -- lásd `{implementation_artifacts}/deferred-work.md`.

## Design Notes

Réteges felépítés (AD-1–AD-4): route handler csak HTTP shape, `services/` hívja meg, ami a Prisma-ból olvas és `lib/haversine.ts`-sel számol. A rendezés a nyers (nem kerekített) `distanceKm`-en történik; a kerekítés csak a válasz szerializálásakor.

## Verification

**Commands:**
- `docker compose up -d` -- expected: Postgres fut, elérhető
- `npx prisma migrate dev` -- expected: migráció sikeres, `customers` tábla létrejön
- `npm run seed` (kétszer egymás után) -- expected: mindkétszer 15 sor, nincs hiba
- `npm test` -- expected: minden vitest teszt zöld (haversine: ~214km, 0km, null eset)
- `npm run dev` majd `curl localhost:3000/customers/count` és `curl localhost:3000/customers/by-distance` -- expected: FR-3/FR-4 szerinti válasz

## Suggested Review Order

**Adatmodell**

- Prisma séma, AD-3 szerinti oszloptípusok, `name` mint idempotens seed natural key.
  [`schema.prisma:10`](../../prisma/schema.prisma#L10)

**Rendezés és DTO (a legkritikusabb üzleti logika, AD-4/AD-9)**

- Tiszta, DB-független függvény: nyers-távolság rendezés, name-tiebreak (numerikus és null-csoport egyaránt), fix DTO-mezők.
  [`customer-distance.ts:33`](../../src/services/customer-distance.ts#L33)

- Kerekítés csak itt, a rendezést nem befolyásolja -- lásd a sort komparátort felette.
  [`customer-distance.ts:44`](../../src/services/customer-distance.ts#L44)

**Geokódolás és normalizálás (FR-2)**

- Ékezet/case-független lookup, Budapest-prefix szabály (kerületek, deferred pontosítással).
  [`geocoding-reference.ts:28`](../../src/lib/geocoding-reference.ts#L28)

- Near-antipodal float-drift clamp -- review-loopback után pótolt védelem.
  [`haversine.ts:25`](../../src/lib/haversine.ts#L25)

**Idempotens seed (FR-1, AD-5)**

- Belépési pont; per-ügyfél try/catch, hogy egy hibás rekord ne állítsa meg a teljes futást.
  [`seed.ts:47`](../../src/db/seed.ts#L47)

- Malformed-entry szűrés és duplikált név detekció -- review-loopback után pótolt robusztusság.
  [`seed.ts:17`](../../src/db/seed.ts#L17)

**HTTP réteg (FR-3, FR-4, AD-2)**

- Route handlerek: csak HTTP shape, minden logika a service/lib rétegben.
  [`customers.ts:6`](../../src/routes/customers.ts#L6)

- PORT env var validáció -- review-loopback után pótolt védelem.
  [`server.ts:9`](../../src/server.ts#L9)

**Peripheriák**

- Postgres healthcheck és a postgres:18 mount-konvenció magyarázata.
  [`docker-compose.yml:16`](../../docker-compose.yml#L16)

- Unit tesztek a rendezés/DTO logikára.
  [`customer-distance.test.ts:1`](../../src/services/customer-distance.test.ts#L1)

- Unit tesztek a seed-validációra és duplikáció-detekcióra.
  [`seed.test.ts:1`](../../src/db/seed.test.ts#L1)

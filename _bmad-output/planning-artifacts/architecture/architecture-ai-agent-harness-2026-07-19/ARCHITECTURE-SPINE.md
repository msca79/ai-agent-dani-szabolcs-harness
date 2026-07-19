---
name: 'Ügyfél-távolság REST szolgáltatás'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'layered (routes → services → data access)'
scope: 'Teljes szolgáltatás (kicsi, egy-feature termék): customer distance REST API Postgres fölött'
status: final
created: '2026-07-19'
updated: '2026-07-19'
binds: [FR-1, FR-2, FR-3, FR-4, FR-5]
sources: ['_bmad-output/planning-artifacts/prds/prd-ai-agent-harness-2026-07-19/prd.md']
companions: []
---

# Architecture Spine — Ügyfél-távolság REST szolgáltatás

## Design Paradigm

Háromrétegű, egyirányú függőségű réteges architektúra:

```mermaid
graph LR
    routes["routes (Fastify handlers)"] --> services["services (tiszta domain-logika)"]
    services --> data["data (Prisma client)"]
    services --> lib["lib (haversine, geokódolás, normalizálás — tiszta fv-ek)"]
```

- `routes/` — Fastify route handlerek. Csak HTTP be/kimenet (parse, validáció, státuszkód, JSON-alak). Nincs bennük üzleti logika.
- `services/` — framework-agnosztikus domain-logika (pl. ügyfél-listázás távolság szerint rendezve). Fastify-t nem importál.
- `lib/` — tiszta, oldalhatás-mentes függvények: haversine-számítás, település-normalizálás, geokódolási referencia lookup. Sem Fastify-t, sem Prisma-t nem importál.
- `data/` — Prisma kliens wrapper és séma; ez az egyetlen hely, ahol SQL/ORM-hívás történik.

## Invariants & Rules

### AD-1 — Nyelv és futtatókörnyezet

- **Binds:** all
- **Prevents:** vegyes JS/TS vagy ad-hoc transzpilálási setup
- **Rule:** Minden alkalmazáskód TypeScript, Node.js futtatókörnyezeten. Fejlesztésben `tsx`, buildben `tsc`.

### AD-2 — Web keretrendszer

- **Binds:** FR-3, FR-4
- **Prevents:** a HTTP-réteg és az üzleti logika összefonódása
- **Rule:** Fastify szolgálja ki a HTTP réteget. Route handler kizárólag `services/`-t hív, saját maga nem fér hozzá a Prisma klienshez.

### AD-3 — Adatelérés

- **Binds:** FR-1, adatmodell
- **Prevents:** kézzel írt SQL-migráció és az alkalmazás típusai közti eltérés; két AD-kompatibilis migráció eltérő oszloptípust választana `budget`/`note`-ra
- **Rule:** Prisma a migrációk és a `customers` séma egyetlen forrása. Migráció csak Prisma-n keresztül keletkezik. Oszloptípusok rögzítve: `id Int @id @default(autoincrement())`, `name String @unique`, `telepules String`, `lat Float?`, `lon Float?`, `budget Int?` (a seedben minden érték egész szám), `note String?`.

### AD-4 — Rétegződés, tesztelhetőség és rendezési szemantika

- **Binds:** FR-4, FR-5
- **Prevents:** a távolságszámítás vagy a település-egyeztetés HTTP/DB-hez kötése, ami lehetetlenné tenné a FR-5 szerinti önálló unit tesztet; két AD-kompatibilis implementáció eltérő listasorrendet adna ugyanarra az adatra
- **Rule:** A haversine-számítás és a település-normalizálás `lib/`-ban él, nulla Fastify/Prisma importtal. Unit tesztek élő adatbázis nélkül futnak. A `by-distance` rendezés a **nem kerekített** (nyers) `distanceKm` float értéket hasonlítja; az 1 tizedesre kerekítés kizárólag a szerializáláskor, megjelenítési célból történik, és nem befolyásolja a rendezést. `name` szerinti tiebreak akkor lép életbe, ha a nyers távolságérték pontosan egyezik (ez a valós eset: több budapesti ügyfél nyers távolsága egyaránt pontosan 0). Ugyanez a `name`-tiebreak érvényes a `distanceKm: null` csoporton belül is (ismeretlen koordinátájú ügyfelek egymás közt name szerint rendezve).

### AD-5 — Idempotens seed

- **Binds:** FR-1
- **Prevents:** két seed-futtatás 30 sort hozna létre 15 helyett; két AD-kompatibilis seed script eltérő módon reagálna egy módosított `seed-customers.json` újrafuttatására
- **Rule:** A seed script `name` mezőre upsertel Prisma `upsert`-tel, **teljes szinkronizálással**: az `update` ág minden mutálható mezőt újraír (`telepules`, `budget`, `note`, `lat`, `lon`) minden futtatáskor — a seed fájl az igazságforrás minden futtatáson, nem csak első alkalommal. `[ADOPTED]` — ellenőrizve: a `seed-customers.json` mind a 15 sora egyedi nevű, tehát a `name` biztonságos természetes kulcs.

### AD-6 — Geokódolási referencia

- **Binds:** FR-2
- **Prevents:** a seed script és egy jövőbeli lookup-eszköz eltérő normalizálási logikát implementálna, és nem egyeznének a találatok; két AD-kompatibilis seed script eltérő log-mechanizmust/formátumot használna a hiányzó egyezésekhez
- **Rule:** A település → {lat, lon} statikus, repóba bundle-olt TS/JSON modulban él. A normalizálás (ékezet eltávolítás, kisbetűsítés, trim) egyetlen megosztott util-fv-ben történik, amit seed és bármilyen jövőbeli lookup egyaránt használ. `src/db/seed.ts` önálló scriptként fut, Fastify-instance nélkül — hiányzó egyezés esetén az egyetlen elfogadott mechanizmus `console.warn("[seed] no geocoding match for city: <telepules>")` rögzített formátummal.

### AD-7 — Tesztelés

- **Binds:** FR-5
- **Prevents:** a haversine/normalizálás tesztjei élő adatbázistól vagy futó HTTP-szervertől függenének, ami lelassítaná és törékennyé tenné őket
- **Rule:** Vitest a unit tesztekhez; a tesztek közvetlenül a `lib/` tiszta függvényeit importálják, HTTP vagy élő DB nélkül.

### AD-8 — Kapcsolat-konfiguráció

- **Binds:** all (data access)
- **Prevents:** több helyre keményen beégetett connection string
- **Rule:** Egyetlen `DATABASE_URL` env var az egyetlen belépési pont, amit Prisma és az alkalmazás is használ. Helyi fejlesztéshez docker-compose-olt Postgres.

### AD-9 — Customer response DTO

- **Binds:** FR-3, FR-4
- **Prevents:** két AD-kompatibilis route-implementáció eltérő JSON-mezőneveket vagy -halmazt adna vissza (pl. `telepules` vs `city`, `budget`/`note` felfedve vagy elrejtve)
- **Rule:** A `GET /customers/by-distance` minden listaeleme pontosan ezeket a mezőket tartalmazza, ebben a névalakban: `{ id, name, telepules, lat, lon, distanceKm }`. `budget` és `note` nem szerepel a válaszban — egyik FR sem igényli a kiadásukat, a séma tárolja, de a HTTP-réteg nem adja tovább (elkerülve a felesleges mezőkiadást).

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming (entities, files, interfaces, events) | Prisma model `Customer` (angol, egyes szám); DB oszlop `telepules` marad magyar (a feladatkiírás nevezéktana szerint), többi mező angol (`lat`, `lon`, `budget`, `note`). Fájlnevek kebab-case. |
| Data & formats (ids, dates, error shapes, envelopes) | `id` auto-increment egész. Válaszformátum: `{ "count": <int> }` és `Customer[]` `distanceKm: number | null` mezővel, 1 tizedesre kerekítve. Hibaválasz: Fastify alapértelmezett `{ statusCode, error, message }` alak, egyedi hibaformátum bevezetése nélkül. |
| State & cross-cutting (mutation, errors, logging, config, auth) | Nincs mutáló végpont v1-ben (csak GET). Ismeretlen település geokódolási hibája: logolva (console/Fastify logger), nem dob kivételt, `lat`/`lon` marad `null`. Auth nincs (PRD Non-Goal). Konfiguráció kizárólag env var (`DATABASE_URL`, `PORT`). |

## Stack

| Name | Version |
| --- | --- |
| Node.js | v24.x (Active LTS "Krypton"; helyi futtatókörnyezet: v24.18.0) |
| TypeScript | 6.0.3 (utolsó érett pre-7.x major — a 7.0.2 GA csak napokkal e dokumentum előtt jelent meg, stabil programozott API csak 7.1-től, lásd Deferred) |
| tsx (dev runner) | 4.23.1 |
| Fastify | 5.10.0 |
| Prisma / @prisma/client | 6.19.3 (`prev`-sáv patch verzió — érett, nem igényel driver adaptert, AD-8-at egyszerűen tartja igaznak; 6.19.2-ről 6.19.3-ra emelve implementáció közben egy `effect` tranzitív függőség magas súlyosságú `npm audit` találata miatt; a 7.x major driver-adapter-kényszert és generátor-output-változást vezet be, lásd Deferred) |
| PostgreSQL | 18.x (docker-compose, `postgres:18` image — greenfield projekt, nincs örökölt adat, ami a 16-hoz kötné) |
| vitest | 4.1.10 |

## Structural Seed

```text
{root}/
  docs/                       # feladatkiírás, seed adat (meglévő)
  prisma/
    schema.prisma              # Customer modell, migrations/
  src/
    routes/
      customers.ts             # GET /customers/count, GET /customers/by-distance
    services/
      customer-distance.ts     # by-distance lekérdezés + rendezés összeállítása
    lib/
      haversine.ts             # tiszta távolságszámítás
      geocoding-reference.ts   # statikus település -> {lat, lon} tábla
      normalize-city.ts        # ékezet/case/whitespace normalizálás
    db/
      client.ts                # Prisma client singleton
      seed.ts                  # idempotens seed script
    server.ts                  # Fastify bootstrap
  docker-compose.yml            # helyi Postgres
  README.md
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| FR-1 Idempotens seed | `src/db/seed.ts` | AD-5, AD-3 |
| FR-2 Település → koordináta egyeztetés | `src/lib/normalize-city.ts`, `src/lib/geocoding-reference.ts` | AD-6, AD-4 |
| FR-3 GET /customers/count | `src/routes/customers.ts` | AD-2 |
| FR-4 GET /customers/by-distance | `src/routes/customers.ts`, `src/services/customer-distance.ts` | AD-2, AD-4 |
| FR-5 Haversine unit teszt | `src/lib/haversine.ts` | AD-4, AD-7 |
| FR-3/FR-4 válasz-alak | `src/routes/customers.ts` | AD-9 |

## Deferred

- **Pagination, auth, rate limiting** — a PRD explicit Non-Goals-jai; nem architektúra-szintű döntés most.
- **"Budapest kerületei" pontos felismerési listája** — a PRD 8.3 nyitott kérdése; `AD-6` csak azt rögzíti, *hol* él a normalizálási logika, a konkrét kerület-elnevezési formák bővítése a `geocoding-reference.ts` tartalmának implementációs részlete, nem architektúra-invariáns.
- **`budget`/`note` mezők tényleges felhasználása** — a PRD 8.2 nyitott kérdése; a séma tárolja, de egyik AD sem ír elő rájuk viselkedést, amíg nincs konkrét FR.
- **Alternatív ORM (nyers `pg` driver)** — mérlegelve, elvetve: a Prisma migrate+seed ergonómiája jobban illik az "idempotens seed" követelményhez, kevesebb kézzel írt SQL-lel.
- **TypeScript 7.x / Prisma 7.x** — mérlegelve, elvetve a "boring technology for stability" elv mentén: mindkettő napok/hónapok óta GA, egymással nem kellően bejáratott kombináció (nyitott Prisma-issue-k TS-fordítási teljesítményről és `.js`-kiterjesztésű importokról), és a Prisma 7 driver-adapter-kényszere AD-8-at is módosítaná. Ha a projekt hosszabb távra nő, a váltás egy külön, tudatos migrációs döntés legyen, ne az induló stack legyen bevállalva félkész kompatibilitással.
- **Prisma `output`-útvonal / driver adapter kérdése** — a 6.19.2-es Prisma választással ez a kérdés jelenleg nem releváns (a legacy `node_modules`-alapú generátor és a puszta `DATABASE_URL`-es `PrismaClient` működik); csak akkor merül fel újra, ha a Deferred fenti Prisma 7 döntés felülvizsgálatra kerül.

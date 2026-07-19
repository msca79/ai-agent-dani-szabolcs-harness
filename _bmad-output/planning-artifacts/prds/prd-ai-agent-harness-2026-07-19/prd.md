---
title: Ügyfél-távolság REST szolgáltatás
status: final
created: 2026-07-19
updated: 2026-07-19
---

# PRD: Ügyfél-távolság REST szolgáltatás
*Munkacím — megerősítendő.*

## 0. Dokumentum célja

Ez a PRD a fejlesztőnek (saját magának) és egy esetleges bírálónak/áttekintőnek szól: rögzíti, mit épít a kis, önálló, Postgres fölötti REST szolgáltatás, és milyen elfogadási kritériumok mentén tekinthető késznek. A dokumentum a `docs/project.md` eredeti feladatkiírására épül, azt strukturálja PRD-formába — nem duplikálja, hanem egyértelmű, tesztelhető követelményekké bontja. A szószedet (3. rész) mértékadó, a funkciók (4. rész) alatt beágyazott FR-ek globálisan sorszámozottak, az `[ASSUMPTION]` jelölésű állítások explicit megerősítésre várnak (lásd 9. rész).

## 1. Vízió

Egy kicsi, teljesen offline futó REST szolgáltatás, amely egy rögzített ügyféllistát (`seed-customers.json`) tölt be Postgresbe, minden ügyfél településéhez helyi referencia alapján koordinátát rendel, majd két egyszerű lekérdezést szolgál ki: az ügyfelek számát, illetve az ügyfeleket Budapesttől mért távolság szerint növekvő sorrendben. A hangsúly nem a funkciók számán van, hanem azon, hogy a betöltés idempotens, a település-egyeztetés robusztus, az ismeretlen koordináták kezelése ne crasheljen, és a távolságszámítás bizonyítottan helyes legyen (unit teszt). A szolgáltatás önmagában demonstrálja: adatbetöltés, tiszta végpontok, tesztelt üzleti logika, futtatható dokumentáció.

## 2. Célfelhasználó

### 2.1 Jobs To Be Done

- Fejlesztőként (saját magamként) szeretnék egy kis, jól specifikált backend feladatot hiba nélkül, tiszta commit-történettel, tesztekkel és README-vel megvalósítani.
- HTTP kliensként (fejlesztő, bíráló, vagy egy jövőbeli frontend) szeretném lekérdezni az ügyfelek számát és a Budapesthez viszonyított távolság szerinti sorrendjüket, anélkül hogy ismernem kellene a belső adatmodellt vagy geokódolási logikát. `[ASSUMPTION: nincs megnevezett konkrét downstream konzumens (pl. konkrét frontend vagy partner-rendszer); a szolgáltatást önálló technikai gyakorlatnak/demo API-nak tekintjük.]`

*2.3 Key User Journeys szakasz kihagyva: ez egy belső, egy-szerepkörű (HTTP-kliens) technikai API felhasználói felület nélkül — a fenti JTBD-k önmagukban lefedik a használati módokat.*

## 3. Szószedet

- **Ügyfél (customer)** — egy sor a `customers` táblában: `id`, `name`, `telepules`, `lat` (nullable), `lon` (nullable), opcionálisan `budget` és `note`.
- **Település (telepules)** — az ügyfél `location.city` mezője a seed adatban; ékezet- és kis/nagybetű-független, trimmelt whitespace-szel egyeztetve a geokódolási referenciával.
- **Geokódolási referencia** — a repóban bundle-olt, lokális település → lat/lon táblázat, amit a fejlesztő állít elő a seedben előforduló városokra. Külső hívás nincs.
- **distanceKm** — a Budapest és az ügyfél koordinátája közötti haversine-távolság kilométerben, 1 tizedesre kerekítve. Ismeretlen koordináta esetén `null`.
- **Seed** — a `seed-customers.json`-ból induló, idempotens adatbetöltési folyamat.

## 4. Funkciók

### 4.1 Adatbetöltés (idempotens seed + geokódolás)

**Leírás:** A szolgáltatás induláskor (vagy egy külön futtatható script/parancs formájában) betölti a `seed-customers.json` 15 ügyfelét a `customers` táblába, és minden ügyfél településéhez hozzárendeli a lokális referenciából származó lat/lon-t. A folyamat kétszeri lefuttatás esetén sem duplázza az adatot. `[ASSUMPTION: az idempotencia természetes kulccsal (pl. ügyfélnév vagy a seed sorindexe alapján stabil azonosító) vagy upsert-tel valósul meg — a pontos mechanizmus fejlesztői döntés, ehhez a PRD-hez nem tartozik.]`

**Funkcionális követelmények:**

#### FR-1: Idempotens seed betöltés

A rendszer betölti a `seed-customers.json` összes ügyfelét a `customers` táblába úgy, hogy a seed script kétszeri lefuttatása után is pontosan annyi sor van a táblában, mint egyszeri lefuttatás után.

**Következmények (tesztelhető):**
- Első lefuttatás után a `customers` tábla sorszáma megegyezik a `seed-customers.json` ügyfeleinek számával (15).
- Második, azonos seed adatot használó lefuttatás után a sorszám nem változik.

#### FR-2: Robusztus település → koordináta egyeztetés

A rendszer minden ügyfél `location.city` mezőjét egyezteti a lokális geokódolási referenciával, ékezet- és kis/nagybetű-független, trimmelt whitespace-alapú összehasonlítással.

**Következmények (tesztelhető):**
- Az ékezetes/ékezet nélküli és kis/nagybetűs írásmód-eltérések (pl. "Székesfehérvár" vs. "szekesfehervar") ugyanarra a referencia-bejegyzésre illeszkednek.
- "Budapest" (és opcionálisan a kerületei, pl. "Budapest XI. kerület") a főváros koordinátájára esik.
- Ha egy település nincs a referenciában, az ügyfél `lat`/`lon` mezője `null` lesz, a betöltés nem áll le hibával, és a hiányzó egyezés naplózásra kerül.

**Kapcsolódó megjegyzés:** A geokódolási referenciát a fejlesztő állítja elő és bundle-olja a repóba, ismert koordinátákkal a seedben előforduló városokra. Külső geokódoló hívás nincs (offline követelmény).

### 4.2 Lekérdező végpontok

**Leírás:** Két read-only HTTP GET végpont szolgálja ki az ügyféladatokat: az összesített darabszámot, illetve a Budapesthez viszonyított távolság szerint rendezett listát.

**Funkcionális követelmények:**

#### FR-3: GET /customers/count

A kliens lekérdezheti a betöltött ügyfelek darabszámát.

**Következmények (tesztelhető):**
- A válasz `{ "count": <egész szám> }` alakú.
- A `count` értéke pontosan megegyezik a `customers` tábla tényleges sorszámával.

#### FR-4: GET /customers/by-distance

A kliens lekérdezheti az ügyfeleket Budapesthez képest növekvő távolság szerint rendezve.

**Következmények (tesztelhető):**
- Minden listaelem tartalmazza a `distanceKm` mezőt, 1 tizedesjegyre kerekítve.
- A budapesti ügyfelek (`distanceKm: 0`) a lista elején szerepelnek.
- Az ismeretlen koordinátájú ügyfelek (`distanceKm: null`) a lista végén szerepelnek.
- A lista a `distanceKm` szerint növekvő sorrendben van; holtverseny esetén `name` szerint (ábécésorrendben) rendezve.

**Feature-specifikus NFR-ek:**
- A távolságszámítás haversine-formulával történik, és unit teszttel fedett (lásd FR-5).

### 4.3 Minőségbiztosítás

**Leírás:** A haversine-alapú távolságszámítás önálló, tesztelt egység, függetlenül a HTTP réteg helyességétől.

#### FR-5: Haversine távolságszámítás unit tesztje

A távolságszámító függvény önállóan, HTTP-réteg nélkül tesztelhető és tesztelt.

**Következmények (tesztelhető):**
- Egy ismert távolságpár (Budapest–Bécs, kb. 214 km) a várt tartományban ad eredményt.
- A 0 km-es eset (Budapest önmagához) pontosan 0-t ad.
- Null koordináta esetén a függvény (vagy az őt hívó réteg) `null`-t ad crash nélkül.

## 5. Kizárt dolgok (Non-Goals)

- Nincs külső geokódoló API-hívás — a település → koordináta leképezés kizárólag a repóba bundle-olt lokális referenciából történik.
- Nincs futásidejű LLM-hívás.
- Nincs írási/módosítási (POST/PUT/DELETE) végpont az ügyfelekre — a szolgáltatás v1-ben csak olvasási (GET) lekérdezéseket szolgál ki.
- Nincs authentikáció/autorizáció v1-ben.

## 6. MVP hatókör

### 6.1 Hatókörben

- `customers` tábla létrehozása migrációval (id, telepules, lat nullable, lon nullable; `budget` és `note` opcionálisan).
- Idempotens seed script a `seed-customers.json` alapján.
- Bundle-olt, lokális település → lat/lon geokódolási referencia a seedben előforduló városokra.
- `GET /customers/count` végpont.
- `GET /customers/by-distance` végpont.
- Haversine unit teszt (ismert táv, 0 km-es eset, null-koordináta eset).
- README a futtatáshoz (Postgres indítás, migráció, seed, szerver, tesztek).
- Postgres MCP bekötése fejlesztés közbeni séma-/adat-betekintéshez.

### 6.2 Kizárva az MVP-ből

- Bármilyen külső geokódoló szolgáltatás integrációja — szándékosan kizárva, offline követelmény miatt.
- Ügyféladat módosítása/létrehozása API-n keresztül.
- Lapozás (pagination) a `/customers/by-distance` végponton — `[NON-GOAL for MVP]`, mivel a seed mérete (15 ügyfél) nem indokolja; ha a valós adatméret nő, felülvizsgálandó.
- Bármilyen autentikáció, rate limiting.

## 7. Sikermetrikák

**Elsődleges**
- **SM-1**: Mindkét végpont (`/customers/count`, `/customers/by-distance`) helyes választ ad a seed adatokra, és a haversine unit tesztek zöldek. Validálja: FR-1–FR-5.

**Ellenmetrika (nem optimalizálandó)**
- **SM-C1**: A seed script futási ideje vagy a kód mérete — hobby-szintű, kis feladatról lévén szó, ezek optimalizálása nem cél, a helyesség és olvashatóság fontosabb, mint a sebesség. Ellensúlyozza: SM-1.

## 8. Nyitott kérdések

1. Az idempotens seed pontos mechanizmusa (upsert vs. "ha már van sor, ne csinálj semmit") — fejlesztői döntés, nem PRD-szintű korlát.
2. Kell-e a `budget` és `note` mezőket ténylegesen felhasználni valamelyik végpont válaszában, vagy csak eltárolásra kerülnek? A jelenlegi feladatkiírás nem követeli meg egyik végpont válaszában sem.
3. "Budapest kerületei" opcionális kezelése (FR-2) — pontosan mely kerület-elnevezési formákat kell felismerni? Fejlesztői döntésre bízva, amíg a seedben előforduló formák le vannak fedve.

## 9. Feltételezések indexe

- §4.1 — Az idempotencia mechanizmusa (upsert vagy natural-key alapú ellenőrzés) fejlesztői implementációs döntés, a PRD csak a kimenetet (nincs duplikáció) írja elő.
- §2 — Nincs megnevezett downstream konzumens; a szolgáltatást önálló technikai gyakorlatnak/demo API-nak tekintjük, amit fejlesztő vagy bíráló HTTP-n keresztül használ.

---

## Stories

*Kis hatókörű (1-2 sztori-nyi) feladat, ezért a sztorik közvetlenül itt, a PRD végén szerepelnek.*

- **Story-1.** Fejlesztőként létrehozom a `customers` táblát migrációval (id, telepules, lat nullable, lon nullable, opcionális budget/note). **Elfogadás:** a migráció lefuttatható tiszta Postgres adatbázison, a séma megfelel a 3. rész (Szószedet) és FR-1 leírásának.
- **Story-2.** Fejlesztőként megírom az idempotens seed scriptet, amely a `seed-customers.json`-t betölti, és a lokális geokódolási referenciával minden ügyfélhez lat/lon-t rendel. **Elfogadás:** FR-1 és FR-2 összes "Következmények" pontja teljesül.
- **Story-3.** Fejlesztőként megvalósítom a `GET /customers/count` és `GET /customers/by-distance` végpontokat. **Elfogadás:** FR-3 és FR-4 összes "Következmények" pontja teljesül.
- **Story-4.** Fejlesztőként megírom a haversine-számítás unit tesztjeit, és a README-t a futtatáshoz. **Elfogadás:** FR-5 tesztjei zöldek; a README alapján egy másik fejlesztő nulláról el tudja indítani a szolgáltatást (Postgres, migráció, seed, szerver, tesztek).

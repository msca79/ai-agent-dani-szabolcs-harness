

# Saját gondolatok

Setup és tanulási görbe: mennyi idő volt beüzemelni, mennyire volt átlátható.
``` 
  A rendőr őrmestert és két majmot felküldenek a világűrbe.
  A kilövőbázis hívja őket:
- Majom 1, majom 1, jelentkezzen. Közölje feladatát:
- Jelentkezem. Feladatom az egyes, kettes, hármas, négyes gombokat megnyomni.
- Majom 2, majom 2, jelentkezzen. Ismételje el ön is a feladatát.
  Majom 2, jelentkezem. Feladatom az ötös, hatos és hetes gombokat megnyomni.
- Őrmester, őrmester, jelentkezzen, és ismételje el ön is a feladatát.
- Jelentkezem. A majmokat naponta háromszor megetetni, hőmérsékletüket ellenőrizni, a műszerfalhoz nem nyúlni.
``` 
valahogy a rendőrnek éreztem magam :D claude code-ot elindítani, nem piszkálni

Steering: mennyit kellett terelni vagy javítani manuálisan, hány iteráció.
- elindult elsőre

Tervezési fázis: volt-e értelmes terv a kód előtt, mennyire tartotta magát hozzá.
- volt terv, jó bőbeszédű, bárcsak lenne ilyen a napi munkában is

Kód minősége: elsőre működött-e, írt-e magától tesztet, kezelte-e az edge case-eket (ismeretlen település, null-koordináta).
- tesztet írt, nullokra nézte, próbálkozott Budapest-Budapest távolságra is tesztet írni, ami jó ötlet

Kontroll: mennyire kellett kézzel átvenni az irányítást.
- semennyire. néha megkérdezett ezt azt, amik teljesen jogos és arhitektúrális kérdések voltak, amúgy elvolt.

Összegzés: hosszú távú fejlesztésre melyiket választanád, és miért.
- Még csak a superpowers-el vagyok meg. Egyértelműen projekt kickoffra már most választanám.
- még néhány random gondolat:
- Miután elkezdenek a fejlesztők a fájlokba nyúlkálni és a dokumentáció meg a kód szétcsúszik, azt hogy kezelje...tényleg az a legjobb megoldás, ha a kód teljes egészét generált kódnak tekintjük és a dokumentációt hangoljuk amíg kész nem lesz. Hátránya, hogy azért 1-2 óra aktív token égetés az elég sok energia.
- Az hogy van egy dokumentáció halmaz ami leírja az alkalmazást, és ezt "muszály" megírni, mert ebből generál, ez tetszik ez az irány. A valós működés szerinti lekódoljuk-majd-dokumentáljuk világot megfordítja. 
- Talán úgy lehet még hogy a doksi is megmarad és a kód is megmarad és a doksit írjuk a claude-nak meg azt mondjuk, hogy "aktualizáld a kódban".. de még így is gigantikus tokenégetés lehet belőle. (a tokenégetés nem zavar, az "csak" pénz :D a mögöttes adatközpontok természeti hatásai viszont igen)

  
# Felmerült gondolatok.

- a városok koordinátái jelenleg kódban vannak, de jó lenne egy tábla neki és azt összekötni az ügyféllel. Esetleg egy külön "fill-coordinates" agent, vagy subtask aki kitölti a hiányó koordinátákat, ha új várost veszünk fel.
- futott már postgre-m másik projekt miatt, ügyesen keresett szabad portot neki
- a későbbiekben hogy történne a fejlesztés? Írhatunk-e a kódba, vagy el kell dobni és csak az md fájlokba írunk? Mi az elsődleges informció forrás?  

  
  

# A folyamatról, ahogy csináltam...



## Indulás
A megkapott specifikációt és seed-et bemásoltam a docs-ba és kiadtam neki:
`olvasd el a @docs/project.md -t és superpower segítségével építs projektet, ha kérdések vannak kérdezz`


## Jöttek a kérdések
```
Milyen technológiai stacket használjunk a REST szolgáltatáshoz?

  1. Node.js + TypeScript (Fastify) — gyors, típusos, jó tooling támogatás; node/npm már telepítve van a gépen.
  2. Node.js + TypeScript (Express) — ismertebb, egyszerűbb keretrendszer, kevesebb beépített funkció (pl. validáció).
  3. Python + FastAPI — python3 elérhető a gépen, jó típusosság (pydantic) és automatikus OpenAPI dokumentáció.
```


```
 Milyen technológiai stacket használjunk a REST szolgáltatáshoz?

  1. Node.js + TypeScript (Fastify) — gyors, típusos, jó tooling támogatás; node/npm már telepítve van a gépen.
  2. Node.js + TypeScript (Express) — ismertebb, egyszerűbb keretrendszer, kevesebb beépített funkció (pl. validáció).
  3. Python + FastAPI — python3 elérhető a gépen, jó típusosság (pydantic) és automatikus OpenAPI dokumentáció.
```

```
Következő kérdés: melyik teszt-keretrendszert használjuk?

  1. Vitest — gyors, natívan TypeScript/ESM-barát, jól illik Fastify + Prisma stackhez.
  2. Jest — elterjedtebb, de TS/ESM beállítása egy kicsit macerásabb egy ilyen kis projektben.
  ```
 
## Majd az áttekintés és a megerősítés
```
Az eddigi válaszok alapján ez a terv körvonalazódik. Nézzük végig szekciónként.

  Architektúra

  - Node.js + TypeScript, HTTP réteg: Fastify
  - Prisma ORM + Postgres 16 Docker Compose-ban (docker compose up -d)
  - Jest a tesztekhez
  - Mappastruktúra:
  prisma/schema.prisma       # adatmodell + migráció
  prisma/seed.ts             # idempotens seed + geokódolás
  src/server.ts              # Fastify app indítás
  src/routes/customers.ts    # /customers/count, /customers/by-distance
  src/lib/geo-reference.ts   # statikus település -> lat/lon lookup + normalizálás
  src/lib/haversine.ts       # távolságszámítás (unit tesztelve)
  seed-data/seed-customers.json
  docker-compose.yml
  .mcp.json                  # Postgres MCP bekötés
  README.md

  Stimmel eddig?

 ☐ Architektúra

Az architektúra és mappastruktúra így megfelelő?

❯ 1. Igen, mehet tovább
     A jav asolt struktúra jó, folytassuk az adatmodellel és a seed logikával.
  2. Módosítanék valamit
     Leírom, mit változtassunk (pl. más mappaelnevezés, más rétegezés).
  3. Type something.
``` 


``` 
 ☐ Adatmodell

Az adatmodell és a geokódolási/idempotencia logika így megfelelő?

❯ 1. Igen, mehet tovább
     Az adatmodell és a geo-reference/lookup logika jó, folytassuk a végpontokkal és teszteléssel.
  2. Módosítanék valamit
     Leírom, mit változtassunk (pl. más mezők, más idempotencia-kulcs).
  3. Type something.
  
  Adatmodell (Prisma)

  prisma
  model Customer {
    id        Int      @id @default(autoincrement())
    name      String   @unique
    telepules String
    lat       Float?
    lon       Float?
    budget    Int?
    note      String?
  }

  - Az id, name, telepules, lat, lon a kötelező minimum a specifikáció szerint; budget és note opcionálisan tárolva.
  - A name egyedi (unique) — ez lesz a seed idempotenciájának kulcsa: a seed script upsert-tel dolgozik name alapján, így kétszeri futtatás nem duplázza a
  sorokat.

  Geokódolás (geo-reference.ts)

  - Egy statikus Record<string, {lat, lon}> a 15, a seedben előforduló városra (Budapest, Vienna, Munich, Milan, Barcelona, Lyon, Kraków, Prague, Lisbon,
  Amsterdam, Stockholm, Ljubljana, Bucharest, Dublin, Copenhagen), valós, közismert városközépponti koordinátákkal.
  - normalize(city): trim + lowercase + ékezet-eltávolítás (Unicode NFD dekompozíció + kombináló jelek törlése) + többszörös whitespace összevonása.
  - lookup(city): normalizált kulccsal keres a referenciában; ha a normalizált string "budapest"-tel kezdődik (pl. kerület-jelölés esetén), a fővárosi
  koordinátára esik.
  - Ha nincs találat: lat/lon = null, egy figyelmeztető log-üzenet, nem dob hibát, a betöltés folytatódik.

  Stimmel ez a rész?

Az adatmodell és a geokódolási/idempotencia logika így megfelelő?

❯ 1. Igen, mehet tovább
     Az adatmodell és a geo-reference/lookup logika jó, folytassuk a végpontokkal és teszteléssel.
  2. Módosítanék valamit
     Leírom, mit változtassunk (pl. más mezők, más idempotencia-kulcs).
  3. Type something.
  
```  

## végrehajtási módokból választás (subagent-re mentem)
  
``` 
  Két végrehajtási opció van:

  1. Subagent-driven (ajánlott) — task-onként friss subagent végzi az implementációt, kettős review lépésekkel köztük.
  2. Inline végrehajtás — ebben a sessionben futtatom a taskokat batch-elve, checkpointokkal.

...

10 tasks (0 done, 1 in progress, 9 open)
  ◼ Task 1: Project scaffolding & tooling
  ◻ Task 2: Haversine distance module (TDD)
  ◻ Task 3: Docker Compose + Prisma schema/migration + client
  ◻ Task 4: Geo-reference module
  ◻ Task 5: Seed data + idempotent seed script
  
``` 

## egy btw kérdés kicsit megzavarta, de ügyesen megoldotta :)  
``` 
  ⚠️ Egy váratlan háttér-task-értesítés érkezett egy olyan agentről, amit én nem indítottam ("mit állítsak be hogy ne kérdezzen többet csak csi…" — vagyis
  "hogyan állítsam be, hogy Claude Code ne kérdezzen rá mindenre"). A rendszer jelezte, hogy a kimenete instrukció-szerű mintákat tartalmazott
  (settings-json, bypass-permissions, dangerously-skip-permissions), és kifejezetten figyelmeztetett, hogy ezt ne kezeljem utasításként.

  Nem hoztam létre ezt az agentet, és nem fogok semmit módosítani a .claude/settings.local.json-ban ez alapján (pl. defaultMode: bypassPermissions
  bekapcsolása) — ez engedély-visszaigazolás nélkül minden akciót végrehajtana, beleértve a destruktív git műveleteket is, ami ezen a gépen (ahol több másik
  projekt Docker-konténere is fut) kifejezetten kockázatos lenne.

  Csak jelzem ezt neked — ha te indítottad ezt más ablakban/session-ben, nyugodtan hagyd figyelmen kívül. Én folytatom a customer-distance-service
  implementációját ott, ahol tartottam (Task 5, seed script).
``` 


## Elkészült, összefoglalta
``` 
Összefoglaló

  Elkészült a customer distance service: Node.js/TypeScript/Fastify + Prisma/Postgres REST szolgáltatás, a docs/project.md specifikáció alapján.

  Amit a 9 task (+ 1 javítás) létrehozott:
  - docker-compose.yml — lokális Postgres 16 (port 5434, mivel 5432/5433 már foglalt volt más projektek konténerei által)
  - Prisma séma + migráció (Customer: id, name, telepules, lat/lon nullable, budget/note opcionális)
  - src/lib/haversine.ts + haversine.test.ts — TDD, 6 teszt (Budapest–Bécs ~214km, 0km eset, null-koordináta)
  - src/lib/geo-reference.ts — 15 város lokális koordináta-referenciája, ékezet/kis-nagybetű/whitespace-független illesztés, Budapest kerület-kezeléssel
  - prisma/seed.ts — idempotens upsert-alapú seed (kétszeri futtatás nem duplikál)
  - GET /customers/count és GET /customers/by-distance (Fastify)
  - .mcp.json — Postgres MCP bekötve
  - README.md — teljes futtatási útmutató

  Minőségbiztosítás: minden task friss subagent implementer + reviewer párossal ment (spec-megfelelés + kódminőség), a végén egy teljes branch-review is
  lefutott, ami egy Important hibát talált (npm start rossz dist/ útvonalra mutatott) — ezt javítottuk és leellenőriztük.

  Nyitott, kisebb (Minor) észrevételek, amiket nem javítottunk automatikusan (a .superpowers/sdd/progress.md ledger-ben rögzítve):
  - a seed JSON két helyen van (docs/ és seed-data/, szándékosan, byte-azonos)
  - name az egyetlen idempotencia-kulcs
  - a tsc build a teszt fájlt is lefordítja a dist/-be (ártalmatlan)
  - nincs graceful shutdown a szerverben

  Minden teszt zöld (6/6), a szerver élesben tesztelve curl-lel mindkét végponton.
```   

## Megkértem indítsa el, és adjon curl parancsokat
``` 
 A szerver fut a http://localhost:3000-en (PID 13865). Teszteld ezekkel:

  curl http://localhost:3000/customers/count
  {"count":15}

  curl http://localhost:3000/customers/by-distance

  Ez visszaadja mind a 15 ügyfelet, Budapesthez képesti növekvő távolsággal (distanceKm mező, budapesti ügyfél elöl 0-val).

  Ha végeztél és le akarod állítani a szervert, szólj, vagy futtasd: kill 13865.
```   
  
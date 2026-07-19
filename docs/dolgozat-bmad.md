# feladatkiírás

Setup és tanulási görbe: mennyi idő volt beüzemelni, mennyire volt átlátható.
 - gyorsan ment, csak annyit kértem adja hozzá a projekthez, de egyből el is kezdte a munkát

Steering: mennyit kellett terelni vagy javítani manuálisan, hány iteráció.
- kb 8-10 kérdést tett fel közben, de ennyit a superpower is feltett.
- talán annyi hogy sokkal specifikusabb, bullshitebb szövegeket gyártott, és nehéz volt a zajból a lényegi kérdést kihámozni

Tervezési fázis: volt-e értelmes terv a kód előtt, mennyire tartotta magát hozzá.
- volt, igen nagy mennyiségben (kicsit már emberileg olvashatatlanul sok)

Kód minősége: elsőre működött-e, írt-e magától tesztet, kezelte-e az edge case-eket (ismeretlentelepülés, null-koordináta).
 - sok tesztet írt, szinte minden fájlra

Kontroll: mennyire kellett kézzel átvenni az irányítást.
- nem kellett

Összegzés: hosszú távú fejlesztésre melyiket választanád, és miért
 - nem tudom. Tetszett, hogy emberi felelősségekre bontja és szerintem ez életképesebb modell egy vállalatnál, egy banknál. Ahol szerepkörök, és azok együttműködése, szigorú határok vannak. Ott szinte biztos hogy ilyet használnék. Úgy érzem, hogy itt a tanulási görbe exponenciálisan meredekebb mint a superpowersnél. Itt tudni kell, hogy mit akarsz különben 2 óra múlva azt veszed észre, hogy nem jó felé megy. Ismerni kell a bmad módszertant. 

# Saját tapasztalatok

- városneveket normalizálta, kisbetűs, spéci karaktereket kivette, erre is gondolt
- teszteket szépen megírta, happy case és hibaágakra is (null), minden fájlra írt tesztet
- túlságosan mély doksikat ír, azokat ember sose fogja olvasni, így nem tudom hogy lehet ráhatás a projektre, ha feature-ökkel kell bővíteni, vagy meg kell érteni a működését
- a kérdéseit batch-ben tette fel, nem egyessével, így ritkábban várt a válaszomra
- a dokumentációkat nagyon sok szakszavat fogalmat tartalmaz. Mivel több különféle személy "zsargonját" használja, ezért bizonyos fogalmak előtt ismeretlenül álltam. Ilyen fajta enterprise tervezésben álltalában a sor vége felé csatlakozok be :) 


# A folyamat

## Indulás
 - bemásoltam a projekt kiírást és a seed fájlt, majd 
```
szeretnék bmad eszközt használni
```
 - ezzel nekilátott az implementációkan, és jöttek a kérdések

```
BMAD-METHOD-nak (bmad-method npm csomag, jelenleg v6.10.0) tűnik, ami illik a harness/bmad branch-hez és a docs/project.md-ben lévő feladathoz. Mielőtt
  telepítem (ez npx bmad-method install-lal sok fájlt hoz létre a repóban és külső csomagot futtat), pontosítanám a részleteket.
  
   User answered Claude's questions:
  ⎿  · Megerősíted, hogy a BMAD-METHOD keretrendszert (npm: bmad-method) szeretnéd telepíteni és használni ebben a repóban, hogy a docs/project.md-ben leírt
     feladatot annak agent-workflow-jával (PM/Architect/Dev/QA personák) dolgozzuk fel a superpowers skillek helyett? → Igen, BMAD-METHOD telepítése
     (Ajánlott)
``` 
	 
	 
## BMAD modulok
```	 
	 Milyen BMAD modulokat telepítsünk? A 'bmm' (BMad Method) adja a tervezési/fejlesztési workflow-t (PM, Architect, Dev, QA ügynökök) — ez valószínűleg elég a REST szolgáltatás megvalósításához.

❯ 1. bmm (Recommended)
     Csak a BMad Method core modul: tervezés + fejlesztés workflow, agilis ügynökök (PM, Architect, Dev, QA).
  2. bmm + bmb
     A fentiek mellett a BMad Builder modul is, ami saját ügynökök/modulok építéséhez kell — ehhez a feladathoz valószínűleg felesleges.
  3. Type something.
  4. Chat about this
  
  
  ● User answered Claude's questions:
  ⎿  · Milyen BMAD modulokat telepítsünk? A 'bmm' (BMad Method) adja a tervezési/fejlesztési workflow-t (PM, Architect, Dev, QA ügynökök) — ez valószínűleg
     elég a REST szolgáltatás megvalósításához. → bmm (Recommended)
     · Milyen nyelven kommunikáljanak az ügynökök, és milyen nyelven készüljenek a dokumentumok (PRD, architektúra stb.)? A projektleírás (docs/project.md)
     magyarul van. → Magyar (Recommended)
     · A meglévő docs/ mappa már tartalmazza a project.md-t és a seed adatot. Ide mentse a BMAD a hosszútávú projekt-tudást (project_knowledge), vagy külön
     _bmad-output mappát hozzon létre a terveknek/sztoriknak? → Alapértelmezett _bmad-output
```	 
	 
	 
	 
## Előállt a csapat :D Mary elemző, John PM, Winston architekt, Sally UX, Amelia dev, Paige tech writer
```	 
Minden a válaszaid szerint áll be: bmm modul, claude-code eszköz (46 skill a .claude/skills-be), kommunikáció és dokumentum nyelv magyar,
  project_knowledge a meglévő docs/ mappára mutat, a tervezési/implementációs artefaktumok pedig az alapértelmezett _bmad-output alá kerülnek.

  Az agent-csapat is létrejött (Mary elemző, John PM, Winston architekt, Sally UX, Amelia dev, Paige tech writer).


  Van még valami háttér/bemenet a docs/project.md-n kívül, amit figyelembe kellene vennem (pl. korlátok, határidő, későbbi bővítési szándék), vagy a
docs/project.md önmagában teljes képet ad?

❯ 1. A project.md teljes (Recommended)
     Nincs további kontextus, a meglévő feladatkiírás a teljes bemenet.
  2. Van még kontextus
     Leírom szövegesen a további hátteret.
  3. Type something.
  4. Chat about this
```  



## PRD-vázlat
  
```  
  ● 📋 Elkészült a PRD-vázlat: _bmad-output/planning-artifacts/prds/prd-ai-agent-harness-2026-07-19/prd.md

  Rövid, a hobby/belsős téthez illő terjedelem (2 funkció, 5 FR, Small-scope Stories záró szakasz). Amit érdemes átnézned:

  - 2 feltételezés [ASSUMPTION]: az idempotens seed pontos mechanizmusa fejlesztői döntés; nincs megnevezett downstream konzumens, önálló technikai
  gyakorlatnak tekintem.
  - 3 nyitott kérdés: idempotencia mechanizmusa, budget/note mezők tényleges felhasználása, "Budapest kerületei" pontos kezelése.
  - Kizárt (Non-Goals): külső geokódolás, LLM-hívás, írási végpontok, auth, pagination.

  Mi legyen a következő lépés — átnézed és jelzed, mit módosítsak, vagy mehetünk tovább a Reviewer Gate-re és lezárjuk (status: final), esetleg egyenesen a
  bmad-create-epics-and-stories-ra ugrunk a Stories szakasz alapján?

✻ Sautéed for 5m 56s

※ recap: We're setting up BMAD for the customer-distance REST API project; I just drafted the PRD from docs/project.md and committed the BMAD install. Next:
  you review the draft PRD and tell me what to change, or say go and I'll finalize it. (disable recaps in /config)
```  
  
  
## Ebben a dolgozatfájlba tettem egy megjegyzést, amit azonnal magára vett   
Ez volt a bejegyzésem:
```  
előállt a prd.md, ami egy nagyon szép specifikáció, kicsit sok szakszóval, eléggé zsargon, rideg.
```     
- Erre meg rátalált és rákérdezett, hogy szépítsen-e rajta :D 
   
```  
   A PRD commitolva. Közben azt is látom, hogy a docs/dolgozat-bmad.md (a te saját jegyzeted, nem érintettem) végén egy megjegyzés van: a prd.md "szép
  specifikáció, de kicsit sok szakszóval, eléggé zsargon, rideg."
```



## Specifikáció kész
```
Elkészült a spec: _bmad-output/implementation-artifacts/spec-customer-distance-rest-api.md (kb. 1570 token, a 1600-as határon belül).

  Összefoglaló:
  - Intent: Scaffold a teljes szolgáltatás az ARCHITECTURE-SPINE.md szerint (Fastify + Prisma 6.19.2 + Postgres 18), réteges felépítéssel, idempotens
  seed-del, tesztelt haversine-nal.
  - I/O mátrix: 10 konkrét szcenárió (idempotencia, seed-módosítás utáni resync, ismeretlen település, ékezet-normalizálás, holtverseny, DTO-alak, 3
  haversine-teszteset).
  - Code Map: 9 fájl (schema, docker-compose, lib/haversine, lib/normalize-city, lib/geocoding-reference, db/client, db/seed, services/customer-distance,
  routes/customers, server, README).
  - 7 végrehajtási feladat, mindegyik FR-re vagy AD-re hivatkozva, logikai egységenkénti (kis) commitokra bontva.

  Mielőtt jóváhagyod, megnyithatod szerkesztésre, vagy kérdezhetsz/módosíttathatsz velem. Használhatod a bmad-advanced-elicitation, bmad-party-mode vagy
  bmad-code-review skilleket is (ideális esetben külön munkamenetben).

  [A] Jóváhagyás | [E] Szerkesztés
  
```
  
## All done  
```
  ● 💻 Kész a teljes implementáció, 9 kis fókuszált commit 812e265 óta:

  1. c582c09 — projekt scaffold + Prisma séma
  2. ccf6694 — haversine + geokódolási referencia (tesztekkel)
  3. 9187b28 — idempotens seed script
  4. 786d8c5 — a két GET végpont
  5. 9a203f8 — README + Postgres MCP bekötés
  6. bf5287d, 2cc7dc4 — spec-adminisztráció
  7. 0fa14db — code-review javítások (32 unit teszt, review_loop_iteration 1)
  8. da78c71 — spec lezárása

  Minden acceptance criteria teljesül: npm test → 32/32 zöld, tsc --noEmit tiszta, mindkét végpont manuálisan is ellenőrizve valós, futó Postgresen
  (count=15, Budapest 0km elöl, Bécs 214km másodikként).

  A spec (_bmad-output/implementation-artifacts/spec-customer-distance-rest-api.md) most már tartalmaz egy Suggested Review Order szakaszt — nem sikerült
  megnyitni VS Code-ban (WSL interop hiba a code CLI-nél ebből a shellből), de a fájl elérhető itt:
  _bmad-output/implementation-artifacts/spec-customer-distance-rest-api.md.
  
```  


## indítás tesztelés

```
A szerver fut a 3000-es porton (http://localhost:3000). Íme a hívási minták valós válaszokkal:

● Bash(echo "### GET /customers/count"
      curl -s -w '\nHTTP %{http_code}\n' localhost:3000/customers/count…)
  ⎿  ### GET /customers/count
     {
       "count": 15
     … +50 lines (ctrl+o to expand)

● A szerver fut, itt vannak a hívási minták:

  1. Ügyfelek darabszáma
  curl -s localhost:3000/customers/count
  {"count":15}

  2. Ügyfelek Budapesttől mért távolság szerint (növekvő)
  curl -s localhost:3000/customers/by-distance
  [
    { "id": 1, "name": "Anna Kovács", "telepules": "Budapest", "lat": 47.4979, "lon": 19.0402, "distanceKm": 0 },
    { "id": 2, "name": "Lena Fischer", "telepules": "Vienna", "lat": 48.2082, "lon": 16.3738, "distanceKm": 214 },
    { "id": 7, "name": "Katarzyna Nowak", "telepules": "Kraków", "lat": 50.0647, "lon": 19.945, "distanceKm": 293 },
    ...
    { "id": 9, "name": "Isabella Silva", "telepules": "Lisbon", "lat": 38.7223, "lon": -9.1393, "distanceKm": 2469.4 }
  ]

  Néhány további hasznos minta:
  # csak a státuszkód
  curl -s -o /dev/null -w '%{http_code}\n' localhost:3000/customers/count

  # szépen formázva (jq-vel)
  curl -s localhost:3000/customers/by-distance | jq '.[0:3]'

  # csak a budapesti (0 km) ügyfelek kiszűrése
  curl -s localhost:3000/customers/by-distance | jq '[.[] | select(.distanceKm == 0)]'

  # ismeretlen koordinátájú ügyfelek (distanceKm: null) — jelenleg nincs ilyen, mert mind a 15 város megtalálható a referenciában
  curl -s localhost:3000/customers/by-distance | jq '[.[] | select(.distanceKm == null)]'

  A szerver háttérben fut (npm run dev, tsx watch — kódváltozásra automatikusan újraindul). Log: /tmp/dev-server.log.
  
```
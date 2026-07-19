# Input Reconciliation — docs/project.md vs prd.md

**Input:** docs/project.md (original feladatkiírás)

**Coverage check:**
- Adatmodell (customers: id, telepules, lat/lon nullable, budget/note opcionális) → §3 Glossary, MVP 6.1, Story-1. Covered.
- Idempotens seed → FR-1. Covered.
- Lokális geokódolási referencia, offline követelmény → FR-1 leírás, §4.1 megjegyzés, §5 Non-Goals. Covered.
- Robusztus település-egyeztetés (ékezet/kis-nagybetű/whitespace, Budapest kerületei) → FR-2. Covered. Kerületek pontos listája nyitott kérdés (§8.3) — szándékos, fejlesztői döntésre bízva.
- Ismeretlen település → lat/lon null, nem crashel, logolva → FR-2 "Következmények". Covered.
- GET /customers/count → FR-3. Covered.
- GET /customers/by-distance (rendezés, kerekítés, budapesti elöl, null a végén, holtverseny name szerint) → FR-4. Covered.
- Haversine unit teszt (Bp-Bécs ~214km, 0km, null) → FR-5. Covered.
- Kis, fókuszált commitok → engineering practice, nem termék-FR; szándékosan nem került a PRD-be, az epics/stories fázisban releváns.
- README a futtatáshoz → MVP 6.1, Story-4. Covered.
- Postgres MCP bekötése → MVP 6.1. Covered.

**Gaps found:** none — a PRD teljes lefedettséggel tükrözi a feladatkiírást termékkövetelmény-szinten. Az egyetlen szándékos kihagyás (commit-higiénia) folyamati elvárás, nem PRD-tartalom.

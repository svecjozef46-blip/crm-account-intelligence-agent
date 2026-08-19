# Account Intelligence Agent (AI Sales Co-Pilot)

## Problém
Obchodníci majú v CRM veľa poznámok, ale nestíhajú sledovať, ktoré účty potrebujú
pozornosť, zabúdajú na follow-up a strácajú čas prípravou na stretnutia.

## Riešenie
Appka je demo prototyp AI agenta, ktorý nad Supabase databázou (accounts, contacts,
deals, notes):
- zobrazuje živý dashboard s KPI dlaždicami, win rate gaugom a interaktívnym kanban
  pohľadom na pipeline (obchody zoskupené podľa štádia),
- nezávisle od modelu si sama dopočíta zoznam rizikových účtov (posledný kontakt
  viac ako 30 dní dozadu, alebo negatívny tón najnovšej poznámky),
- na tlačidlo pri konkrétnom účte vygeneruje AI Brief (zhrnutie histórie + odporúčania)
  alebo návrh follow-up e-mailu,
- na tlačidlo vygeneruje Denný digest - zhrnutie stavu, pipeline podľa štádia,
  zoznam rizikových účtov a odporúčania,
- odpovedá na ĽUBOVOĽNÚ voľnú otázku používateľa o účtoch/obchodoch cez pole
  "Opýtaj sa agenta" (voliteľne aj s grafom),
- pri každom spustení agenta ukazuje v reálnom čase "Agent Activity Log" - presne
  to, ktoré nástroje agent volá a s akým výsledkom, ako dôkaz viackrokovej agentovej
  (tool use) logiky, nie len jedného AI textu.

**Dôležité:** appka beží na 100 % fiktívnych dátach fiktívnej firmy (Meridian
Business Solutions). Je to portfóliové demo, nie produkčný CRM systém pre reálnu firmu.

## Tech stack
Next.js 14 (App Router, TypeScript), Supabase (Postgres + JS klient), oficiálny
Anthropic TypeScript SDK s tool use (`claude-sonnet-4-5`). Čísla, ktoré musia byť
vždy presné (zoznam rizikových účtov, hodnota pipeline podľa štádia, win rate),
appka vždy nezávisle prepočíta priamo z databázy - nikdy sa nespolieha len na
aritmetiku modelu.

## Ako appku spustiť

### 1. Nainštaluj závislosti
```
npm install
```

### 2. Priprav .env
Skopíruj `.env.example` ako `.env` a vyplň tri hodnoty:
```
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
ANTHROPIC_API_KEY=...
```

### 3. Priprav dáta v Supabase
V Supabase SQL Editore spusti `create_tables.sql` (priložený v balíčku s dátami) a
cez Table Editor naimportuj priložené CSV súbory (accounts.csv, contacts.csv,
deals.csv, notes.csv) do zhodne pomenovaných tabuliek.

### 4. Spusti appku lokálne
```
npm run dev
```
Appka pobeží na http://localhost:3000

### 5. Nasadenie naživo (bez terminálu)
Na vercel.com: "Add New" → "Project" → vyber tento GitHub repozitár → v "Environment
Variables" vlož rovnaké tri hodnoty ako do `.env` → "Deploy".

## Ako appku neskôr upravovať
Popíš v chate s Claude (Kariéra a CV projekt), čo chceš zmeniť, dostaneš späť
upravené súbory, tie nahradíš v priečinku a v GitHub Desktop klikneš "Commit to
main" → "Push origin". Vercel appku po pushnutí zmien automaticky prenasadí.

## Štruktúra projektu
```
src/lib/         - Supabase klient, definície nástrojov (tools), agentová slučka (tool use)
src/app/api/     - API routes (dátové aj agentové, streamované ako NDJSON)
src/app/         - stránky (dashboard, zoznam účtov, detail účtu)
src/components/  - Activity Log panel, kanban pipeline, radiálny gauge, "Opýtaj sa agenta"
```

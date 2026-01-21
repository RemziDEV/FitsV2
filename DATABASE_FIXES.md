# Database Fixes - Post Sync & Reports

## Problemer der er løst

### 1. Post Sync Problemer
**Problem:** Når brugeren logger ind på en ny konto, var der kun 1 post gemt, selvom flere posts var blevet oprettet.

**Årsag:** 
- Synkroniseringslogikken overskrev lokale posts forkert
- Posts blev synkroniseret asynkront uden retry-logik
- Hvis sync fejlede, blev posts ikke gemt i Supabase

**Løsning:**
- Forbedret `syncPostsFromSupabase()` til at bevare ALLE lokale posts først
- Tilføjet retry-logik med eksponentiel backoff
- Synkroniserer lokale posts til Supabase FØR synkronisering fra Supabase
- Forbedret merge-strategi der prioriterer lokale posts
- Tilføjet bedre fejlhåndtering og logging

### 2. Post Creation Sync
**Problem:** Posts blev ikke altid synkroniseret til Supabase når de blev oprettet.

**Løsning:**
- Forbedret `addPost()` med retry-logik (3 forsøg)
- Sikrer at brugeren eksisterer i Supabase før post sync
- Bedre fejlhåndtering med eksplicit fejlbeskeder
- Posts gemmes lokalt først, derefter synkroniseres til Supabase

### 3. Post Updates & Deletes
**Problem:** Opdateringer og sletninger blev ikke synkroniseret til Supabase.

**Løsning:**
- `updatePost()` synkroniserer nu opdateringer til Supabase
- `deletePost()` sletter nu også fra Supabase
- Begge funktioner fejler gracefully hvis Supabase sync fejler

### 4. Reports for App Store Compliance
**Problem:** Rapporter blev kun gemt lokalt, hvilket ikke er nok for App Store godkendelse.

**Løsning:**
- Oprettet `reports` tabel i Supabase (se `SUPABASE_ADD_REPORTS_TABLE.sql`)
- `reportPost()` synkroniserer nu rapporter til Supabase
- Tabel indeholder alle nødvendige felter for moderation

## Ændringer i kode

### `lib/database.ts`

1. **`syncPostsFromSupabase()`** - Komplet omskrivning:
   - Synkroniserer lokale posts til Supabase først
   - Bevarer alle lokale posts under merge
   - Bedre fejlhåndtering og retry-logik
   - Logging for debugging

2. **`addPost()`** - Forbedret sync:
   - Retry-logik med 3 forsøg
   - Sikrer bruger eksisterer først
   - Bedre fejlhåndtering

3. **`syncPostToSupabase()`** - Forbedret:
   - Bedre fejlhåndtering
   - Eksplicit fejlbeskeder
   - Sikrer bruger eksisterer før sync

4. **`updatePost()`** - Tilføjet sync:
   - Synkroniserer opdateringer til Supabase

5. **`deletePost()`** - Tilføjet sync:
   - Sletter også fra Supabase

6. **`reportPost()`** - Tilføjet Supabase sync:
   - Gemmer lokalt OG i Supabase
   - Kritisk for App Store compliance

## Nye filer

### `SUPABASE_ADD_REPORTS_TABLE.sql`
SQL script til at oprette `reports` tabellen i Supabase med:
- Alle nødvendige felter
- Indexes for performance
- Row Level Security policies
- Triggers for `updated_at`

## Næste skridt

1. **Kør SQL scripts i Supabase:**
   ```sql
   -- 1. Opret reports tabel
   -- Kør filen SUPABASE_ADD_REPORTS_TABLE.sql i Supabase SQL Editor
   
   -- 2. Fix RLS for outfit_items (KRITISK - fixer sync fejl)
   -- Kør filen SUPABASE_FIX_OUTFIT_ITEMS_RLS.sql i Supabase SQL Editor
   ```

2. **Test synkronisering:**
   - Opret flere posts med items
   - Verificer at items synkroniseres uden fejl
   - Log ud og log ind igen
   - Verificer at alle posts er der

3. **Test rapporter:**
   - Rapporter en post
   - Verificer at rapporten er i Supabase

## RLS (Row Level Security) Fix

**Problem:** `outfit_items` tabellen havde RLS aktiveret uden policies, hvilket forhindrede inserts.

**Løsning:** Kør `SUPABASE_FIX_OUTFIT_ITEMS_RLS.sql` for at oprette korrekte RLS policies.

Se `DATABASE_RLS_FIX.md` for detaljer.

## Vigtige noter

- **Lokale posts er altid bevaret** - Synkronisering fejler gracefully
- **Posts gemmes lokalt først** - App virker selv hvis Supabase er nede
- **Retry-logik** - Automatiske retry ved fejl
- **Bedre logging** - Nemmere debugging

## Fejlfinding

Hvis posts stadig forsvinder:

1. Tjek console logs for sync fejl
2. Verificer at brugeren eksisterer i Supabase
3. Tjek Supabase logs for fejl
4. Verificer at `reports` tabellen er oprettet

## Performance

- Synkronisering sker i baggrunden
- Lokale posts vises med det samme
- Supabase sync blokerer ikke UI
- Retry-logik med eksponentiel backoff

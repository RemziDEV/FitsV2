# RLS (Row Level Security) Fixes

## Problem
Row Level Security (RLS) er aktiveret på tabellerne, men der mangler policies der tillader inserts/updates. Dette forårsager fejl når appen prøver at synkronisere data til Supabase.

## Fejl
```
ERROR Supabase items sync error: {"code": "42501", "message": "new row violates row-level security policy (USING expression) for table \"outfit_items\""}
```

## Løsning

### 1. Fix outfit_items RLS
Kør filen `SUPABASE_FIX_OUTFIT_ITEMS_RLS.sql` i Supabase SQL Editor.

Dette vil:
- Aktivere RLS på `outfit_items` tabellen
- Oprette en policy der tillader alle operationer (insert, update, delete, select)
- For production kan du begrænse dette baseret på post ownership

### 2. Reports tabel
`SUPABASE_ADD_REPORTS_TABLE.sql` er allerede opdateret med korrekt RLS policy.

## Hvordan man kører fixes

1. Åbn Supabase Dashboard
2. Gå til SQL Editor
3. Kør `SUPABASE_FIX_OUTFIT_ITEMS_RLS.sql`
4. Verificer at policies er oprettet

## Verificering

Efter at have kørt SQL scriptet, kan du verificere policies med:

```sql
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename IN ('outfit_items', 'reports');
```

## Sikkerhed

**Vigtigt:** Den nuværende løsning tillader alle operationer for at appen kan fungere. For production bør du:

1. **Begræns outfit_items** baseret på post ownership
2. **Begræns reports** så brugere kun kan se deres egne rapporter
3. **Tilføj admin roller** for moderation

Se kommentarer i SQL filerne for eksempler på mere restriktive policies.

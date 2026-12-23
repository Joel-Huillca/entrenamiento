-- Revision de la base. Se pega en el editor de SQL del panel de Supabase y
-- devuelve una lista de problemas. Si no devuelve filas, esta todo en orden.
-- Hecho para volver a correrlo cada vez que se toque la base, porque estas
-- cosas no se ven desde el codigo del cliente: hay que preguntarle al
-- servidor.

with
-- una tabla sin RLS esta abierta a quien tenga la clave publica, que esta a
-- la vista en cualquier navegador
sin_rls as (
  select 'GRAVE' as nivel, 'tabla sin RLS: '||relname as problema
  from pg_class where relnamespace='public'::regnamespace and relkind='r' and not relrowsecurity
),
-- una tabla con RLS y sin reglas no deja hacer nada: suele ser un olvido
sin_reglas as (
  select 'revisar', 'tabla con RLS y sin ninguna regla: '||c.relname
  from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r' and c.relrowsecurity
    and not exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename=c.relname)
),
-- una regla de escritura que no mire auth.uid() deja escribir en filas ajenas
escritura_floja as (
  select 'GRAVE', 'regla de escritura sin dueno: '||tablename||' / '||policyname
  from pg_policies
  where schemaname='public' and cmd in ('INSERT','UPDATE','ALL')
    and coalesce(with_check,qual,'') not like '%auth.uid()%'
),
-- auth.uid() sin envolver se recalcula por cada fila revisada.
-- Postgres guarda la version envuelta como "( SELECT auth.uid() AS uid)", asi
-- que no sirve mirar el caracter de antes: hay que contar. Si aparece mas
-- veces suelta que precedida de select, alguna quedo sin envolver.
uid_por_fila as (
  select 'lento', 'auth.uid() sin envolver en select: '||tablename||' / '||policyname
  from (
    select tablename, policyname,
           lower(coalesce(qual,'')||' '||coalesce(with_check,'')) as txt
    from pg_policies where schemaname='public'
  ) t
  where (length(txt) - length(replace(txt,'auth.uid()','')))/10
      > (length(txt) - length(replace(txt,'select auth.uid()','')))/17
),
-- dos indices identicos duplican el costo de cada escritura
indices_repetidos as (
  select 'lento', 'indices identicos en '||tablename||': '||string_agg(indexname,' y ')
  from (
    select tablename, indexname,
           regexp_replace(indexdef,'^CREATE (UNIQUE )?INDEX \S+ ','') as forma
    from pg_indexes where schemaname='public'
  ) t group by tablename, forma having count(*)>1
),
-- una llave foranea sin indice obliga a recorrer la tabla entera al borrar
fk_sin_indice as (
  select 'lento', 'llave foranea sin indice: '||c.conrelid::regclass::text||' / '||c.conname
  from pg_constraint c
  where c.connamespace='public'::regnamespace and c.contype='f'
    and not exists (
      select 1 from pg_index i
      where i.indrelid=c.conrelid and (i.indkey::smallint[])[0:array_length(c.conkey,1)-1] @> c.conkey
    )
)
select * from sin_rls
union all select * from sin_reglas
union all select * from escritura_floja
union all select * from uid_por_fila
union all select * from indices_repetidos
union all select * from fk_sin_indice
order by 1, 2;

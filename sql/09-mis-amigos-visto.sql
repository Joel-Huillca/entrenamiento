-- mis_amigos pasa a devolver cuando se actualizo por ultima vez cada perfil.
--
-- Por que: un cero de un amigo se lee como "no ha entrenado", cuando muchas
-- veces es "no ha abierto la app". No es lo mismo y es injusto con el otro.
-- Con esta fecha la pantalla puede decir "hace 3 dias" en vez de un aviso
-- generico para todos.
--
-- Aplicado el 2026-12-24. La pantalla de amigos todavia no la usa: la base
-- queda lista y el cambio de interfaz queda en espera.
--
-- No se puede usar CREATE OR REPLACE: cambia el tipo de retorno, y Postgres
-- exige borrar y crear.

drop function if exists public.mis_amigos();

create function public.mis_amigos()
returns table(id uuid, nombre text, foto text, estado text, dir text,
              racha integer, dias30 integer, visto timestamptz)
language plpgsql
security definer
set search_path to 'public'
as $function$
declare yo uuid := auth.uid();
begin
  if yo is null then return; end if;
  return query
  with pares as (
    select (case when a.usuario = yo then a.amigo else a.usuario end) as otro,
           a.estado as est,
           (case when a.usuario = yo then 'mia' else 'suya' end)::text as sentido
    from public.amigos a
    where (a.usuario = yo or a.amigo = yo) and a.estado <> 'bloqueado'
  ),
  uno as (
    select distinct on (pares.otro) pares.otro, pares.est, pares.sentido
    from pares
    order by pares.otro, (pares.est='aceptado') desc, pares.sentido
  )
  select p.id,
         coalesce(p.nombre,'Alguien')::text,
         p.foto,
         u.est,
         u.sentido,
         (case when u.est='aceptado' and coalesce(p.publico,true)
               then public.racha(p.id) else 0 end)::int,
         (case when u.est='aceptado' and coalesce(p.publico,true)
               then (select count(*)::int from public.dias d
                     where d.usuario = p.id and d.fecha >= current_date - 29)
               else 0 end)::int,
         -- solo de amigos aceptados: a quien todavia no lo es no se le dice
         -- ni cuando abrio la app por ultima vez
         (case when u.est='aceptado' then p.actualizado else null end)
  from uno u
  join public.perfiles p on p.id = u.otro
  order by (u.est='aceptado') desc, 2;
end $function$;

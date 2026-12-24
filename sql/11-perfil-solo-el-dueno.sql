-- Tu peso y tu estatura dejan de ser legibles por tus amigos.
-- Aplicado el 2026-12-24.
--
-- QUE PASABA: perfil_leer decia "(id = auth.uid()) OR (publico AND
-- es_amigo(id))". RLS es por FILA, no por columna, asi que un amigo aceptado
-- que consultara el API directo se llevaba la fila entera: peso, estatura,
-- anio de nacimiento, objetivo y dieta. La app nunca muestra eso de nadie,
-- pero la base lo permitia. En una app de salud eso importa.
--
-- QUE NECESITA DE VERDAD: la app solo lee su PROPIO perfil (id=eq.<uid>).
-- Lo de los amigos llega por mis_amigos(), que es SECURITY DEFINER y devuelve
-- nombre, foto, racha y dias: ni una medida del cuerpo.
--
-- EL DETALLE QUE CASI SE ME PASA: dias_leer preguntaba por perfiles con un
-- EXISTS normal, y un EXISTS normal SI respeta el RLS de la tabla que mira. Al
-- cerrar perfiles, los amigos habrian dejado de ver los dias del otro y el
-- podio se habria quedado vacio sin que nadie entendiera por que. Por eso esa
-- pregunta pasa a una funcion SECURITY DEFINER, igual que es_amigo.

create or replace function public.es_publico(de uuid)
returns boolean
language sql
stable security definer
set search_path to 'public'
as $$
  select coalesce((select publico from public.perfiles where id = de), false);
$$;

revoke execute on function public.es_publico(uuid) from public;

drop policy if exists dias_leer on public.dias;
create policy dias_leer on public.dias for select
  using (
    usuario = (select auth.uid())
    or (public.es_amigo(usuario) and public.es_publico(usuario))
  );

drop policy if exists perfil_leer on public.perfiles;
create policy perfil_leer on public.perfiles for select
  using (id = (select auth.uid()));

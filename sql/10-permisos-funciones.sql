-- Cierra las funciones a quien no ha entrado. Aplicado el 2026-12-24.
--
-- QUE PASABA: el revisor de Supabase avisaba que las 11 funciones SECURITY
-- DEFINER las podia ejecutar el rol 'anon', o sea cualquiera sin cuenta.
--
-- NO ERA UN AGUJERO: las lei una por una. Todas preguntan auth.uid() y
-- devuelven vacio sin sesion, y racha() ademas exige ser el dueno o amigo
-- aceptado. Pero una funcion que no sirve de nada sin sesion tampoco tiene por
-- que estar publicada: menos superficie, menos que revisar manana.
--
-- LA TRAMPA: quitarle el permiso a 'anon' no hace nada. Postgres concede
-- EXECUTE a PUBLIC al crear una funcion, y anon lo hereda de ahi. En la lista
-- de permisos se ve como "=X/postgres", sin nombre de rol delante. Hay que
-- quitarselo a PUBLIC.
--
-- Para verlo:
--   select proname, array_to_string(proacl,' | ') from pg_proc p
--   join pg_namespace n on n.oid=p.pronamespace where n.nspname='public';

revoke execute on function public.borrar_mis_datos()             from public;
revoke execute on function public.es_amigo(uuid)                 from public;
revoke execute on function public.mi_codigo()                    from public;
revoke execute on function public.mis_amigos()                   from public;
revoke execute on function public.nuevo_usuario()                from public;
revoke execute on function public.pedir_amigo(text)              from public;
revoke execute on function public.quitar_amigo(uuid)             from public;
revoke execute on function public.racha(uuid)                    from public;
revoke execute on function public.responder_amigo(uuid, boolean) from public;
revoke execute on function public.rls_auto_enable()              from public;
revoke execute on function public.ver_mi_racha(boolean)          from public;

-- Los seis que la app si llama desde el navegador, explicitos: asi no dependen
-- de un permiso heredado que manana alguien cambie sin darse cuenta.
grant execute on function public.borrar_mis_datos()             to authenticated;
grant execute on function public.mi_codigo()                    to authenticated;
grant execute on function public.mis_amigos()                   to authenticated;
grant execute on function public.pedir_amigo(text)              to authenticated;
grant execute on function public.quitar_amigo(uuid)             to authenticated;
grant execute on function public.responder_amigo(uuid, boolean) to authenticated;

-- QUEDA ABIERTO A PROPOSITO: el revisor sigue avisando que 'authenticated'
-- puede ejecutar nueve de ellas. Tiene que poder: son el API de la app. Cada
-- una filtra por auth.uid(), asi que entrar con cuenta no deja ver lo ajeno.
-- Es un aviso aceptado, no un pendiente.

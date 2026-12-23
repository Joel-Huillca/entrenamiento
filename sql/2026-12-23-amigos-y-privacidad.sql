-- Aplicado el 23 de diciembre de 2026 contra el proyecto mnhygtipqbvkjzmgwksz.
-- Sale de revisar la base contra el servidor por primera vez; hasta ahora las
-- reglas solo se conocian leyendo el codigo del cliente, o sea desde fuera.

-- ============================================================
-- 1. AMIGOS: cerrar la escritura directa a la tabla
-- ============================================================
-- Las funciones pedir_amigo y responder_amigo comprueban todo lo que hay que
-- comprobar: que el codigo exista, que no seas tu mismo, que no estes
-- bloqueado, y que la solicitud te la hayan hecho a ti de verdad.
-- Pero la tabla tambien estaba abierta por la API, y ahi la regla solo pedia
-- que "usuario" fuera quien escribe. Nada impedia saltarse las funciones y
-- escribir directo una fila "yo soy amigo de este, estado aceptado" con el
-- identificador de cualquier persona. Con esa fila, es_amigo devuelve
-- verdadero y se pueden leer los dias de entrenamiento de esa persona.
-- Las funciones corren como dueno de las tablas, asi que no pasan por estas
-- reglas y siguen funcionando igual. El cliente ya usaba solo las funciones.
drop policy if exists "amigos_pedir" on public.amigos;
drop policy if exists "amigos_responder" on public.amigos;

-- ============================================================
-- 2. DIAS: respetar el interruptor de perfil publico
-- ============================================================
-- Para leer un perfil se exigia que fuera publico, pero para leer los dias de
-- entrenamiento bastaba con ser amigo. O sea que ponerse en privado no
-- escondia los dias, que es justo lo que la persona creia estar escondiendo.
drop policy if exists "dias_leer" on public.dias;
create policy "dias_leer" on public.dias for select
  using (
    usuario = (select auth.uid())
    or (
      es_amigo(usuario)
      and exists (select 1 from public.perfiles p where p.id = dias.usuario and p.publico)
    )
  );

-- ============================================================
-- 3. Velocidad
-- ============================================================
-- Indice duplicado: series_uniq y series_usuario_fecha_ejercicio_key eran el
-- mismo indice unico. Cada serie marcada se escribia dos veces para nada. Se
-- queda el de la restriccion, que es el que usan los upsert del cliente.
drop index if exists public.series_uniq;

-- auth.uid() se llamaba UNA VEZ POR FILA revisada en las 16 reglas. Envuelta
-- en un select, Postgres la calcula una sola vez por consulta. Con pocas
-- filas da igual; con meses de historial, no.
alter policy "agua_todo"       on public.agua       using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
alter policy "comida_todo"     on public.comida     using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
alter policy "ejercicios_todo" on public.ejercicios using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
alter policy "pesos_todo"      on public.pesos      using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
alter policy "series_todo"     on public.series     using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
alter policy "sueno_todo"      on public.sueno      using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
alter policy "amigos_leer"     on public.amigos     using ((usuario = (select auth.uid())) or (amigo = (select auth.uid())));
alter policy "amigos_borrar"   on public.amigos     using ((usuario = (select auth.uid())) or (amigo = (select auth.uid())));
alter policy "dias_borrar"     on public.dias       using (usuario = (select auth.uid()));
alter policy "dias_cambiar"    on public.dias       using (usuario = (select auth.uid()));
alter policy "dias_escribir"   on public.dias       with check (usuario = (select auth.uid()));
alter policy "perfil_borrar"   on public.perfiles   using (id = (select auth.uid()));
alter policy "perfil_cambiar"  on public.perfiles   using (id = (select auth.uid()));
alter policy "perfil_escribir" on public.perfiles   with check (id = (select auth.uid()));
alter policy "perfil_leer"     on public.perfiles   using ((id = (select auth.uid())) or (publico and es_amigo(id)));

-- La clave primaria de amigos es (usuario, amigo): buscar por usuario va por
-- indice, buscar por amigo recorria la tabla entera. Y la mitad de las
-- consultas de amistades preguntan justamente por amigo.
create index if not exists amigos_amigo on public.amigos (amigo);

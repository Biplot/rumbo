-- ============================================================
-- Rumbo · Ajuste de permisos de funciones (revisión de seguridad, diciembre 2026).
-- Pegar completo en Supabase → SQL Editor → Run. Se puede correr más de una vez.
--
-- 1) Las funciones de los triggers (y la del trigger de eventos rls_auto_enable) quedaban ejecutables
--    para anon y authenticated por los permisos por defecto de Supabase. Desde la API no se pueden
--    ejecutar («trigger functions can only be called as triggers»), pero el asesor de Supabase las marca.
--    Postgres no revisa EXECUTE cuando se dispara un trigger: siguen funcionando igual.
-- 2) rumbo_bidon_recalcular y rumbo_objetivo_recalcular son internas: las llaman bidon_aportar,
--    objetivo_aportar, etc. (que son del dueño). agua.sql y objetivos.sql ya les quitaban anon, pero
--    el permiso por defecto de authenticated seguía: cualquiera con sesión podía recalcular un bidón
--    o un objetivo ajeno si conocía su id (y elegir la fecha en que se llenó). La app no las llama.
-- 3) Las funciones simples (validaciones y fechas) quedan con search_path fijo.
-- ============================================================

BEGIN;

REVOKE ALL ON FUNCTION
  public.respaldos_limpiar(), public.rls_auto_enable(),
  public.rumbo_bidon_al_bloquear(), public.rumbo_bidon_vacio(),
  public.rumbo_conjunto_al_bloquear(), public.rumbo_conjunto_descansos_salir(), public.rumbo_conjunto_vacio(),
  public.rumbo_lectura_al_bloquear(), public.rumbo_lectura_vacia(),
  public.rumbo_lista_al_bloquear(), public.rumbo_lista_vacia(),
  public.rumbo_objetivo_al_bloquear(), public.rumbo_objetivo_vacio(),
  public.rumbo_plan_al_bloquear()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.rumbo_bidon_recalcular(uuid, date), public.rumbo_objetivo_recalcular(uuid, date)
FROM PUBLIC, anon, authenticated;

ALTER FUNCTION public.rumbo_codigo_amigo() SET search_path = public;
ALTER FUNCTION public.rumbo_hoy(date) SET search_path = public;
ALTER FUNCTION public.rumbo_lunes(date) SET search_path = public;
ALTER FUNCTION public.rumbo_plan_fecha_ok(date, date) SET search_path = public;
ALTER FUNCTION public.rumbo_conjunto_validar(text, text, jsonb) SET search_path = public;
ALTER FUNCTION public.rumbo_lista_validar(text, text) SET search_path = public;
ALTER FUNCTION public.rumbo_objetivo_validar(text, text, numeric) SET search_path = public;
ALTER FUNCTION public.rumbo_plan_validar(text, text, text, text, text) SET search_path = public;
ALTER FUNCTION public.foco_sala_viva(public.foco_salas) SET search_path = public;

COMMIT;

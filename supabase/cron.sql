-- Nuestro décimo — calendario de comprobación de resultados.
-- Requiere schema.sql y la función Edge nd-resultados desplegada (sin verificación
-- de JWT: se protege con la cabecera x-nd-cron).
--
-- Antes de ejecutarlo, guarda en Vault la URL de la función y el secreto compartido
-- (el mismo valor que el secreto ND_CRON_SECRET de la función):
--   select vault.create_secret('https://<ref>.supabase.co/functions/v1/nd-resultados', 'nd_funcion_url');
--   select vault.create_secret('<secreto largo>', 'nd_cron_secret');

create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.nd_lanzar() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'nd_funcion_url'),
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-nd-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'nd_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
end $$;
revoke all on function public.nd_lanzar() from public, anon, authenticated;

-- Horas en UTC (Madrid = UTC+1 en diciembre). Cada año igual: no hay que tocarlo.
select cron.schedule('nd-sorteo',    '* 8-14 22 12 *',    'select public.nd_lanzar()');  -- 22/12, 09:00-15:59 Madrid: cada minuto
select cron.schedule('nd-tarde',     '*/10 15-22 22 12 *', 'select public.nd_lanzar()'); -- 22/12 por la tarde: cada 10 min
select cron.schedule('nd-diciembre', '7 * 23-31 12 *',    'select public.nd_lanzar()');  -- lista oficial: cada hora hasta fin de año
select cron.schedule('nd-plazos',    '5 9 * 1-3 *',       'select public.nd_lanzar()');  -- ene-mar: recordatorios de cobro a diario
select cron.schedule('nd-purga',     '5 9 1-10 4 *',      'select public.nd_lanzar()');  -- primeros días de abril: borra las fotos caducadas

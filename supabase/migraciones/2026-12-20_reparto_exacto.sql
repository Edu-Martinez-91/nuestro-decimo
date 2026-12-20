-- Reparto exacto: la parte de cada uno pasa a ser una fracción (reparto_num / reparto_den)
-- en vez de céntimos, para que 1/3 sea exactamente un tercio. Después de esto, volver a
-- ejecutar schema.sql (sus funciones ya usan las columnas nuevas).
alter table public.nd_decimos add column if not exists reparto_den int not null default 2000 check (reparto_den between 1 and 100000);
alter table public.nd_participantes add column if not exists reparto_num int not null default 0 check (reparto_num >= 0);
-- Lo existente estaba en céntimos: el denominador es lo jugado y el numerador, el importe.
update public.nd_decimos set reparto_den = jugado_cent;
update public.nd_participantes p set reparto_num = p.importe_cent;

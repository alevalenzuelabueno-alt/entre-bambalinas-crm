-- RLS: lectura pública (datos 100% inventados), escritura bloqueada salvo guardar segmentos
do $$
declare t text;
begin
  foreach t in array array['src_casting','src_asistencia','src_entradas','src_equipo','persona','persona_fuente_link',
                           'revision_pendiente','interaccion','participacion','espacio','reserva_espacio','segmento'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists lectura_publica on %I', t);
    execute format('create policy lectura_publica on %I for select to anon, authenticated using (true)', t);
  end loop;
end $$;
drop policy if exists guardar_segmentos on segmento;
create policy guardar_segmentos on segmento for insert to anon, authenticated with check (true);
alter view persona_metricas set (security_invoker = on);

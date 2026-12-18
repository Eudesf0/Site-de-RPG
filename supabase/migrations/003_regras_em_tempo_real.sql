-- =====================================================================
-- 003 — Regras da campanha em tempo real
--
-- COMO RODAR: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Precisa da 002. Pode rodar de novo sem quebrar.
--
-- ESTUDO APLICADO: quando o MESTRE muda as regras (classes liberadas,
-- nomes, itens próprios), os jogadores com a campanha aberta recebem a
-- mudança na hora. Só o mestre consegue mudar — a regra "campanha:
-- mestre edita" (migração 002) continua valendo; aqui só ligamos o aviso.
-- =====================================================================
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'campanhas') then
    alter publication supabase_realtime add table public.campanhas;
  end if;
end $$;

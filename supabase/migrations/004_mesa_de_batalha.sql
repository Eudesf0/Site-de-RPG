-- =====================================================================
-- 004 — Mesa de Batalha (etapa 3.1): mapas com grade
--
-- COMO RODAR: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Precisa da 002. Pode rodar de novo sem quebrar.
--
-- ESTUDO APLICADO — o desenho:
--   campanhas 1 ──< mapas
-- Cada mapa é uma IMAGEM (por enquanto, um link https) com uma GRADE
-- por cima. A grade é guardada em "pixels da imagem": tamanho do
-- quadrado e deslocamento (para encaixar na grade que já vem desenhada
-- em muitos mapas prontos).
--
-- Segurança (RLS):
--   • Só o MESTRE cria, muda e apaga mapas.
--   • O mestre vê todos (pode preparar mapas escondidos).
--   • O jogador só vê o mapa que está NA MESA (ativo = true).
-- Só pode haver um mapa na mesa por campanha (índice único parcial).
-- =====================================================================

create table if not exists public.mapas (
  id                  uuid primary key default gen_random_uuid(),
  campanha_id         uuid not null references public.campanhas (id) on delete cascade,
  nome                text not null default 'Mapa' check (char_length(nome) between 1 and 80),
  -- Só links https (o site é https; http seria bloqueado pelo navegador)
  imagem_url          text not null check (imagem_url ~ '^https://' and char_length(imagem_url) <= 2000),
  grade_tamanho       real not null default 70 check (grade_tamanho between 8 and 600),   -- px da imagem por quadrado
  grade_x             real not null default 0 check (grade_x between -600 and 600),       -- deslocamento da grade
  grade_y             real not null default 0 check (grade_y between -600 and 600),
  metros_por_quadrado real not null default 1.5 check (metros_por_quadrado > 0 and metros_por_quadrado <= 100),
  grade_visivel       boolean not null default true,
  ativo               boolean not null default false,
  criado_em           timestamptz not null default now(),
  atualizada_em       timestamptz not null default now()
);
create index if not exists mapas_campanha_idx on public.mapas (campanha_id);
create unique index if not exists mapas_um_na_mesa on public.mapas (campanha_id) where ativo;

drop trigger if exists carimbo_mapa on public.mapas;
create trigger carimbo_mapa before update on public.mapas
  for each row execute function public.carimbar_atualizacao();

-- O mapa não pode "mudar de campanha" depois de criado
create or replace function public.mapa_fica_na_campanha() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.campanha_id <> old.campanha_id then raise exception 'O mapa não pode mudar de campanha.'; end if;
  return new;
end;
$$;
drop trigger if exists mapa_fixo on public.mapas;
create trigger mapa_fixo before update on public.mapas
  for each row execute function public.mapa_fica_na_campanha();

-- Pôr um mapa na mesa tira o anterior (numa transação só, sem brigar com o índice único)
create or replace function public.por_mapa_na_mesa(mapa uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  select campanha_id into c from public.mapas where id = mapa;
  if c is null or not public.eh_mestre(c) then raise exception 'Só o mestre põe mapas na mesa.'; end if;
  update public.mapas set ativo = false where campanha_id = c and ativo and id <> mapa;
  update public.mapas set ativo = true where id = mapa;
end;
$$;
revoke all on function public.por_mapa_na_mesa(uuid) from public;
grant execute on function public.por_mapa_na_mesa(uuid) to authenticated;

alter table public.mapas enable row level security;
drop policy if exists "mapa: mestre ve todos, jogador ve o da mesa" on public.mapas;
create policy "mapa: mestre ve todos, jogador ve o da mesa" on public.mapas for select to authenticated
  using (public.eh_mestre(campanha_id) or (ativo and public.eh_membro(campanha_id)));
drop policy if exists "mapa: mestre cria" on public.mapas;
create policy "mapa: mestre cria" on public.mapas for insert to authenticated
  with check (public.eh_mestre(campanha_id));
drop policy if exists "mapa: mestre edita" on public.mapas;
create policy "mapa: mestre edita" on public.mapas for update to authenticated
  using (public.eh_mestre(campanha_id)) with check (public.eh_mestre(campanha_id));
drop policy if exists "mapa: mestre apaga" on public.mapas;
create policy "mapa: mestre apaga" on public.mapas for delete to authenticated
  using (public.eh_mestre(campanha_id));
grant select, insert, update, delete on public.mapas to authenticated;

-- Tempo real: a mesa de todos muda quando o mestre troca o mapa ou a grade
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mapas') then
    alter publication supabase_realtime add table public.mapas;
  end if;
end $$;

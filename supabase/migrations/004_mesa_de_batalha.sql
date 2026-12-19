-- =====================================================================
-- 004 — Mesa de Batalha (etapa 3.1): mapas com grade
--
-- COMO RODAR: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Precisa da 002. Pode rodar de novo sem quebrar.
--
-- ESTUDO APLICADO — o desenho:
--   campanhas 1 ──< mapas
-- Cada mapa é uma IMAGEM JPEG enviada pelo mestre com uma GRADE por cima.
-- A grade é guardada em "pixels da imagem": tamanho do quadrado e
-- deslocamento (para encaixar na grade que já vem desenhada em muitos
-- mapas prontos).
--
-- A imagem fica no STORAGE do Supabase (o "armazém de arquivos"), num
-- balde (bucket) PRIVADO chamado "mapas", em  <campanha>/<mapa>.jpg.
-- Regras do arquivo: só JPEG, até 3 MB, de 900×700 até 1920×1080
-- (Full HD), deitado ou em pé — o site reduz imagens maiores antes de
-- enviar; o banco confere o tamanho de novo.
--
-- Segurança (RLS):
--   • Só o MESTRE cria, muda e apaga mapas.
--   • O mestre vê todos (pode preparar mapas escondidos).
--   • O jogador só vê o mapa que está NA MESA (ativo = true) — e só
--     consegue baixar a IMAGEM desse mapa (regra no Storage, abaixo).
-- Só pode haver um mapa na mesa por campanha (índice único parcial).
-- =====================================================================

create table if not exists public.mapas (
  id                  uuid primary key default gen_random_uuid(),
  campanha_id         uuid not null references public.campanhas (id) on delete cascade,
  nome                text not null default 'Mapa' check (char_length(nome) between 1 and 80),
  -- Caminho do arquivo no Storage: <campanha>/<mapa>.jpg (sempre dentro da pasta da PRÓPRIA campanha)
  imagem_path         text not null unique check (
                        imagem_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
                        and split_part(imagem_path, '/', 1) = campanha_id::text),
  largura             integer not null,
  altura              integer not null,
  grade_tamanho       real not null default 70 check (grade_tamanho between 8 and 600),   -- px da imagem por quadrado
  grade_x             real not null default 0 check (grade_x between -600 and 600),       -- deslocamento da grade
  grade_y             real not null default 0 check (grade_y between -600 and 600),
  metros_por_quadrado real not null default 1.5 check (metros_por_quadrado > 0 and metros_por_quadrado <= 100),
  grade_visivel       boolean not null default true,
  ativo               boolean not null default false,
  criado_em           timestamptz not null default now(),
  atualizada_em       timestamptz not null default now(),
  -- de 900×700 até Full HD, deitado ou em pé
  check (greatest(largura, altura) between 900 and 1920 and least(largura, altura) between 700 and 1080)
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

-- ---------------------------------------------------------------------
-- Storage: o balde "mapas" (privado) e quem pode fazer o quê nele
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mapas', 'mapas', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

-- De qual campanha é a pasta? ("<campanha>/<mapa>.jpg" → campanha). Nulo se o nome for estranho.
create or replace function public.campanha_da_pasta(nome text) returns uuid
language sql immutable set search_path = '' as $$
  select case when nome ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/' then split_part(nome, '/', 1)::uuid end;
$$;
grant execute on function public.campanha_da_pasta(text) to authenticated;

drop policy if exists "mapas: mestre envia" on storage.objects;
create policy "mapas: mestre envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'mapas' and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$' and public.eh_mestre(public.campanha_da_pasta(name)));
drop policy if exists "mapas: mestre ve tudo, jogador so a imagem da mesa" on storage.objects;
create policy "mapas: mestre ve tudo, jogador so a imagem da mesa" on storage.objects for select to authenticated
  using (bucket_id = 'mapas' and (
    public.eh_mestre(public.campanha_da_pasta(name))
    or exists (select 1 from public.mapas m where m.imagem_path = storage.objects.name and m.ativo)));
drop policy if exists "mapas: mestre apaga" on storage.objects;
create policy "mapas: mestre apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'mapas' and public.eh_mestre(public.campanha_da_pasta(name)));

-- Tempo real: a mesa de todos muda quando o mestre troca o mapa ou a grade
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mapas') then
    alter publication supabase_realtime add table public.mapas;
  end if;
end $$;

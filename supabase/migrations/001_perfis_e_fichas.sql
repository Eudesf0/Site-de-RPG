-- =====================================================================
-- 001 — Perfis e fichas na nuvem (A Toca do Queijo)
--
-- COMO RODAR: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Pode rodar mais de uma vez sem quebrar (usa "if not exists" e
-- "drop ... if exists" antes de recriar).
--
-- ESTUDO APLICADO — três ideias deste arquivo:
-- 1. auth.users é a tabela de contas do próprio Supabase (e-mail, login).
--    Nós NÃO mexemos nela: criamos public.perfis apontando para ela.
-- 2. Row Level Security (RLS): toda tabela nasce trancada. Cada
--    "policy" abre uma porta específica: "a pessoa logada só vê e edita
--    as PRÓPRIAS linhas". Por isso a chave pública pode ficar no site.
-- 3. auth.uid() devolve o id de quem está logado no pedido atual.
--    Escrevemos (select auth.uid()) para o Postgres calcular uma vez só
--    por consulta (recomendação de desempenho do Supabase).
-- =====================================================================

-- ---------------------------------------------------------------------
-- PERFIS: um por conta. O papel (mestre/jogador) NÃO fica aqui, porque
-- é por campanha (vem na migração 002, tabela membros).
-- ---------------------------------------------------------------------
create table if not exists public.perfis (
  id            uuid primary key references auth.users (id) on delete cascade,
  apelido       text not null default '' check (char_length(apelido) <= 40),
  avatar_url    text check (avatar_url is null or char_length(avatar_url) <= 500),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table public.perfis enable row level security;

drop policy if exists "perfil: ver o proprio" on public.perfis;
create policy "perfil: ver o proprio" on public.perfis
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "perfil: editar o proprio" on public.perfis;
create policy "perfil: editar o proprio" on public.perfis
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select, update on public.perfis to authenticated;

-- Cria o perfil sozinho quando alguém se cadastra.
-- "security definer" = roda com permissão do dono da função (precisa,
-- porque quem dispara é o sistema de login, não o usuário).
-- "set search_path = ''" = proteção contra sequestro de nomes de tabela.
create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, apelido)
  values (new.id, left(coalesce(split_part(new.email, '@', 1), ''), 40))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- ---------------------------------------------------------------------
-- FICHAS: a ficha inteira vai em `dados` (JSON), igual ao localStorage.
-- Algumas colunas são copiadas para fora do JSON só para listar e
-- filtrar rápido (nome, modelo, campanha).
-- ---------------------------------------------------------------------
create table if not exists public.fichas (
  id            uuid primary key,                       -- o mesmo id da ficha local
  dono_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome          text not null default '' check (char_length(nome) <= 120),
  template_id   text not null check (char_length(template_id) <= 40),
  campanha_id   uuid,                                   -- vira chave estrangeira na migração 002
  dados         jsonb not null,
  criada_em     timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  check (pg_column_size(dados) < 500000)                -- ~500 KB por ficha, folga grande
);

create index if not exists fichas_dono_idx on public.fichas (dono_id);

alter table public.fichas enable row level security;

drop policy if exists "ficha: ver as proprias" on public.fichas;
create policy "ficha: ver as proprias" on public.fichas
  for select to authenticated
  using ((select auth.uid()) = dono_id);

drop policy if exists "ficha: criar as proprias" on public.fichas;
create policy "ficha: criar as proprias" on public.fichas
  for insert to authenticated
  with check ((select auth.uid()) = dono_id);

drop policy if exists "ficha: editar as proprias" on public.fichas;
create policy "ficha: editar as proprias" on public.fichas
  for update to authenticated
  using ((select auth.uid()) = dono_id)
  with check ((select auth.uid()) = dono_id);

drop policy if exists "ficha: apagar as proprias" on public.fichas;
create policy "ficha: apagar as proprias" on public.fichas
  for delete to authenticated
  using ((select auth.uid()) = dono_id);

grant select, insert, update, delete on public.fichas to authenticated;

-- Quem não está logado (anon) não recebe NENHUMA permissão nas tabelas.
revoke all on public.perfis from anon;
revoke all on public.fichas from anon;

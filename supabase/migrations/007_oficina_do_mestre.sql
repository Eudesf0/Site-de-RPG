-- =====================================================================
-- 007 — Oficina do Mestre: cenas, biblioteca (NPCs, cenários, itens,
--       eventos, dinâmicas) e notas do mestre
--
-- COMO RODAR: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Precisa da 001 à 006 já rodadas. Pode rodar de novo sem quebrar.
--
-- ESTUDO APLICADO — o combinado com o DM MASTERS:
-- 1. A OFICINA é só do mestre. Tudo o que ele prepara aqui nasce
--    ESCONDIDO: as regras do banco (RLS) não deixam o jogador ler nem
--    uma linha destas tabelas.
-- 2. Uma SESSÃO tem CENAS em ordem (Rua dos Mercadores → O Lar do
--    Ferreiro → …). Cada cena pode ter um cenário, NPCs, eventos e
--    dinâmicas ligados a ela.
-- 3. BIBLIOTECA: uma tabela só ("conteudos") guarda NPCs, cenários,
--    itens, eventos e dinâmicas. O que muda de um tipo para o outro vai
--    no campo "dados" (jsonb). Assim a gente cria um tipo novo sem
--    precisar de outra tabela.
-- 4. Na MESA AO VIVO o mestre MOSTRA uma cena ou LANÇA um evento ou
--    dinâmica: só aí os jogadores ficam sabendo. Vira mensagem na
--    conversa geral e registro da sessão (aba "cenários e momentos").
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Biblioteca da Oficina
-- ---------------------------------------------------------------------
create table if not exists public.conteudos (
  id            uuid primary key default gen_random_uuid(),
  campanha_id   uuid not null references public.campanhas (id) on delete cascade,
  tipo          text not null check (tipo in ('npc', 'cenario', 'item', 'evento', 'dinamica')),
  nome          text not null check (char_length(btrim(nome)) between 1 and 120),
  icone         text not null default '' check (char_length(icone) <= 16),
  descricao     text not null default '' check (char_length(descricao) <= 4000),
  dados         jsonb not null default '{}'::jsonb
                check (jsonb_typeof(dados) = 'object' and pg_column_size(dados) <= 20000),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists conteudos_campanha_idx on public.conteudos (campanha_id, tipo, nome);

create or replace function public.carimbar_conteudo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.campanha_id <> old.campanha_id or new.tipo <> old.tipo) then
    raise exception 'Um conteúdo não muda de campanha nem de tipo.';
  end if;
  new.atualizado_em := now();
  return new;
end;
$$;
drop trigger if exists carimbo_do_conteudo on public.conteudos;
create trigger carimbo_do_conteudo before insert or update on public.conteudos
  for each row execute function public.carimbar_conteudo();

alter table public.conteudos enable row level security;
drop policy if exists "conteudo: so o mestre" on public.conteudos;
create policy "conteudo: so o mestre" on public.conteudos for all to authenticated
  using (public.eh_mestre(campanha_id)) with check (public.eh_mestre(campanha_id));
grant select, insert, update, delete on public.conteudos to authenticated;
revoke all on public.conteudos from anon;

-- ---------------------------------------------------------------------
-- 2. Cenas de cada sessão
-- ---------------------------------------------------------------------
create table if not exists public.cenas (
  id            uuid primary key default gen_random_uuid(),
  campanha_id   uuid not null references public.campanhas (id) on delete cascade,
  sessao_id     uuid not null references public.sessoes (id) on delete cascade,
  ordem         int not null default 0,
  titulo        text not null check (char_length(btrim(titulo)) between 1 and 120),
  icone         text not null default '' check (char_length(icone) <= 16),
  descricao     text not null default '' check (char_length(descricao) <= 4000),
  cenario_id    uuid references public.conteudos (id) on delete set null,
  estado        text not null default 'rascunho' check (estado in ('rascunho', 'pronta')),
  momentos      jsonb not null default '[]'::jsonb
                check (jsonb_typeof(momentos) = 'array' and pg_column_size(momentos) <= 8000),
  mostrada_em   timestamptz,
  criada_em     timestamptz not null default now()
);
create index if not exists cenas_sessao_idx on public.cenas (sessao_id, ordem);

-- A cena fica na mesma campanha da sessão; o cenário tem de ser um cenário dela.
-- Na criação, a cena vai para o fim da lista.
create or replace function public.conferir_cena() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.sessoes s where s.id = new.sessao_id and s.campanha_id = new.campanha_id) then
    raise exception 'A cena precisa ser de uma sessão desta campanha.';
  end if;
  if new.cenario_id is not null and not exists (
    select 1 from public.conteudos k where k.id = new.cenario_id and k.campanha_id = new.campanha_id and k.tipo = 'cenario') then
    raise exception 'O cenário escolhido não é desta campanha.';
  end if;
  if tg_op = 'INSERT' then
    new.ordem := coalesce((select max(ordem) from public.cenas where sessao_id = new.sessao_id), 0) + 1;
    new.mostrada_em := null;
  elsif new.campanha_id <> old.campanha_id then
    raise exception 'A cena não pode mudar de campanha.';
  end if;
  return new;
end;
$$;
drop trigger if exists conferencia_da_cena on public.cenas;
create trigger conferencia_da_cena before insert or update on public.cenas
  for each row execute function public.conferir_cena();

alter table public.cenas enable row level security;
drop policy if exists "cena: so o mestre" on public.cenas;
create policy "cena: so o mestre" on public.cenas for all to authenticated
  using (public.eh_mestre(campanha_id)) with check (public.eh_mestre(campanha_id));
grant select, insert, delete on public.cenas to authenticated;
-- "mostrada_em" só muda pela função mostrar_cena (abaixo)
grant update (sessao_id, ordem, titulo, icone, descricao, cenario_id, estado, momentos) on public.cenas to authenticated;
revoke all on public.cenas from anon;

-- O que está ligado a cada cena (NPCs, eventos, dinâmicas, itens)
create table if not exists public.cenas_conteudos (
  cena_id      uuid not null references public.cenas (id) on delete cascade,
  conteudo_id  uuid not null references public.conteudos (id) on delete cascade,
  primary key (cena_id, conteudo_id)
);
create index if not exists cenas_conteudos_conteudo_idx on public.cenas_conteudos (conteudo_id);

create or replace function public.mesma_campanha_cena_conteudo(cena uuid, conteudo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.cenas c join public.conteudos k on k.campanha_id = c.campanha_id
    where c.id = cena and k.id = conteudo and k.tipo <> 'cenario' and public.eh_mestre(c.campanha_id));
$$;

alter table public.cenas_conteudos enable row level security;
drop policy if exists "cena_conteudo: so o mestre" on public.cenas_conteudos;
create policy "cena_conteudo: so o mestre" on public.cenas_conteudos for all to authenticated
  using (public.mesma_campanha_cena_conteudo(cena_id, conteudo_id))
  with check (public.mesma_campanha_cena_conteudo(cena_id, conteudo_id));
grant select, insert, delete on public.cenas_conteudos to authenticated;
revoke all on public.cenas_conteudos from anon;

-- ---------------------------------------------------------------------
-- 3. Notas do mestre (uma por sessão; o jogador nunca lê)
-- ---------------------------------------------------------------------
create table if not exists public.notas_mestre (
  sessao_id     uuid primary key references public.sessoes (id) on delete cascade,
  campanha_id   uuid not null references public.campanhas (id) on delete cascade,
  texto         text not null default '' check (char_length(texto) <= 20000),
  atualizada_em timestamptz not null default now()
);
create or replace function public.conferir_nota() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.sessoes s where s.id = new.sessao_id and s.campanha_id = new.campanha_id) then
    raise exception 'A nota precisa ser de uma sessão desta campanha.';
  end if;
  new.atualizada_em := now();
  return new;
end;
$$;
drop trigger if exists conferencia_da_nota on public.notas_mestre;
create trigger conferencia_da_nota before insert or update on public.notas_mestre
  for each row execute function public.conferir_nota();

alter table public.notas_mestre enable row level security;
drop policy if exists "nota: so o mestre" on public.notas_mestre;
create policy "nota: so o mestre" on public.notas_mestre for all to authenticated
  using (public.eh_mestre(campanha_id)) with check (public.eh_mestre(campanha_id));
grant select, insert, update on public.notas_mestre to authenticated;
revoke all on public.notas_mestre from anon;

-- ---------------------------------------------------------------------
-- 4. Na Mesa ao vivo: mostrar a cena, lançar evento ou dinâmica
-- ---------------------------------------------------------------------
create or replace function public.anunciar_na_geral(c uuid, txt text) returns void
language sql security definer set search_path = '' as $$
  insert into public.mensagens (canal_id, autor_id, tipo, texto)
  select k.id, auth.uid(), 'sistema', left(txt, 2000) from public.canais k where k.campanha_id = c and k.tipo = 'geral';
$$;
revoke all on function public.anunciar_na_geral(uuid, text) from public, anon, authenticated;

create or replace function public.mostrar_cena(cena uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare x record;
begin
  select c.*, s.estado as estado_sessao into x from public.cenas c join public.sessoes s on s.id = c.sessao_id where c.id = cena;
  if x is null or not public.eh_mestre(x.campanha_id) then raise exception 'Cena não encontrada.'; end if;
  if x.estado_sessao <> 'ao_vivo' then raise exception 'Comece a sessão antes de mostrar uma cena.'; end if;
  update public.cenas set mostrada_em = now() where id = cena;
  perform public.registrar(x.campanha_id, 'momentos', 'cena',
    format('🎬 Cena: %s%s', x.titulo, case when x.descricao <> '' then ' — ' || x.descricao else '' end),
    jsonb_build_object('cena', x.id));
  perform public.anunciar_na_geral(x.campanha_id, format('abriu a cena “%s”.', x.titulo));
end;
$$;

-- A cena que os jogadores estão vendo agora (a última mostrada na sessão ao vivo).
-- Só título, ícone, descrição e o nome do cenário: nada do que é segredo.
create or replace function public.cena_atual(c uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', x.id, 'titulo', x.titulo, 'icone', x.icone, 'descricao', x.descricao,
           'cenario', k.nome, 'mostrada_em', x.mostrada_em)
  from public.cenas x left join public.conteudos k on k.id = x.cenario_id
  where public.eh_membro(c) and x.campanha_id = c and x.sessao_id = public.sessao_ao_vivo(c) and x.mostrada_em is not null
  order by x.mostrada_em desc limit 1;
$$;

create or replace function public.lancar_na_mesa(conteudo uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare k record; teste text;
begin
  select * into k from public.conteudos where id = conteudo;
  if k is null or not public.eh_mestre(k.campanha_id) then raise exception 'Conteúdo não encontrado.'; end if;
  if k.tipo not in ('evento', 'dinamica') then raise exception 'Só eventos e dinâmicas são lançados na mesa.'; end if;
  if public.sessao_ao_vivo(k.campanha_id) is null then raise exception 'Comece a sessão antes de lançar na mesa.'; end if;
  if k.tipo = 'evento' then
    perform public.registrar(k.campanha_id, 'momentos', 'evento',
      format('⚡ %s%s', k.nome, case when k.descricao <> '' then ' — ' || k.descricao else '' end), jsonb_build_object('conteudo', k.id));
    perform public.anunciar_na_geral(k.campanha_id, format('lançou o evento “%s”.', k.nome));
  else
    teste := nullif(btrim(concat_ws(' ', nullif(k.dados ->> 'pericia', ''),
               case when coalesce(k.dados ->> 'cd', '') ~ '^\d{1,3}$' then '(CD ' || (k.dados ->> 'cd') || ')' end)), '');
    perform public.registrar(k.campanha_id, 'momentos', 'dinamica',
      format('🎲 %s%s', k.nome, case when teste is not null then ' — teste de ' || teste else '' end), jsonb_build_object('conteudo', k.id));
    perform public.anunciar_na_geral(k.campanha_id,
      format('pediu um teste%s: %s.', case when teste is not null then ' de ' || teste else '' end, k.nome));
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Permissões das funções
-- ---------------------------------------------------------------------
revoke all on function public.mesma_campanha_cena_conteudo(uuid, uuid), public.mostrar_cena(uuid),
  public.cena_atual(uuid), public.lancar_na_mesa(uuid) from public, anon;
grant execute on function public.mesma_campanha_cena_conteudo(uuid, uuid), public.mostrar_cena(uuid),
  public.cena_atual(uuid), public.lancar_na_mesa(uuid) to authenticated;

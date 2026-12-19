-- =====================================================================
-- 006 — Sessões, diário da sessão, rolagens oficiais e diário do personagem
--
-- COMO RODAR: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Precisa da 001 à 005 já rodadas. Pode rodar de novo sem quebrar.
--
-- ESTUDO APLICADO — as decisões do DM MASTERS:
-- 1. SESSÕES: Preparo → Ao vivo → Encerrada. Só pode haver UMA sessão ao
--    vivo por campanha. O PREPARO não é registrado (é o "bastidor" do
--    mestre); a partir do "Começar sessão", tudo vira registro.
-- 2. REGISTROS da sessão, em abas: 🗺 mapas (abriu/fechou), 🛠 criações
--    e alterações (mapas criados, fichas mudadas), 🎭 cenários e momentos
--    (o mestre escreve para o grupo rever depois). Os gatilhos anotam
--    sozinhos; o mestre pode esconder um registro dos jogadores.
-- 3. ROLAGENS: quem rola é o BANCO (random() no servidor), assim uma
--    rolagem oficial não dá para inventar. "Para a mesa" = oficial e todos
--    veem. O mestre sempre rola oficial, mas pode rolar EM SEGREDO: fica
--    no histórico, e os jogadores só veem o resultado se ele revelar.
--    Rolagem não oficial do jogador só é guardada se ele quiser (opção
--    "guardar minhas rolagens"), e só ele vê.
-- 4. DIÁRIO DO PERSONAGEM: anotações do jogador sobre o personagem nesta
--    campanha (+ as rolagens dele). Base para tabelas e ranking depois.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Sessões
-- ---------------------------------------------------------------------
create table if not exists public.sessoes (
  id            uuid primary key default gen_random_uuid(),
  campanha_id   uuid not null references public.campanhas (id) on delete cascade,
  numero        int not null default 0,
  titulo        text not null default '' check (char_length(titulo) <= 120),
  data_marcada  date,
  estado        text not null default 'preparo' check (estado in ('preparo', 'ao_vivo', 'encerrada')),
  comecou_em    timestamptz,
  terminou_em   timestamptz,
  resumo        text not null default '' check (char_length(resumo) <= 8000),
  criada_em     timestamptz not null default now()
);
create index if not exists sessoes_campanha_idx on public.sessoes (campanha_id, numero);
create unique index if not exists sessoes_uma_ao_vivo on public.sessoes (campanha_id) where estado = 'ao_vivo';

-- Número automático (Sessão 1, 2, 3…) e campanha fixa
create or replace function public.numerar_sessao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.numero := coalesce((select max(numero) from public.sessoes where campanha_id = new.campanha_id), 0) + 1;
    new.estado := 'preparo'; new.comecou_em := null; new.terminou_em := null;
  elsif new.campanha_id <> old.campanha_id then
    raise exception 'A sessão não pode mudar de campanha.';
  end if;
  return new;
end;
$$;
drop trigger if exists numero_da_sessao on public.sessoes;
create trigger numero_da_sessao before insert or update on public.sessoes
  for each row execute function public.numerar_sessao();

create or replace function public.sessao_ao_vivo(c uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.sessoes where campanha_id = c and estado = 'ao_vivo' limit 1;
$$;

alter table public.sessoes enable row level security;
drop policy if exists "sessao: mestre ve todas, jogador as que ja comecaram" on public.sessoes;
create policy "sessao: mestre ve todas, jogador as que ja comecaram" on public.sessoes for select to authenticated
  using (public.eh_mestre(campanha_id) or (public.eh_membro(campanha_id) and estado <> 'preparo'));
drop policy if exists "sessao: mestre cria" on public.sessoes;
create policy "sessao: mestre cria" on public.sessoes for insert to authenticated
  with check (public.eh_mestre(campanha_id));
drop policy if exists "sessao: mestre edita" on public.sessoes;
create policy "sessao: mestre edita" on public.sessoes for update to authenticated
  using (public.eh_mestre(campanha_id)) with check (public.eh_mestre(campanha_id));
drop policy if exists "sessao: mestre apaga a que nao comecou" on public.sessoes;
create policy "sessao: mestre apaga a que nao comecou" on public.sessoes for delete to authenticated
  using (public.eh_mestre(campanha_id) and estado = 'preparo');
grant select, insert, delete on public.sessoes to authenticated;
-- O estado só muda pelas funções começar/encerrar
grant update (titulo, data_marcada, resumo) on public.sessoes to authenticated;
revoke all on public.sessoes from anon;

-- ---------------------------------------------------------------------
-- 2. Mapas ↔ sessões (um mapa pode servir a várias sessões)
-- ---------------------------------------------------------------------
create table if not exists public.mapas_sessoes (
  mapa_id   uuid not null references public.mapas (id) on delete cascade,
  sessao_id uuid not null references public.sessoes (id) on delete cascade,
  primary key (mapa_id, sessao_id)
);
create or replace function public.mesma_campanha_mapa_sessao(m uuid, s uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select a.campanha_id from public.mapas a join public.sessoes b on b.campanha_id = a.campanha_id
  where a.id = m and b.id = s;
$$;
alter table public.mapas_sessoes enable row level security;
drop policy if exists "mapa_sessao: mestre ve, jogador das sessoes que comecaram" on public.mapas_sessoes;
create policy "mapa_sessao: mestre ve, jogador das sessoes que comecaram" on public.mapas_sessoes for select to authenticated
  using (exists (select 1 from public.sessoes s where s.id = sessao_id
                 and (public.eh_mestre(s.campanha_id) or (public.eh_membro(s.campanha_id) and s.estado <> 'preparo'))));
drop policy if exists "mapa_sessao: mestre liga" on public.mapas_sessoes;
create policy "mapa_sessao: mestre liga" on public.mapas_sessoes for insert to authenticated
  with check (public.eh_mestre(public.mesma_campanha_mapa_sessao(mapa_id, sessao_id)));
drop policy if exists "mapa_sessao: mestre desliga" on public.mapas_sessoes;
create policy "mapa_sessao: mestre desliga" on public.mapas_sessoes for delete to authenticated
  using (public.eh_mestre(public.mesma_campanha_mapa_sessao(mapa_id, sessao_id)));
grant select, insert, delete on public.mapas_sessoes to authenticated;
revoke all on public.mapas_sessoes from anon;

-- ---------------------------------------------------------------------
-- 3. Registros da sessão (o diário da campanha, em abas)
-- ---------------------------------------------------------------------
create table if not exists public.registros (
  id          bigint generated always as identity primary key,
  campanha_id uuid not null references public.campanhas (id) on delete cascade,
  sessao_id   uuid not null references public.sessoes (id) on delete cascade,
  aba         text not null check (aba in ('mapas', 'alteracoes', 'momentos')),
  tipo        text not null default 'nota' check (char_length(tipo) <= 30),
  texto       text not null check (char_length(texto) between 1 and 4000),
  dados       jsonb check (dados is null or pg_column_size(dados) < 20000),
  autor_id    uuid default auth.uid() references auth.users (id) on delete set null,
  visivel     boolean not null default true,
  criado_em   timestamptz not null default now()
);
create index if not exists registros_sessao_idx on public.registros (sessao_id, id);

alter table public.registros enable row level security;
drop policy if exists "registro: mestre ve tudo, jogador o que esta visivel" on public.registros;
create policy "registro: mestre ve tudo, jogador o que esta visivel" on public.registros for select to authenticated
  using (public.eh_mestre(campanha_id) or (public.eh_membro(campanha_id) and visivel));
drop policy if exists "registro: mestre escreve momentos" on public.registros;
create policy "registro: mestre escreve momentos" on public.registros for insert to authenticated
  with check (public.eh_mestre(campanha_id) and aba = 'momentos' and autor_id = (select auth.uid())
              and exists (select 1 from public.sessoes s where s.id = sessao_id and s.campanha_id = registros.campanha_id and s.estado <> 'preparo'));
drop policy if exists "registro: mestre esconde ou mostra" on public.registros;
create policy "registro: mestre esconde ou mostra" on public.registros for update to authenticated
  using (public.eh_mestre(campanha_id)) with check (public.eh_mestre(campanha_id));
drop policy if exists "registro: mestre apaga momentos" on public.registros;
create policy "registro: mestre apaga momentos" on public.registros for delete to authenticated
  using (public.eh_mestre(campanha_id) and aba = 'momentos');
grant select, insert, delete on public.registros to authenticated;
grant update (visivel) on public.registros to authenticated;
revoke all on public.registros from anon;

-- Anota na sessão ao vivo (se houver). Fora de sessão: não registra (é preparo).
create or replace function public.registrar(c uuid, a text, t text, txt text, d jsonb default null, vis boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
declare s uuid := public.sessao_ao_vivo(c);
begin
  if s is null then return; end if;
  insert into public.registros (campanha_id, sessao_id, aba, tipo, texto, dados, autor_id, visivel)
  values (c, s, a, t, left(txt, 4000), d, auth.uid(), vis);
end;
$$;
revoke all on function public.registrar(uuid, text, text, text, jsonb, boolean) from public, anon, authenticated;

-- Mapas: criar, abrir e fechar viram registro; abrir também liga o mapa à sessão
create or replace function public.registrar_mapa() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s uuid := public.sessao_ao_vivo(new.campanha_id);
begin
  if tg_op = 'INSERT' then
    perform public.registrar(new.campanha_id, 'alteracoes', 'mapa_criado', format('O mestre criou o mapa “%s”.', new.nome), jsonb_build_object('mapa', new.id), false);
    if s is not null then
      insert into public.mapas_sessoes (mapa_id, sessao_id) values (new.id, s) on conflict do nothing;
    end if;
  elsif new.ativo and not old.ativo then
    perform public.registrar(new.campanha_id, 'mapas', 'abriu', format('O mestre abriu o mapa “%s”.', new.nome), jsonb_build_object('mapa', new.id));
    if s is not null then
      insert into public.mapas_sessoes (mapa_id, sessao_id) values (new.id, s) on conflict do nothing;
    end if;
  elsif old.ativo and not new.ativo then
    perform public.registrar(new.campanha_id, 'mapas', 'fechou', format('O mestre fechou o mapa “%s”.', new.nome), jsonb_build_object('mapa', new.id));
  end if;
  return new;
end;
$$;
drop trigger if exists registro_do_mapa on public.mapas;
create trigger registro_do_mapa after insert or update of ativo on public.mapas
  for each row execute function public.registrar_mapa();

-- Alterações de ficha (migração 005) durante a sessão também vão para o diário
create or replace function public.registrar_alteracao_de_ficha() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.tipo in ('mestre_editou', 'entregou', 'trocou', 'tirou') then
    perform public.registrar(new.campanha_id, 'alteracoes', new.tipo, new.texto,
      jsonb_build_object('ficha', new.ficha_id, 'dono', new.dono_id), true);
  end if;
  return new;
end;
$$;
drop trigger if exists registro_da_alteracao on public.alteracoes_ficha;
create trigger registro_da_alteracao after insert on public.alteracoes_ficha
  for each row execute function public.registrar_alteracao_de_ficha();

-- ---------------------------------------------------------------------
-- 4. Começar e encerrar a sessão
-- ---------------------------------------------------------------------
create or replace function public.comecar_sessao(sessao uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  select * into s from public.sessoes where id = sessao;
  if s is null or not public.eh_mestre(s.campanha_id) then raise exception 'Sessão não encontrada.'; end if;
  if s.estado <> 'preparo' then raise exception 'Esta sessão já começou.'; end if;
  if public.sessao_ao_vivo(s.campanha_id) is not null then
    raise exception 'Já existe uma sessão ao vivo. Encerre a outra antes.';
  end if;
  update public.sessoes set estado = 'ao_vivo', comecou_em = now() where id = sessao;
  perform public.registrar(s.campanha_id, 'momentos', 'inicio', format('▶ A sessão %s começou.', s.numero));
  -- O mapa que já está na mesa entra na sessão
  insert into public.mapas_sessoes (mapa_id, sessao_id)
    select id, sessao from public.mapas where campanha_id = s.campanha_id and ativo on conflict do nothing;
  insert into public.mensagens (canal_id, autor_id, tipo, texto)
    select k.id, auth.uid(), 'sistema', format('começou a sessão %s%s.', s.numero, case when s.titulo <> '' then ' — ' || s.titulo else '' end)
    from public.canais k where k.campanha_id = s.campanha_id and k.tipo = 'geral';
end;
$$;

create or replace function public.encerrar_sessao(sessao uuid, resumo_final text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  select * into s from public.sessoes where id = sessao;
  if s is null or not public.eh_mestre(s.campanha_id) then raise exception 'Sessão não encontrada.'; end if;
  if s.estado <> 'ao_vivo' then raise exception 'Esta sessão não está ao vivo.'; end if;
  perform public.registrar(s.campanha_id, 'momentos', 'fim', format('■ A sessão %s terminou.', s.numero));
  update public.sessoes set estado = 'encerrada', terminou_em = now(),
    resumo = coalesce(left(resumo_final, 8000), resumo) where id = sessao;
  insert into public.mensagens (canal_id, autor_id, tipo, texto)
    select k.id, auth.uid(), 'sistema', format('encerrou a sessão %s.', s.numero)
    from public.canais k where k.campanha_id = s.campanha_id and k.tipo = 'geral';
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Rolagens (quem rola é o banco)
-- ---------------------------------------------------------------------
alter table public.membros add column if not exists guardar_rolagens boolean;   -- nulo = ainda não respondeu
grant update (ficha_id, personagem_nome, guardar_rolagens) on public.membros to authenticated;

create table if not exists public.rolagens (
  id          bigint generated always as identity primary key,
  campanha_id uuid not null references public.campanhas (id) on delete cascade,
  sessao_id   uuid references public.sessoes (id) on delete set null,
  autor_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ficha_id    uuid,
  rotulo      text not null default '' check (char_length(rotulo) <= 80),
  expressao   text not null check (char_length(expressao) <= 60),
  partes      jsonb not null,
  total       int not null,
  oficial     boolean not null default true,
  secreta     boolean not null default false,
  revelada    boolean not null default false,
  criada_em   timestamptz not null default now()
);
create index if not exists rolagens_campanha_idx on public.rolagens (campanha_id, id desc);

alter table public.rolagens enable row level security;
drop policy if exists "rolagem: cada um ve as suas; a mesa ve as oficiais abertas" on public.rolagens;
create policy "rolagem: cada um ve as suas; a mesa ve as oficiais abertas" on public.rolagens for select to authenticated
  using (autor_id = (select auth.uid())
         or (oficial and public.eh_membro(campanha_id) and (not secreta or revelada or public.eh_mestre(campanha_id))));
-- Ninguém insere direto (senão daria para inventar o resultado): só pela função rolar()
grant select on public.rolagens to authenticated;
revoke all on public.rolagens from anon;

-- "2d6+1d4+3" → {partes: [...], total}. Até 100 dados, faces de 2 a 1000.
create or replace function public.rolar_expressao(expr text) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  e text := lower(regexp_replace(coalesce(expr, ''), '\s', '', 'g'));
  m text[]; sinal int; n int; f int; v int; vals int[]; partes jsonb := '[]'; total int := 0; dados_usados int := 0;
begin
  if e = '' or char_length(e) > 60 or e !~ '^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$' then
    raise exception 'Rolagem inválida. Use algo como 1d20+5 ou 2d6+1d4.';
  end if;
  for m in select regexp_matches(e, '([+-]?)(\d*d\d+|\d+)', 'g') loop
    sinal := case when m[1] = '-' then -1 else 1 end;
    if position('d' in m[2]) > 0 then
      n := coalesce(nullif(split_part(m[2], 'd', 1), ''), '1')::int;
      f := split_part(m[2], 'd', 2)::int;
      if n < 1 or f < 2 or f > 1000 then raise exception 'Dado inválido: %.', m[2]; end if;
      dados_usados := dados_usados + n;
      if dados_usados > 100 then raise exception 'Muitos dados de uma vez (máximo 100).'; end if;
      vals := '{}';
      for i in 1..n loop
        v := 1 + floor(random() * f)::int;
        vals := vals || v;
        total := total + sinal * v;
      end loop;
      partes := partes || jsonb_build_object('dado', n || 'd' || f, 'faces', f, 'sinal', sinal, 'valores', to_jsonb(vals));
    else
      if length(m[2]) > 6 then raise exception 'Número grande demais.'; end if;
      total := total + sinal * m[2]::int;
      partes := partes || jsonb_build_object('fixo', sinal * m[2]::int);
    end if;
  end loop;
  return jsonb_build_object('expressao', e, 'partes', partes, 'total', total);
end;
$$;
revoke all on function public.rolar_expressao(text) from public, anon;
grant execute on function public.rolar_expressao(text) to authenticated;

create or replace function public.rolar(campanha uuid, expressao text, rotulo text default '', ficha uuid default null,
                                       para_mesa boolean default true, secreta boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb; mestre boolean; oficial boolean; guardar boolean; nova record;
begin
  if not public.eh_membro(campanha) then raise exception 'Você não está nesta campanha.'; end if;
  mestre := public.eh_mestre(campanha);
  if ficha is not null and not exists (select 1 from public.fichas f where f.id = ficha and f.dono_id = auth.uid() and f.campanha_id = campanha) then
    raise exception 'Esta ficha não é sua ou não está nesta campanha.';
  end if;
  r := public.rolar_expressao(expressao);
  oficial := mestre or coalesce(para_mesa, true);          -- o mestre sempre rola oficial
  if not mestre and secreta then raise exception 'Só o mestre rola em segredo.'; end if;
  if not oficial then
    select m.guardar_rolagens into guardar from public.membros m where m.campanha_id = campanha and m.usuario_id = auth.uid();
    if not coalesce(guardar, false) then
      return r || jsonb_build_object('id', null, 'oficial', false, 'guardada', false);   -- só para mim, nada fica gravado
    end if;
  end if;
  insert into public.rolagens (campanha_id, sessao_id, autor_id, ficha_id, rotulo, expressao, partes, total, oficial, secreta)
  values (campanha, public.sessao_ao_vivo(campanha), auth.uid(), ficha, left(regexp_replace(coalesce(rotulo, ''), '[\r\n\t]+', ' ', 'g'), 80),
          r->>'expressao', r->'partes', (r->>'total')::int, oficial, mestre and coalesce(secreta, false))
  returning * into nova;
  return to_jsonb(nova) || jsonb_build_object('guardada', true);
end;
$$;

create or replace function public.revelar_rolagem(rolagem bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select * into r from public.rolagens where id = rolagem;
  if r is null or not public.eh_mestre(r.campanha_id) or r.autor_id <> auth.uid() then raise exception 'Rolagem não encontrada.'; end if;
  update public.rolagens set revelada = true where id = rolagem;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Diário do personagem (do jogador, sobre o personagem nesta campanha)
-- ---------------------------------------------------------------------
create table if not exists public.diario_personagem (
  id          bigint generated always as identity primary key,
  campanha_id uuid not null references public.campanhas (id) on delete cascade,
  ficha_id    uuid not null,
  dono_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sessao_id   uuid references public.sessoes (id) on delete set null,
  texto       text not null check (char_length(texto) between 1 and 4000),
  criado_em   timestamptz not null default now()
);
create index if not exists diario_personagem_idx on public.diario_personagem (campanha_id, ficha_id, id desc);

create or replace function public.carimbar_diario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin new.sessao_id := public.sessao_ao_vivo(new.campanha_id); return new; end;
$$;
drop trigger if exists diario_na_sessao on public.diario_personagem;
create trigger diario_na_sessao before insert on public.diario_personagem
  for each row execute function public.carimbar_diario();

alter table public.diario_personagem enable row level security;
drop policy if exists "diario: o jogador e o mestre leem" on public.diario_personagem;
create policy "diario: o jogador e o mestre leem" on public.diario_personagem for select to authenticated
  using (dono_id = (select auth.uid()) or public.eh_mestre(campanha_id));
drop policy if exists "diario: o jogador escreve no do seu personagem" on public.diario_personagem;
create policy "diario: o jogador escreve no do seu personagem" on public.diario_personagem for insert to authenticated
  with check (dono_id = (select auth.uid()) and exists (
    select 1 from public.fichas f where f.id = ficha_id and f.dono_id = (select auth.uid()) and f.campanha_id = diario_personagem.campanha_id));
drop policy if exists "diario: o jogador apaga as suas" on public.diario_personagem;
create policy "diario: o jogador apaga as suas" on public.diario_personagem for delete to authenticated
  using (dono_id = (select auth.uid()));
grant select, insert, delete on public.diario_personagem to authenticated;
revoke all on public.diario_personagem from anon;

-- ---------------------------------------------------------------------
-- 7. Permissões das funções e tempo real
-- ---------------------------------------------------------------------
revoke all on function public.sessao_ao_vivo(uuid), public.mesma_campanha_mapa_sessao(uuid, uuid),
  public.comecar_sessao(uuid), public.encerrar_sessao(uuid, text),
  public.rolar(uuid, text, text, uuid, boolean, boolean), public.revelar_rolagem(bigint) from public, anon;
grant execute on function public.sessao_ao_vivo(uuid), public.mesma_campanha_mapa_sessao(uuid, uuid),
  public.comecar_sessao(uuid), public.encerrar_sessao(uuid, text),
  public.rolar(uuid, text, text, uuid, boolean, boolean), public.revelar_rolagem(bigint) to authenticated;

do $$
declare t text;
begin
  foreach t in array array['sessoes', 'registros', 'rolagens'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

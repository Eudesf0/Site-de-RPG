-- =====================================================================
-- 005 — Pacto da campanha, fichas por jogador e histórico de alterações
--
-- COMO RODAR: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Precisa da 001 à 004 já rodadas. Pode rodar de novo sem quebrar.
--
-- ESTUDO APLICADO — as ideias deste arquivo:
-- 1. PACTO: o mestre decide, ao criar a campanha, o que ele pode mexer
--    nas fichas dos jogadores (atributos, vida, equipamento) e escreve
--    os combinados da mesa. O jogador LÊ e CONCORDA antes de entrar; se
--    não concordar, não entra. Se o mestre mudar o pacto, a versão sobe
--    e cada jogador precisa aceitar de novo (até lá o mestre não mexe na
--    ficha dele).
-- 2. FICHAS POR JOGADOR: cada jogador começa com 1 ficha liberada na
--    campanha. Para ter mais, ele PEDE ao mestre, que aceita ou recusa.
--    O banco conta e não deixa passar do limite.
-- 3. O MESTRE VÊ TUDO e só EDITA o que o pacto permite. Quem confere é
--    um gatilho (trigger) no banco: se o mestre mudar algo fora do pacto,
--    o banco recusa — mesmo que alguém burle a tela.
-- 4. HISTÓRICO: toda alteração do mestre numa ficha, toda entrega e
--    todo pedido ficam anotados (tabela alteracoes_ficha). É o começo
--    do "histórico de alterações" da campanha.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. O pacto mora na campanha; o aceite, no membro
-- ---------------------------------------------------------------------
alter table public.campanhas add column if not exists pacto jsonb not null
  default '{"atributos": false, "vida": false, "itens": false, "acordos": ""}'::jsonb;
alter table public.campanhas add column if not exists pacto_versao int not null default 1;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'campanhas_pacto_ok') then
    alter table public.campanhas add constraint campanhas_pacto_ok check (
      jsonb_typeof(pacto) = 'object' and pg_column_size(pacto) < 8000
      and char_length(coalesce(pacto->>'acordos', '')) <= 2000);
  end if;
end $$;

alter table public.membros add column if not exists pacto_aceito int not null default 0;
alter table public.membros add column if not exists fichas_liberadas int not null default 1;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'membros_fichas_liberadas_ok') then
    alter table public.membros add constraint membros_fichas_liberadas_ok check (fichas_liberadas between 1 and 10);
  end if;
end $$;

-- Quem já estava nas campanhas entrou quando o pacto era "nada": vale como aceito.
-- E quem já tinha mais de uma ficha ligada não perde nenhuma.
update public.membros m set pacto_aceito = 1 where pacto_aceito = 0;
update public.membros m set fichas_liberadas = least(10, greatest(m.fichas_liberadas, (
  select count(*) from public.fichas f where f.campanha_id = m.campanha_id and f.dono_id = m.usuario_id)))
where m.papel = 'jogador';

-- O mestre pode mudar o pacto (a versão quem muda é o gatilho abaixo)
grant update (nome, pacote, descricao, config, pacto) on public.campanhas to authenticated;

create or replace function public.versao_do_pacto() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.pacto_versao := 1;
  elsif new.pacto is distinct from old.pacto then
    new.pacto_versao := old.pacto_versao + 1;
    -- Avisa todo mundo no canal geral
    insert into public.mensagens (canal_id, autor_id, tipo, texto)
      select k.id, new.mestre_id, 'sistema', 'mudou o pacto da campanha. Jogadores: leiam e aceitem de novo na aba Personagens.'
      from public.canais k where k.campanha_id = new.id and k.tipo = 'geral';
  else
    new.pacto_versao := old.pacto_versao;
  end if;
  return new;
end;
$$;
drop trigger if exists pacto_versionado on public.campanhas;
create trigger pacto_versionado before insert or update on public.campanhas
  for each row execute function public.versao_do_pacto();

-- O mestre aceita o próprio pacto automaticamente
create or replace function public.mestre_aceita_pacto() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.membros set pacto_aceito = new.pacto_versao
   where campanha_id = new.id and papel = 'mestre';
  return new;
end;
$$;
drop trigger if exists pacto_do_mestre on public.campanhas;
create trigger pacto_do_mestre after insert or update of pacto on public.campanhas
  for each row execute function public.mestre_aceita_pacto();

-- ---------------------------------------------------------------------
-- 2. Histórico de alterações das fichas
-- ---------------------------------------------------------------------
create table if not exists public.alteracoes_ficha (
  id          bigint generated always as identity primary key,
  campanha_id uuid not null references public.campanhas (id) on delete cascade,
  ficha_id    uuid,                      -- sem FK: o histórico fica mesmo se a ficha for apagada
  dono_id     uuid not null references auth.users (id) on delete cascade,  -- o jogador da ficha
  autor_id    uuid references auth.users (id) on delete set null,          -- quem fez
  tipo        text not null check (tipo in ('mestre_editou', 'entregou', 'trocou', 'tirou', 'pedido', 'liberou', 'recusou', 'pacto')),
  texto       text not null check (char_length(texto) <= 1000),
  criado_em   timestamptz not null default now()
);
create index if not exists alteracoes_ficha_idx on public.alteracoes_ficha (campanha_id, id desc);

alter table public.alteracoes_ficha enable row level security;
drop policy if exists "alteracao: mestre ve tudo, jogador ve as suas" on public.alteracoes_ficha;
create policy "alteracao: mestre ve tudo, jogador ve as suas" on public.alteracoes_ficha for select to authenticated
  using (public.eh_mestre(campanha_id) or (dono_id = (select auth.uid()) and public.eh_membro(campanha_id)));
-- Ninguém escreve direto: só os gatilhos e funções abaixo.
grant select on public.alteracoes_ficha to authenticated;
revoke all on public.alteracoes_ficha from anon;

create or replace function public.anotar(c uuid, f uuid, dono uuid, t text, txt text) returns void
language sql security definer set search_path = '' as $$
  insert into public.alteracoes_ficha (campanha_id, ficha_id, dono_id, autor_id, tipo, texto)
  values (c, f, dono, auth.uid(), t, left(txt, 1000));
$$;
revoke all on function public.anotar(uuid, uuid, uuid, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Limite de fichas por jogador
--    Caminho "oficial": a função entregar_ficha (dá erro claro).
--    Outros caminhos (a sincronia sobe uma ficha criada já ligada à
--    campanha): passou do limite → a ficha sobe, mas SEM ligar à
--    campanha (não dá erro, para não travar a sincronia das outras).
-- ---------------------------------------------------------------------
create or replace function public.vagas_de_ficha(c uuid, dono uuid, sem uuid default null) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.fichas_liberadas from public.membros m
                    where m.campanha_id = c and m.usuario_id = dono and m.papel = 'jogador'), 0)
       - (select count(*)::int from public.fichas f
           where f.campanha_id = c and f.dono_id = dono and f.id is distinct from sem);
$$;
revoke all on function public.vagas_de_ficha(uuid, uuid, uuid) from public, anon;
grant execute on function public.vagas_de_ficha(uuid, uuid, uuid) to authenticated;

create or replace function public.conferir_ligacao_da_ficha() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  papel_dono text;
begin
  if new.campanha_id is null or (tg_op = 'UPDATE' and new.campanha_id is not distinct from old.campanha_id) then
    return new;
  end if;
  -- Campanha que só existe no aparelho (página antiga de campanhas): deixa como está
  if not exists (select 1 from public.campanhas where id = new.campanha_id) then return new; end if;
  select papel into papel_dono from public.membros where campanha_id = new.campanha_id and usuario_id = new.dono_id;
  if papel_dono is null then
    new.campanha_id := null;            -- quem não está na campanha não entrega ficha nela
  elsif papel_dono = 'jogador' and public.vagas_de_ficha(new.campanha_id, new.dono_id, new.id) <= 0 then
    new.campanha_id := null;            -- passou do limite: o mestre precisa liberar
  end if;
  return new;
end;
$$;
drop trigger if exists ligacao_da_ficha on public.fichas;
create trigger ligacao_da_ficha before insert or update of campanha_id on public.fichas
  for each row execute function public.conferir_ligacao_da_ficha();

-- ---------------------------------------------------------------------
-- 4. O mestre edita só o que o pacto permite
-- ---------------------------------------------------------------------
drop policy if exists "ficha: mestre edita conforme o pacto" on public.fichas;
create policy "ficha: mestre edita conforme o pacto" on public.fichas for update to authenticated
  using (campanha_id is not null and public.eh_mestre(campanha_id))
  with check (campanha_id is not null and public.eh_mestre(campanha_id));

create or replace function public.conferir_edicao_do_mestre() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  p jsonb; versao int; aceito int;
  a jsonb := coalesce(old.dados, '{}'); b jsonb := coalesce(new.dados, '{}');
  livres text[] := array['atualizadaEm', 'recursos', 'tabelas', 'atributos'];
  mudancas text[] := '{}';
  k text;
begin
  if auth.uid() is null or auth.uid() = old.dono_id then return new; end if;
  -- Daqui para baixo é o MESTRE mexendo na ficha de um jogador (a regra RLS já conferiu)
  if new.id <> old.id or new.dono_id <> old.dono_id or new.campanha_id is distinct from old.campanha_id
     or new.template_id <> old.template_id or new.nome <> old.nome or new.criada_em <> old.criada_em then
    raise exception 'O mestre não pode mudar o dono, a campanha, o nome nem a temática da ficha.';
  end if;
  select c.pacto, c.pacto_versao into p, versao from public.campanhas c where c.id = old.campanha_id;
  select m.pacto_aceito into aceito from public.membros m where m.campanha_id = old.campanha_id and m.usuario_id = old.dono_id;
  if aceito is null then raise exception 'Este jogador não está mais na campanha.'; end if;
  if aceito < versao then raise exception 'O jogador ainda não aceitou o pacto atual da campanha.'; end if;

  -- Tudo fora de atributos/recursos/tabelas precisa continuar igual
  if (a - livres) is distinct from (b - livres) then
    raise exception 'O pacto não deixa o mestre mudar esta parte da ficha.';
  end if;
  -- Atributos
  if (a->'atributos') is distinct from (b->'atributos') then
    if not coalesce((p->>'atributos')::boolean, false) then raise exception 'O pacto não deixa o mestre mudar os atributos.'; end if;
    for k in select jsonb_object_keys(coalesce(a->'atributos', '{}') || coalesce(b->'atributos', '{}')) loop
      if (a->'atributos'->k) is distinct from (b->'atributos'->k) then
        mudancas := mudancas || format('%s %s→%s', upper(k), coalesce(a->'atributos'->>k, '—'), coalesce(b->'atributos'->>k, '—'));
      end if;
    end loop;
  end if;
  -- Vida: só os PV; os outros recursos ficam como estão
  if (coalesce(a->'recursos', '{}') - 'pv') is distinct from (coalesce(b->'recursos', '{}') - 'pv') then
    raise exception 'O pacto não deixa o mestre mudar esta parte da ficha.';
  end if;
  if (a->'recursos'->'pv') is distinct from (b->'recursos'->'pv') then
    if not coalesce((p->>'vida')::boolean, false) then raise exception 'O pacto não deixa o mestre mudar a vida (PV).'; end if;
    mudancas := mudancas || format('PV %s/%s→%s/%s',
      coalesce(a->'recursos'->'pv'->>'atual', '?'), coalesce(a->'recursos'->'pv'->>'max', '?'),
      coalesce(b->'recursos'->'pv'->>'atual', '?'), coalesce(b->'recursos'->'pv'->>'max', '?'));
  end if;
  -- Equipamento: só a tabela "inventario"
  if (coalesce(a->'tabelas', '{}') - 'inventario') is distinct from (coalesce(b->'tabelas', '{}') - 'inventario') then
    raise exception 'O pacto não deixa o mestre mudar esta parte da ficha.';
  end if;
  if (a->'tabelas'->'inventario') is distinct from (b->'tabelas'->'inventario') then
    if not coalesce((p->>'itens')::boolean, false) then raise exception 'O pacto não deixa o mestre mudar o equipamento.'; end if;
    mudancas := mudancas || format('equipamento: %s→%s item(ns)',
      coalesce(jsonb_array_length(a->'tabelas'->'inventario'), 0), coalesce(jsonb_array_length(b->'tabelas'->'inventario'), 0));
  end if;

  if cardinality(mudancas) > 0 then
    perform public.anotar(old.campanha_id, old.id, old.dono_id, 'mestre_editou',
      format('O mestre mudou %s: %s', coalesce(nullif(b->>'nome', ''), 'a ficha'), array_to_string(mudancas, '; ')));
  end if;
  return new;
end;
$$;
drop trigger if exists edicao_do_mestre on public.fichas;
create trigger edicao_do_mestre before update on public.fichas
  for each row execute function public.conferir_edicao_do_mestre();

-- ---------------------------------------------------------------------
-- 5. Pedidos de ficha extra (o jogador pede, o mestre responde)
-- ---------------------------------------------------------------------
create table if not exists public.pedidos_ficha (
  id            bigint generated always as identity primary key,
  campanha_id   uuid not null references public.campanhas (id) on delete cascade,
  usuario_id    uuid not null references auth.users (id) on delete cascade,
  motivo        text not null default '' check (char_length(motivo) <= 500),
  estado        text not null default 'pendente' check (estado in ('pendente', 'aceito', 'recusado')),
  criado_em     timestamptz not null default now(),
  respondido_em timestamptz
);
create unique index if not exists pedidos_ficha_um_pendente on public.pedidos_ficha (campanha_id, usuario_id) where estado = 'pendente';
alter table public.pedidos_ficha enable row level security;
drop policy if exists "pedido: mestre ve todos, jogador os seus" on public.pedidos_ficha;
create policy "pedido: mestre ve todos, jogador os seus" on public.pedidos_ficha for select to authenticated
  using (public.eh_mestre(campanha_id) or (usuario_id = (select auth.uid()) and public.eh_membro(campanha_id)));
grant select on public.pedidos_ficha to authenticated;
revoke all on public.pedidos_ficha from anon;

-- ---------------------------------------------------------------------
-- 6. Ações (RPC)
-- ---------------------------------------------------------------------

-- O convite agora mostra o pacto (precisa recriar: o formato da resposta mudou)
drop function if exists public.ver_convite(text);
create function public.ver_convite(codigo text)
returns table (campanha_id uuid, nome text, pacote text, descricao text, mestre text, ja_sou_membro boolean,
               pacto jsonb, pacto_versao int)
language sql stable security definer set search_path = '' as $$
  select c.id, c.nome, c.pacote, c.descricao, coalesce(p.apelido, ''),
         exists (select 1 from public.membros m where m.campanha_id = c.id and m.usuario_id = auth.uid()),
         c.pacto, c.pacto_versao
  from public.campanhas c left join public.perfis p on p.id = c.mestre_id
  where c.codigo_convite = codigo;
$$;

-- Entrar exige concordar com o pacto (a versão que a pessoa leu)
drop function if exists public.entrar_na_campanha(text);
create or replace function public.entrar_na_campanha(codigo text, pacto_lido int default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c_id uuid; versao int;
begin
  if auth.uid() is null then raise exception 'É preciso entrar na conta.'; end if;
  select id, pacto_versao into c_id, versao from public.campanhas where codigo_convite = codigo;
  if c_id is null then raise exception 'Convite inválido ou expirado.'; end if;
  if exists (select 1 from public.membros where campanha_id = c_id and usuario_id = auth.uid()) then
    return c_id;   -- já é membro: só devolve
  end if;
  if pacto_lido is null then raise exception 'Leia e aceite o pacto da campanha antes de entrar.'; end if;
  if pacto_lido <> versao then raise exception 'O mestre acabou de mudar o pacto. Leia de novo antes de entrar.'; end if;
  insert into public.membros (campanha_id, usuario_id, papel, pacto_aceito) values (c_id, auth.uid(), 'jogador', versao);
  insert into public.canais (campanha_id, tipo, nome, dono_id)
    values (c_id, 'mesa', 'mesa', auth.uid()) on conflict do nothing;
  insert into public.mensagens (canal_id, autor_id, tipo, texto)
    select k.id, auth.uid(), 'sistema', 'entrou na campanha.'
    from public.canais k where k.campanha_id = c_id and k.tipo = 'geral';
  return c_id;
end;
$$;

-- Aceitar de novo depois que o mestre mudou o pacto
create or replace function public.aceitar_pacto(campanha uuid, versao int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_membro(campanha) then raise exception 'Você não está nesta campanha.'; end if;
  if versao <> (select pacto_versao from public.campanhas where id = campanha) then
    raise exception 'O mestre acabou de mudar o pacto. Leia de novo.';
  end if;
  update public.membros set pacto_aceito = versao where campanha_id = campanha and usuario_id = auth.uid();
  perform public.anotar(campanha, null, auth.uid(), 'pacto', format('Aceitou o pacto (versão %s).', versao));
end;
$$;

-- Entregar uma ficha (e, se quiser, tirar outra para abrir vaga)
create or replace function public.entregar_ficha(campanha uuid, ficha uuid, tirar uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  f record; t record; dados_novos jsonb; agora timestamptz := now();
begin
  if not public.eh_membro(campanha) or public.eh_mestre(campanha) then
    raise exception 'Só jogadores desta campanha entregam fichas.';
  end if;
  select * into f from public.fichas where id = ficha and dono_id = auth.uid();
  if f is null then raise exception 'Ficha não encontrada na sua conta (ela já subiu para a nuvem?).'; end if;

  if tirar is not null and tirar <> ficha then
    select * into t from public.fichas where id = tirar and dono_id = auth.uid() and campanha_id = campanha;
    if t is null then raise exception 'A ficha que você quer tirar não está nesta campanha.'; end if;
    update public.fichas set campanha_id = null,
      dados = jsonb_set(dados, '{campanhaId}', '""') || jsonb_build_object('atualizadaEm', to_jsonb(agora)),
      atualizada_em = agora
    where id = tirar;
    update public.membros set ficha_id = null, personagem_nome = ''
      where campanha_id = campanha and usuario_id = auth.uid() and ficha_id = tirar;
    perform public.anotar(campanha, tirar, auth.uid(), 'tirou', format('Tirou %s da campanha.', coalesce(nullif(t.dados->>'nome', ''), 'uma ficha')));
  end if;

  if f.campanha_id is distinct from campanha and public.vagas_de_ficha(campanha, auth.uid(), ficha) <= 0 then
    raise exception 'Você já usou todas as fichas liberadas nesta campanha. Troque uma ou peça ao mestre para liberar mais.';
  end if;

  dados_novos := f.dados || jsonb_build_object('campanhaId', campanha, 'atualizadaEm', to_jsonb(agora));
  update public.fichas set campanha_id = campanha, dados = dados_novos, atualizada_em = agora where id = ficha;
  -- Sem personagem ativo ainda? Esta vira a ativa.
  update public.membros set ficha_id = ficha, personagem_nome = left(coalesce(f.dados->>'nome', ''), 120)
    where campanha_id = campanha and usuario_id = auth.uid() and (ficha_id is null or ficha_id = ficha);
  if f.campanha_id is distinct from campanha then
    perform public.anotar(campanha, ficha, auth.uid(), 'entregou', format('Entregou a ficha de %s.', coalesce(nullif(f.dados->>'nome', ''), 'um personagem')));
  end if;
  return dados_novos;
end;
$$;

-- Escolher qual das minhas fichas está em jogo (as outras ficam na reserva)
create or replace function public.escolher_personagem(campanha uuid, ficha uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare n text;
begin
  select dados->>'nome' into n from public.fichas where id = ficha and dono_id = auth.uid() and campanha_id = campanha;
  if not found then raise exception 'Esta ficha não está nesta campanha.'; end if;
  update public.membros set ficha_id = ficha, personagem_nome = left(coalesce(n, ''), 120)
    where campanha_id = campanha and usuario_id = auth.uid();
  perform public.anotar(campanha, ficha, auth.uid(), 'trocou', format('Pôs %s em jogo.', coalesce(nullif(n, ''), 'outra ficha')));
end;
$$;

create or replace function public.pedir_ficha_extra(campanha uuid, motivo text default '') returns bigint
language plpgsql security definer set search_path = '' as $$
declare novo bigint;
begin
  if not public.eh_membro(campanha) or public.eh_mestre(campanha) then raise exception 'Só jogadores pedem fichas extras.'; end if;
  if exists (select 1 from public.pedidos_ficha where campanha_id = campanha and usuario_id = auth.uid() and estado = 'pendente') then
    raise exception 'Você já tem um pedido esperando o mestre.';
  end if;
  insert into public.pedidos_ficha (campanha_id, usuario_id, motivo) values (campanha, auth.uid(), left(coalesce(motivo, ''), 500))
    returning id into novo;
  perform public.anotar(campanha, null, auth.uid(), 'pedido',
    'Pediu mais uma ficha' || case when coalesce(motivo, '') <> '' then ': ' || left(motivo, 300) else '.' end);
  return novo;
end;
$$;

create or replace function public.responder_pedido_ficha(pedido bigint, aceitar boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare p record;
begin
  select * into p from public.pedidos_ficha where id = pedido;
  if p is null or not public.eh_mestre(p.campanha_id) then raise exception 'Pedido não encontrado.'; end if;
  if p.estado <> 'pendente' then raise exception 'Este pedido já foi respondido.'; end if;
  update public.pedidos_ficha set estado = case when aceitar then 'aceito' else 'recusado' end, respondido_em = now() where id = pedido;
  if aceitar then
    update public.membros set fichas_liberadas = least(10, fichas_liberadas + 1)
      where campanha_id = p.campanha_id and usuario_id = p.usuario_id;
  end if;
  perform public.anotar(p.campanha_id, null, p.usuario_id, case when aceitar then 'liberou' else 'recusou' end,
    case when aceitar then 'O mestre liberou mais uma ficha.' else 'O mestre recusou o pedido de mais uma ficha.' end);
end;
$$;

-- O mestre também pode mudar o limite direto (1 a 10)
create or replace function public.definir_fichas_liberadas(campanha uuid, jogador uuid, quantas int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_mestre(campanha) then raise exception 'Só o mestre libera fichas.'; end if;
  if quantas < 1 or quantas > 10 then raise exception 'Escolha de 1 a 10 fichas.'; end if;
  update public.membros set fichas_liberadas = quantas
    where campanha_id = campanha and usuario_id = jogador and papel = 'jogador';
  if not found then raise exception 'Jogador não encontrado nesta campanha.'; end if;
  perform public.anotar(campanha, null, jogador, 'liberou', format('O mestre deixou até %s ficha(s) para este jogador.', quantas));
end;
$$;

revoke all on function public.ver_convite(text), public.entrar_na_campanha(text, int), public.aceitar_pacto(uuid, int),
  public.entregar_ficha(uuid, uuid, uuid), public.escolher_personagem(uuid, uuid), public.pedir_ficha_extra(uuid, text),
  public.responder_pedido_ficha(bigint, boolean), public.definir_fichas_liberadas(uuid, uuid, int) from public, anon;
grant execute on function public.ver_convite(text), public.entrar_na_campanha(text, int), public.aceitar_pacto(uuid, int),
  public.entregar_ficha(uuid, uuid, uuid), public.escolher_personagem(uuid, uuid), public.pedir_ficha_extra(uuid, text),
  public.responder_pedido_ficha(bigint, boolean), public.definir_fichas_liberadas(uuid, uuid, int) to authenticated;

-- Tempo real: pedidos e histórico chegam na hora (a tela também busca de tempos em tempos)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'pedidos_ficha') then
    alter publication supabase_realtime add table public.pedidos_ficha;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'alteracoes_ficha') then
    alter publication supabase_realtime add table public.alteracoes_ficha;
  end if;
end $$;

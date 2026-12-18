-- =====================================================================
-- 002 — Sala da Campanha: campanhas, membros, canais, mensagens e convite
--
-- COMO RODAR: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Precisa da 001 já rodada. Pode rodar de novo sem quebrar.
--
-- ESTUDO APLICADO — o desenho:
--   campanhas  1 ──< membros >── 1 perfis      (papel: mestre | jogador)
--   campanhas  1 ──< canais  1 ──< mensagens
-- Canais: 'geral' e 'voz' (todos da campanha), 'privado' (um jogador +
-- o mestre) e 'mesa' (onde o jogador entrega a ficha ao mestre).
--
-- Segurança: as regras (RLS) perguntam "você é membro desta campanha?"
-- e "você é o mestre?". Essas perguntas viram FUNÇÕES com
-- `security definer` — elas leem a tabela membros sem passar pelas
-- regras dela mesma (senão a regra de membros chamaria a si própria
-- para sempre: recursão infinita).
--
-- Entrar numa campanha NÃO é um insert direto: é a função
-- entrar_na_campanha(codigo), que confere o código do convite.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table if not exists public.campanhas (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null check (char_length(nome) between 1 and 80),
  pacote         text not null default 'fantasia' check (pacote in ('fantasia', 'noir80', 'cyber')),
  descricao      text not null default '' check (char_length(descricao) <= 4000),
  -- A "camada de campanha" do catálogo: classesLiberadas, overrides, itensCustom
  config         jsonb not null default '{}'::jsonb check (pg_column_size(config) < 200000),
  codigo_convite text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  mestre_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  criada_em      timestamptz not null default now(),
  atualizada_em  timestamptz not null default now()
);

create table if not exists public.membros (
  campanha_id     uuid not null references public.campanhas (id) on delete cascade,
  usuario_id      uuid not null references auth.users (id) on delete cascade,
  papel           text not null check (papel in ('mestre', 'jogador')),
  ficha_id        uuid references public.fichas (id) on delete set null,
  personagem_nome text not null default '' check (char_length(personagem_nome) <= 120),
  entrou_em       timestamptz not null default now(),
  primary key (campanha_id, usuario_id)
);
create index if not exists membros_usuario_idx on public.membros (usuario_id);
-- Segundo vínculo, com o PERFIL: permite pedir "membros com o apelido" numa
-- consulta só (o PostgREST junta tabelas seguindo chaves estrangeiras).
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'membros_perfil_fk') then
    alter table public.membros add constraint membros_perfil_fk
      foreign key (usuario_id) references public.perfis (id) on delete cascade;
  end if;
end $$;

create table if not exists public.canais (
  id          uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas (id) on delete cascade,
  tipo        text not null check (tipo in ('geral', 'voz', 'privado', 'mesa')),
  nome        text not null check (char_length(nome) <= 60),
  dono_id     uuid references auth.users (id) on delete cascade,   -- o jogador do 'privado'/'mesa'
  criado_em   timestamptz not null default now(),
  -- um geral e uma voz por campanha; um privado e uma mesa por jogador
  unique nulls not distinct (campanha_id, tipo, dono_id),
  check ((tipo in ('geral', 'voz')) = (dono_id is null))
);

create table if not exists public.mensagens (
  id        bigint generated always as identity primary key,
  canal_id  uuid not null references public.canais (id) on delete cascade,
  autor_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo      text not null default 'texto' check (tipo in ('texto', 'ficha', 'sistema')),
  texto     text not null default '' check (char_length(texto) <= 2000),
  dados     jsonb check (dados is null or pg_column_size(dados) < 20000),
  criada_em timestamptz not null default now()
);
create index if not exists mensagens_canal_idx on public.mensagens (canal_id, id desc);

-- ---------------------------------------------------------------------
-- Perguntas de segurança (funções auxiliares)
-- ---------------------------------------------------------------------
create or replace function public.eh_membro(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros where campanha_id = c and usuario_id = auth.uid());
$$;

create or replace function public.eh_mestre(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros where campanha_id = c and usuario_id = auth.uid() and papel = 'mestre');
$$;

-- Pode ver o canal? Mestre vê todos; jogador vê geral/voz e os SEUS privado/mesa.
create or replace function public.pode_ver_canal(k uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.canais c
    where c.id = k
      and (public.eh_mestre(c.campanha_id)
           or (public.eh_membro(c.campanha_id) and (c.tipo in ('geral', 'voz') or c.dono_id = auth.uid())))
  );
$$;

-- Duas pessoas estão em alguma campanha juntas? (para ver o apelido uma da outra)
create or replace function public.compartilha_campanha(outro uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.membros a join public.membros b on a.campanha_id = b.campanha_id
    where a.usuario_id = auth.uid() and b.usuario_id = outro
  );
$$;

revoke all on function public.eh_membro(uuid), public.eh_mestre(uuid), public.pode_ver_canal(uuid),
  public.compartilha_campanha(uuid) from public, anon;
grant execute on function public.eh_membro(uuid), public.eh_mestre(uuid), public.pode_ver_canal(uuid),
  public.compartilha_campanha(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Ao criar a campanha: o criador vira mestre e nascem os canais Geral e Voz
-- ---------------------------------------------------------------------
create or replace function public.preparar_campanha() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.membros (campanha_id, usuario_id, papel) values (new.id, new.mestre_id, 'mestre');
  insert into public.canais (campanha_id, tipo, nome) values (new.id, 'geral', 'geral'), (new.id, 'voz', 'Sala de voz');
  return new;
end;
$$;
drop trigger if exists ao_criar_campanha on public.campanhas;
create trigger ao_criar_campanha after insert on public.campanhas
  for each row execute function public.preparar_campanha();

-- Mantém atualizada_em em dia
create or replace function public.carimbar_atualizacao() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizada_em := now(); return new; end;
$$;
drop trigger if exists carimbo_campanha on public.campanhas;
create trigger carimbo_campanha before update on public.campanhas
  for each row execute function public.carimbar_atualizacao();

-- ---------------------------------------------------------------------
-- Ações (RPC): chamadas pelo site com supabase.rpc('nome', {...})
-- ---------------------------------------------------------------------

-- Prévia do convite: mostra nome, temática e mestre ANTES de entrar.
create or replace function public.ver_convite(codigo text)
returns table (campanha_id uuid, nome text, pacote text, descricao text, mestre text, ja_sou_membro boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.nome, c.pacote, c.descricao, coalesce(p.apelido, ''),
         exists (select 1 from public.membros m where m.campanha_id = c.id and m.usuario_id = auth.uid())
  from public.campanhas c left join public.perfis p on p.id = c.mestre_id
  where c.codigo_convite = codigo;
$$;

-- Entra como jogador: cria a "mesa" do jogador e avisa no canal geral.
create or replace function public.entrar_na_campanha(codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c_id uuid;
begin
  if auth.uid() is null then raise exception 'É preciso entrar na conta.'; end if;
  select id into c_id from public.campanhas where codigo_convite = codigo;
  if c_id is null then raise exception 'Convite inválido ou expirado.'; end if;
  if exists (select 1 from public.membros where campanha_id = c_id and usuario_id = auth.uid()) then
    return c_id;   -- já é membro: só devolve
  end if;
  insert into public.membros (campanha_id, usuario_id, papel) values (c_id, auth.uid(), 'jogador');
  insert into public.canais (campanha_id, tipo, nome, dono_id)
    values (c_id, 'mesa', 'mesa', auth.uid()) on conflict do nothing;
  insert into public.mensagens (canal_id, autor_id, tipo, texto)
    select k.id, auth.uid(), 'sistema', 'entrou na campanha.'   -- a tela mostra "<nome> entrou na campanha." 
    from public.canais k where k.campanha_id = c_id and k.tipo = 'geral';
  return c_id;
end;
$$;

-- Jogador pede uma conversa privada com o mestre (devolve o canal; não duplica).
create or replace function public.abrir_privado(campanha uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare k uuid;
begin
  if not public.eh_membro(campanha) then raise exception 'Você não está nesta campanha.'; end if;
  if public.eh_mestre(campanha) then raise exception 'O mestre já vê todos os privados.'; end if;
  select id into k from public.canais where campanha_id = campanha and tipo = 'privado' and dono_id = auth.uid();
  if k is null then
    insert into public.canais (campanha_id, tipo, nome, dono_id)
      values (campanha, 'privado', 'privado', auth.uid()) returning id into k;
    -- O aviso chega ao mestre em tempo real (e faz o canal novo aparecer para ele)
    insert into public.mensagens (canal_id, autor_id, tipo, texto)
      values (k, auth.uid(), 'sistema', 'pediu uma conversa privada com o mestre.');
  end if;
  return k;
end;
$$;

-- Mestre gera um código de convite novo (o antigo deixa de funcionar).
create or replace function public.novo_convite(campanha uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare novo text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
begin
  if not public.eh_mestre(campanha) then raise exception 'Só o mestre pode trocar o convite.'; end if;
  update public.campanhas set codigo_convite = novo where id = campanha;
  return novo;
end;
$$;

revoke all on function public.ver_convite(text), public.entrar_na_campanha(text), public.abrir_privado(uuid),
  public.novo_convite(uuid) from public, anon;
grant execute on function public.ver_convite(text), public.entrar_na_campanha(text), public.abrir_privado(uuid),
  public.novo_convite(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Regras de acesso (RLS)
-- ---------------------------------------------------------------------
alter table public.campanhas enable row level security;
alter table public.membros   enable row level security;
alter table public.canais    enable row level security;
alter table public.mensagens enable row level security;

-- CAMPANHAS
drop policy if exists "campanha: membros veem" on public.campanhas;
create policy "campanha: membros veem" on public.campanhas for select to authenticated
  using (public.eh_membro(id));
drop policy if exists "campanha: qualquer um cria a sua" on public.campanhas;
create policy "campanha: qualquer um cria a sua" on public.campanhas for insert to authenticated
  with check (mestre_id = (select auth.uid()));
drop policy if exists "campanha: mestre edita" on public.campanhas;
create policy "campanha: mestre edita" on public.campanhas for update to authenticated
  using (public.eh_mestre(id)) with check (mestre_id = (select auth.uid()));
drop policy if exists "campanha: mestre apaga" on public.campanhas;
create policy "campanha: mestre apaga" on public.campanhas for delete to authenticated
  using (mestre_id = (select auth.uid()));
-- O código do convite e o mestre_id não mudam por update comum
grant select, insert, delete on public.campanhas to authenticated;
grant update (nome, pacote, descricao, config) on public.campanhas to authenticated;

-- MEMBROS
drop policy if exists "membro: ver colegas" on public.membros;
create policy "membro: ver colegas" on public.membros for select to authenticated
  using (public.eh_membro(campanha_id));
drop policy if exists "membro: editar a propria linha" on public.membros;
create policy "membro: editar a propria linha" on public.membros for update to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
drop policy if exists "membro: sair ou mestre remove" on public.membros;
create policy "membro: sair ou mestre remove" on public.membros for delete to authenticated
  using ((usuario_id = (select auth.uid()) and papel = 'jogador')
         or (public.eh_mestre(campanha_id) and papel = 'jogador'));
grant select, delete on public.membros to authenticated;
-- Só dá para mudar QUAL ficha e o nome do personagem — nunca o papel
grant update (ficha_id, personagem_nome) on public.membros to authenticated;

-- CANAIS (criados só pelos gatilhos e funções acima)
drop policy if exists "canal: ver os permitidos" on public.canais;
create policy "canal: ver os permitidos" on public.canais for select to authenticated
  using (public.pode_ver_canal(id));
grant select on public.canais to authenticated;

-- MENSAGENS
drop policy if exists "mensagem: ler nos canais permitidos" on public.mensagens;
create policy "mensagem: ler nos canais permitidos" on public.mensagens for select to authenticated
  using (public.pode_ver_canal(canal_id));
drop policy if exists "mensagem: escrever nos canais permitidos" on public.mensagens;
create policy "mensagem: escrever nos canais permitidos" on public.mensagens for insert to authenticated
  with check (autor_id = (select auth.uid()) and tipo in ('texto', 'ficha') and public.pode_ver_canal(canal_id));
drop policy if exists "mensagem: apagar as proprias" on public.mensagens;
create policy "mensagem: apagar as proprias" on public.mensagens for delete to authenticated
  using (autor_id = (select auth.uid()));
grant select, insert, delete on public.mensagens to authenticated;

-- PERFIS: agora colegas de campanha veem o apelido uns dos outros
drop policy if exists "perfil: ver colegas de campanha" on public.perfis;
create policy "perfil: ver colegas de campanha" on public.perfis for select to authenticated
  using (public.compartilha_campanha(id));

-- FICHAS: o mestre lê as fichas ligadas à campanha dele (só leitura)
drop policy if exists "ficha: mestre ve as da campanha" on public.fichas;
create policy "ficha: mestre ve as da campanha" on public.fichas for select to authenticated
  using (campanha_id is not null and public.eh_mestre(campanha_id));

-- Obs.: fichas.campanha_id NÃO vira chave estrangeira de propósito: a ficha
-- pode apontar para uma campanha que só existe no aparelho do mestre (a
-- página Campanhas), e a sincronia não pode quebrar por isso. Se a campanha
-- for apagada na nuvem, a ficha só deixa de aparecer para o mestre.

revoke all on public.campanhas, public.membros, public.canais, public.mensagens from anon;

-- ---------------------------------------------------------------------
-- Tempo real: o site "assina" estas tabelas e recebe as novidades na hora.
-- O Realtime respeita as regras acima (cada um só recebe o que pode ver).
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mensagens') then
    alter publication supabase_realtime add table public.mensagens;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'membros') then
    alter publication supabase_realtime add table public.membros;
  end if;
end $$;

-- =====================================================================
-- Testes das regras da Sala (migração 002). Três pessoas:
--   Mestra (aaaa…), Jogador (bbbb…) e Intrusa (cccc…), que não foi convidada.
-- Cada bloco "como X" troca quem está "logado" (auth.uid) e o papel do banco.
-- Se uma regra falhar, o psql para com a mensagem do ASSERT.
-- =====================================================================
\set ON_ERROR_STOP 1
reset role;
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'mestra@exemplo.com'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'jogador@exemplo.com'),
  ('cccccccc-0000-4000-8000-000000000003', 'intrusa@exemplo.com');

-- Visitante sem conta não lê nada
set role anon;
do $$ begin
  begin perform 1 from public.campanhas; raise exception 'anon leu campanhas';
  exception when insufficient_privilege then null; end;
end $$;

-- ---------- como MESTRA: cria campanha ----------
reset role; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
insert into public.campanhas (id, nome, pacote) values ('11111111-0000-4000-8000-000000000000', 'A Casa Abandonada', 'noir80');
do $$ begin
  assert (select count(*) from public.membros) = 1, 'mestra deveria ser membro automático';
  assert (select papel from public.membros) = 'mestre', 'papel deveria ser mestre';
  assert (select count(*) from public.canais) = 2, 'deveriam nascer geral + voz';
  assert (select length(codigo_convite) from public.campanhas) = 10, 'código de convite';
end $$;
-- não dá para criar campanha em nome de outra pessoa
do $$ begin
  begin insert into public.campanhas (nome, mestre_id) values ('falsa', 'bbbbbbbb-0000-4000-8000-000000000002');
        raise exception 'criou campanha em nome de outro';
  exception when insufficient_privilege then null; end;
end $$;
-- não dá para mudar o código do convite por update comum
do $$ begin
  begin update public.campanhas set codigo_convite = 'abc'; raise exception 'mudou o código direto';
  exception when insufficient_privilege then null; end;
end $$;
reset role; update public.campanhas set codigo_convite = 'convite123'; -- fixa o código para os testes

-- ---------- como INTRUSA: não vê nada, convite errado falha ----------
select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-000000000003', false); set role authenticated;
do $$ begin
  assert (select count(*) from public.campanhas) = 0, 'intrusa viu campanha';
  assert (select count(*) from public.canais) = 0, 'intrusa viu canais';
  assert (select count(*) from public.ver_convite('errado')) = 0, 'convite errado mostrou algo';
  begin perform public.entrar_na_campanha('errado', 1); raise exception 'entrou com código errado';
  exception when raise_exception then
    if sqlerrm not like 'Convite%' then raise; end if;
  end;
  begin insert into public.membros (campanha_id, usuario_id, papel)
          values ('11111111-0000-4000-8000-000000000000', auth.uid(), 'mestre');
        raise exception 'intrusa se inseriu como mestre';
  exception when insufficient_privilege then null; end;
end $$;

-- ---------- como JOGADOR: prévia e entrada pelo convite ----------
reset role; select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
do $$ declare r record; begin
  select * into r from public.ver_convite('convite123');
  assert r.nome = 'A Casa Abandonada' and r.mestre = 'mestra' and not r.ja_sou_membro, 'prévia do convite';
  assert public.entrar_na_campanha('convite123', 1) = '11111111-0000-4000-8000-000000000000', 'entrada';
  assert public.entrar_na_campanha('convite123', 1) = '11111111-0000-4000-8000-000000000000', 'entrar 2x não quebra';
  assert (select count(*) from public.membros) = 2, 'jogador vê os 2 membros';
  assert (select papel from public.membros where usuario_id = auth.uid()) = 'jogador', 'entra como jogador';
  assert (select count(*) from public.canais) = 3, 'jogador vê geral, voz e a própria mesa';
  assert (select count(*) from public.mensagens where tipo = 'sistema') = 1, 'aviso de entrada no geral';
  assert (select count(*) from public.perfis) = 2, 'vê o apelido da mestra';
end $$;
-- jogador não se promove a mestre
do $$ begin
  begin update public.membros set papel = 'mestre' where usuario_id = auth.uid(); raise exception 'virou mestre';
  exception when insufficient_privilege then null; end;
end $$;
-- jogador não edita a campanha: nome, temática, descrição, regras (classes, itens)
update public.campanhas set nome = 'hackeada', pacote = 'cyber', descricao = 'x',
  config = '{"itensCustom": [], "classesLiberadas": ["mago"], "overrides": {"classes": {"mago": {"nome": "Hacker"}}}}';
do $$ begin
  assert (select nome from public.campanhas) = 'A Casa Abandonada', 'jogador editou o nome';
  assert (select pacote from public.campanhas) = 'noir80', 'jogador trocou a temática';
  assert (select config from public.campanhas) = '{}'::jsonb, 'jogador mexeu nas regras/itens';
end $$;
-- nem apagar a campanha, nem mudar o mestre, nem criar canais
delete from public.campanhas;
do $$ begin
  assert (select count(*) from public.campanhas) = 1, 'jogador apagou a campanha';
  begin update public.campanhas set mestre_id = auth.uid(); raise exception 'jogador virou dono';
  exception when insufficient_privilege then null; end;
  begin insert into public.canais (campanha_id, tipo, nome) values ('11111111-0000-4000-8000-000000000000', 'geral', 'outro');
        raise exception 'jogador criou canal';
  exception when insufficient_privilege then null; end;
  begin update public.membros set papel = 'mestre'; raise exception 'jogador mexeu no papel';
  exception when insufficient_privilege then null; end;
end $$;
-- jogador não troca o convite
do $$ begin
  begin perform public.novo_convite('11111111-0000-4000-8000-000000000000'); raise exception 'jogador trocou o convite';
  exception when raise_exception then if sqlerrm not like 'Só o mestre%' then raise; end if; end;
end $$;
-- fala no geral, abre privado, liga a ficha
insert into public.mensagens (canal_id, texto)
  select id, 'Olá, mesa!' from public.canais where tipo = 'geral';
do $$ begin
  begin insert into public.mensagens (canal_id, tipo, texto)
          select id, 'sistema', 'falso aviso' from public.canais where tipo = 'geral';
        raise exception 'jogador escreveu mensagem de sistema';
  exception when insufficient_privilege then null; end;
  begin insert into public.mensagens (canal_id, autor_id, texto)
          select id, 'aaaaaaaa-0000-4000-8000-000000000001', 'me passando pela mestra' from public.canais where tipo = 'geral';
        raise exception 'jogador escreveu em nome da mestra';
  exception when insufficient_privilege then null; end;
end $$;
select public.abrir_privado('11111111-0000-4000-8000-000000000000');
select public.abrir_privado('11111111-0000-4000-8000-000000000000'); -- não duplica
insert into public.mensagens (canal_id, texto)
  select id, 'Mestra, posso ser um lobisomem?' from public.canais where tipo = 'privado';
insert into public.fichas (id, nome, template_id, campanha_id, dados, criada_em, atualizada_em)
  values ('dddddddd-0000-4000-8000-000000000004', 'Rita Valente', 'noir80', '11111111-0000-4000-8000-000000000000',
          '{"nome":"Rita Valente"}', now(), now());
update public.membros set ficha_id = 'dddddddd-0000-4000-8000-000000000004', personagem_nome = 'Rita Valente'
  where usuario_id = auth.uid();
do $$ begin
  assert (select count(*) from public.canais) = 4, 'geral, voz, mesa e privado';
  assert (select count(*) from public.mensagens m join public.canais k on k.id = m.canal_id
          where k.tipo = 'privado' and m.tipo = 'sistema') = 1, 'um aviso só no privado (abrir 2x não repete)';
  assert (select personagem_nome from public.membros where usuario_id = auth.uid()) = 'Rita Valente', 'nome do personagem';
end $$;

-- ---------- de volta à INTRUSA: entra, mas não vê o privado do jogador ----------
reset role; select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-000000000003', false); set role authenticated;
select public.entrar_na_campanha('convite123', 1);
do $$ begin
  assert (select count(*) from public.canais) = 3, 'intrusa só vê geral, voz e a própria mesa';
  assert not exists (select 1 from public.mensagens where texto like '%lobisomem%'), 'intrusa leu o privado';
  assert (select count(*) from public.fichas) = 0, 'intrusa viu a ficha do jogador';
end $$;
-- não consegue escrever num canal que não vê
do $$ declare k uuid; begin
  reset role;
  select id into k from public.canais where tipo = 'privado';
  set role authenticated;
  begin insert into public.mensagens (canal_id, texto) values (k, 'invasão'); raise exception 'escreveu no privado alheio';
  exception when insufficient_privilege then null; end;
end $$;
-- não expulsa ninguém
delete from public.membros where usuario_id = 'bbbbbbbb-0000-4000-8000-000000000002';
-- sai da campanha
delete from public.membros where usuario_id = auth.uid();
do $$ begin assert (select count(*) from public.campanhas) = 0, 'saiu mas ainda vê'; end $$;

-- ---------- MESTRA: vê tudo, inclusive a ficha e o privado ----------
reset role; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
do $$ begin
  assert (select count(*) from public.membros) = 2, 'jogador continua (intrusa não o expulsou; ela saiu)';
  assert exists (select 1 from public.mensagens where texto like '%lobisomem%'), 'mestra lê o privado';
  assert (select dados->>'nome' from public.fichas where id = 'dddddddd-0000-4000-8000-000000000004') = 'Rita Valente', 'mestra lê a ficha';
  assert length(public.novo_convite('11111111-0000-4000-8000-000000000000')) = 10, 'novo convite';
  assert (select count(*) from public.ver_convite('convite123')) = 0, 'convite antigo morreu';
end $$;
-- mestra edita as regras (o que o jogador não conseguiu)
update public.campanhas set config = '{"classesLiberadas": ["ladino"]}' where id = '11111111-0000-4000-8000-000000000000';
do $$ begin assert (select config->'classesLiberadas'->>0 from public.campanhas where id = '11111111-0000-4000-8000-000000000000') = 'ladino', 'mestra não editou'; end $$;
-- mestra não altera a ficha do jogador fora do pacto (migração 005: o banco recusa)
do $$ begin
  begin update public.fichas set nome = 'mudado'; raise exception 'mestra mudou o nome da ficha';
  exception when raise_exception then if sqlerrm not like 'O mestre não pode%' then raise; end if; end;
  assert (select nome from public.fichas) = 'Rita Valente', 'mestra alterou ficha alheia';
  begin delete from public.membros where usuario_id = auth.uid(); exception when others then null; end;
  assert exists (select 1 from public.membros where usuario_id = auth.uid()), 'mestra não pode sair (apagaria a campanha órfã)';
end $$;
-- mestra expulsa o jogador
delete from public.membros where usuario_id = 'bbbbbbbb-0000-4000-8000-000000000002';
do $$ begin assert (select count(*) from public.membros) = 1, 'mestra expulsou'; end $$;
-- membros com apelido numa consulta só (como o site pede)
do $$ begin
  assert (select p.apelido from public.membros m join public.perfis p on p.id = m.usuario_id) = 'mestra', 'apelido';
end $$;
-- apagar a campanha: canais e mensagens vão junto; a ficha continua do jogador
delete from public.campanhas;
reset role;
do $$ begin
  assert (select count(*) from public.fichas) = 1, 'a ficha do jogador sumiu';
  assert (select count(*) from public.canais) = 0 and (select count(*) from public.mensagens) = 0, 'cascata';
end $$;

-- LIÇÃO: insert ... RETURNING (o .select() do supabase-js) FALHA aqui, porque a
-- regra de leitura é conferida antes do gatilho tornar a pessoa membro.
-- Por isso o site gera o id no navegador e cria SEM pedir a linha de volta.
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
do $$ declare x uuid; begin
  begin insert into public.campanhas (nome) values ('Com retorno') returning id into x;
        raise exception 'returning passou (a lição mudou?)';
  exception when insufficient_privilege then null; end;
end $$;
insert into public.campanhas (id, nome) values ('22222222-0000-4000-8000-000000000000', 'Sem retorno');
do $$ begin assert (select nome from public.campanhas where id = '22222222-0000-4000-8000-000000000000') = 'Sem retorno', 'criar sem retorno'; end $$;
reset role;

select 'TODOS OS TESTES DA SALA PASSARAM' as resultado;

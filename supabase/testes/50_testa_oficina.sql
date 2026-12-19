-- =====================================================================
-- Testes da Oficina do Mestre (migração 007).
-- Mestra (aaaa…), Jogador (bbbb…), Intrusa (cccc…).
-- =====================================================================
\set ON_ERROR_STOP 1
reset role;
delete from public.campanhas;
delete from public.fichas;

-- MESTRA prepara a sessão na Oficina
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
insert into public.campanhas (id, nome, pacote) values ('99999999-0000-4000-8000-000000000000', 'Oficina', 'fantasia');
insert into public.campanhas (id, nome, pacote) values ('99999999-0000-4000-8000-00000000ffff', 'Outra', 'fantasia');
insert into public.sessoes (id, campanha_id, titulo) values
  ('99999999-0000-4000-8000-0000000000a1', '99999999-0000-4000-8000-000000000000', 'A crise em Arthen'),
  ('99999999-0000-4000-8000-0000000000a9', '99999999-0000-4000-8000-00000000ffff', 'De outra campanha');
insert into public.conteudos (id, campanha_id, tipo, nome, icone, descricao, dados) values
  ('99999999-0000-4000-8000-0000000000c1', '99999999-0000-4000-8000-000000000000', 'cenario', 'Mercado de Arthen', '🏪', 'Barracas e poeira.', '{}'),
  ('99999999-0000-4000-8000-0000000000c2', '99999999-0000-4000-8000-000000000000', 'npc', 'Duarte, o Mercador', '🧔', 'Desconfiado.', '{"papel":"Comerciante","segredo":"deve ao culto"}'),
  ('99999999-0000-4000-8000-0000000000c3', '99999999-0000-4000-8000-000000000000', 'evento', 'Tempestade de areia', '🌪', 'O céu fica laranja.', '{}'),
  ('99999999-0000-4000-8000-0000000000c4', '99999999-0000-4000-8000-000000000000', 'dinamica', 'Roubo ao mercador', '🫳', '', '{"pericia":"Prestidigitação","cd":"14"}'),
  ('99999999-0000-4000-8000-0000000000c9', '99999999-0000-4000-8000-00000000ffff', 'npc', 'NPC de outra', '', '', '{}');
insert into public.cenas (id, campanha_id, sessao_id, titulo, icone, descricao, cenario_id, ordem) values
  ('99999999-0000-4000-8000-0000000000e1', '99999999-0000-4000-8000-000000000000', '99999999-0000-4000-8000-0000000000a1',
   'Rua dos Mercadores', '🏪', 'O coração comercial da cidade.', '99999999-0000-4000-8000-0000000000c1', 99);
insert into public.cenas (id, campanha_id, sessao_id, titulo) values
  ('99999999-0000-4000-8000-0000000000e2', '99999999-0000-4000-8000-000000000000', '99999999-0000-4000-8000-0000000000a1', 'O Lar do Ferreiro');
insert into public.cenas_conteudos (cena_id, conteudo_id) values
  ('99999999-0000-4000-8000-0000000000e1', '99999999-0000-4000-8000-0000000000c2'),
  ('99999999-0000-4000-8000-0000000000e1', '99999999-0000-4000-8000-0000000000c3'),
  ('99999999-0000-4000-8000-0000000000e1', '99999999-0000-4000-8000-0000000000c4');
insert into public.notas_mestre (sessao_id, campanha_id, texto) values
  ('99999999-0000-4000-8000-0000000000a1', '99999999-0000-4000-8000-000000000000', 'Duarte pode virar aliado.');
do $$ begin
  assert (select array_agg(ordem order by ordem) from public.cenas where sessao_id = '99999999-0000-4000-8000-0000000000a1') = '{1,2}', 'ordem automática';
  assert (select count(*) from public.registros) = 0, 'preparo não é registrado';
  -- cena em sessão de outra campanha
  begin insert into public.cenas (campanha_id, sessao_id, titulo) values
    ('99999999-0000-4000-8000-000000000000', '99999999-0000-4000-8000-0000000000a9', 'Errada'); raise exception 'cena trocou de campanha';
  exception when raise_exception then if sqlerrm not like 'A cena precisa%' then raise; end if; end;
  -- um NPC como cenário não vale
  begin update public.cenas set cenario_id = '99999999-0000-4000-8000-0000000000c2' where id = '99999999-0000-4000-8000-0000000000e2';
    raise exception 'npc virou cenário';
  exception when raise_exception then if sqlerrm not like 'O cenário%' then raise; end if; end;
  -- ligar conteúdo de outra campanha
  begin insert into public.cenas_conteudos values ('99999999-0000-4000-8000-0000000000e1', '99999999-0000-4000-8000-0000000000c9');
    raise exception 'ligou conteúdo de outra campanha';
  exception when insufficient_privilege then null; end;
  -- mostrar_em só pela função; e só com a sessão ao vivo
  begin update public.cenas set mostrada_em = now(); raise exception 'mudou mostrada_em direto';
  exception when insufficient_privilege then null; end;
  begin perform public.mostrar_cena('99999999-0000-4000-8000-0000000000e1'); raise exception 'mostrou no preparo';
  exception when raise_exception then if sqlerrm not like 'Comece a sessão%' then raise; end if; end;
  begin perform public.lancar_na_mesa('99999999-0000-4000-8000-0000000000c3'); raise exception 'lançou no preparo';
  exception when raise_exception then if sqlerrm not like 'Comece a sessão%' then raise; end if; end;
  begin perform public.lancar_na_mesa('99999999-0000-4000-8000-0000000000c2'); raise exception 'lançou um NPC';
  exception when raise_exception then if sqlerrm not like 'Só eventos%' then raise; end if; end;
  begin update public.conteudos set tipo = 'item' where id = '99999999-0000-4000-8000-0000000000c2'; raise exception 'trocou o tipo';
  exception when raise_exception then null; end;
end $$;
reset role; update public.campanhas set codigo_convite = 'oficina123' where id = '99999999-0000-4000-8000-000000000000';

-- JOGADOR entra: não vê NADA da Oficina
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
select public.entrar_na_campanha('oficina123', 1);
do $$ begin
  assert (select count(*) from public.conteudos) + (select count(*) from public.cenas) + (select count(*) from public.cenas_conteudos)
       + (select count(*) from public.notas_mestre) = 0, 'jogador viu a Oficina';
  assert public.cena_atual('99999999-0000-4000-8000-000000000000') is null, 'cena antes da hora';
  begin insert into public.conteudos (campanha_id, tipo, nome) values ('99999999-0000-4000-8000-000000000000', 'npc', 'Pirata');
    raise exception 'jogador criou NPC';
  exception when insufficient_privilege then null; end;
  begin perform public.mostrar_cena('99999999-0000-4000-8000-0000000000e1'); raise exception 'jogador mostrou cena';
  exception when raise_exception then if sqlerrm not like 'Cena não%' then raise; end if; end;
end $$;

-- MESTRA começa a sessão, mostra a cena e lança o evento e a dinâmica
reset role; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
do $$ begin
  perform public.comecar_sessao('99999999-0000-4000-8000-0000000000a1');
  perform public.mostrar_cena('99999999-0000-4000-8000-0000000000e1');
  perform public.lancar_na_mesa('99999999-0000-4000-8000-0000000000c3');
  perform public.lancar_na_mesa('99999999-0000-4000-8000-0000000000c4');
  assert (select count(*) from public.registros where aba = 'momentos' and tipo in ('cena', 'evento', 'dinamica')) = 3, 'três momentos';
  assert exists (select 1 from public.registros where tipo = 'dinamica' and texto like '%teste de Prestidigitação (CD 14)%'), 'texto da dinâmica';
  assert exists (select 1 from public.mensagens where texto = 'abriu a cena “Rua dos Mercadores”.'), 'aviso na conversa';
end $$;

-- JOGADOR vê a cena atual (sem segredos) e os momentos, mas não a biblioteca
reset role; select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
do $$ declare j jsonb := public.cena_atual('99999999-0000-4000-8000-000000000000'); begin
  assert j->>'titulo' = 'Rua dos Mercadores' and j->>'cenario' = 'Mercado de Arthen', 'cena atual';
  assert j::text not like '%culto%', 'vazou segredo';
  assert (select count(*) from public.registros where aba = 'momentos') >= 3, 'jogador vê os momentos';
  assert (select count(*) from public.conteudos) = 0, 'biblioteca escondida';
end $$;

-- INTRUSA: nada
reset role; select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-000000000003', false); set role authenticated;
do $$ begin
  assert public.cena_atual('99999999-0000-4000-8000-000000000000') is null, 'intrusa viu a cena';
  assert (select count(*) from public.conteudos) + (select count(*) from public.cenas) + (select count(*) from public.notas_mestre) = 0, 'intrusa viu algo';
end $$;

-- Apagar a sessão (pelo dono do banco) leva as cenas e a nota junto
reset role;
delete from public.sessoes where id = '99999999-0000-4000-8000-0000000000a1';
do $$ begin
  assert (select count(*) from public.cenas) = 0 and (select count(*) from public.notas_mestre) = 0, 'cascata';
  assert (select count(*) from public.conteudos where campanha_id = '99999999-0000-4000-8000-000000000000') = 4, 'biblioteca fica';
end $$;
select 'TODOS OS TESTES DA OFICINA PASSARAM' as resultado;

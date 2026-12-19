-- =====================================================================
-- Testes das sessões, registros, rolagens e diário (migração 006).
-- Mestra (aaaa…), Jogador (bbbb…), Intrusa (cccc…).
-- =====================================================================
\set ON_ERROR_STOP 1
reset role;
delete from public.campanhas;
delete from public.fichas;

select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
insert into public.campanhas (id, nome, pacote, pacto) values ('88888888-0000-4000-8000-000000000000', 'Sessões', 'fantasia',
  '{"vida": true, "itens": false, "atributos": false, "acordos": ""}');
insert into public.sessoes (id, campanha_id, titulo) values
  ('88888888-0000-4000-8000-0000000000a1', '88888888-0000-4000-8000-000000000000', 'A taverna'),
  ('88888888-0000-4000-8000-0000000000a2', '88888888-0000-4000-8000-000000000000', 'A ponte');
insert into public.mapas (id, campanha_id, nome, imagem_path, largura, altura) values
  ('88888888-0000-4000-8000-0000000000b1', '88888888-0000-4000-8000-000000000000', 'Taverna',
   '88888888-0000-4000-8000-000000000000/88888888-0000-4000-8000-0000000000b1.jpg', 1400, 980);
do $$ begin
  assert (select array_agg(numero order by numero) from public.sessoes) = '{1,2}', 'numeração automática';
  assert (select count(*) from public.registros) = 0, 'preparo não é registrado';
  begin update public.sessoes set estado = 'ao_vivo'; raise exception 'mudou o estado direto';
  exception when insufficient_privilege then null; end;
end $$;
reset role; update public.campanhas set codigo_convite = 'sessoes123';

-- JOGADOR entra: não vê sessões em preparo
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
select public.entrar_na_campanha('sessoes123', 1);
insert into public.fichas (id, nome, template_id, dados) values
  ('88888888-0000-4000-8000-0000000000f1', 'Rita', 'fantasia-5e', '{"nome":"Rita","recursos":{"pv":{"atual":20,"max":20}}}');
select public.entregar_ficha('88888888-0000-4000-8000-000000000000', '88888888-0000-4000-8000-0000000000f1');
do $$ begin
  assert (select count(*) from public.sessoes) = 0, 'jogador viu sessão em preparo';
  begin perform public.comecar_sessao('88888888-0000-4000-8000-0000000000a1'); raise exception 'jogador começou sessão';
  exception when raise_exception then if sqlerrm not like 'Sessão não%' then raise; end if; end;
  begin insert into public.sessoes (campanha_id) values ('88888888-0000-4000-8000-000000000000'); raise exception 'jogador criou sessão';
  exception when insufficient_privilege then null; end;
end $$;

-- MESTRA começa a sessão 1 e joga
reset role; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
do $$ declare r jsonb; begin
  perform public.comecar_sessao('88888888-0000-4000-8000-0000000000a1');
  begin perform public.comecar_sessao('88888888-0000-4000-8000-0000000000a2'); raise exception 'duas ao vivo';
  exception when raise_exception then if sqlerrm not like 'Já existe%' then raise; end if; end;
  perform public.por_mapa_na_mesa('88888888-0000-4000-8000-0000000000b1');
  assert (select count(*) from public.registros where aba = 'mapas' and tipo = 'abriu') = 1, 'abrir mapa registrado';
  assert exists (select 1 from public.mapas_sessoes where sessao_id = '88888888-0000-4000-8000-0000000000a1'), 'mapa ligado à sessão';
  insert into public.registros (campanha_id, sessao_id, aba, texto) values
    ('88888888-0000-4000-8000-000000000000', '88888888-0000-4000-8000-0000000000a1', 'momentos', 'O grupo chegou à taverna do Javali.');
  insert into public.registros (campanha_id, sessao_id, aba, texto, visivel) values
    ('88888888-0000-4000-8000-000000000000', '88888888-0000-4000-8000-0000000000a1', 'momentos', 'O taverneiro é um espião.', false);
  -- dano no jogador vira registro de alteração
  update public.fichas set dados = jsonb_set(dados, '{recursos,pv,atual}', '13') where id = '88888888-0000-4000-8000-0000000000f1';
  assert (select count(*) from public.registros where aba = 'alteracoes' and tipo = 'mestre_editou') = 1, 'alteração registrada';
  -- rolagem secreta e rolagem aberta
  r := public.rolar('88888888-0000-4000-8000-000000000000', '1d20+3', 'Percepção do taverneiro', null, true, true);
  assert (r->>'secreta')::boolean and (r->>'total')::int between 4 and 23, 'rolagem secreta';
  r := public.rolar('88888888-0000-4000-8000-000000000000', '2d6+1d4-1', 'Dano do goblin');
  assert jsonb_array_length(r->'partes') = 3 and (r->>'total')::int between 2 and 15, 'expressão composta';
  assert (r->>'sessao_id') = '88888888-0000-4000-8000-0000000000a1', 'rolagem na sessão ao vivo';
  begin perform public.rolar_expressao('1d20; drop table x'); raise exception 'aceitou lixo';
  exception when raise_exception then if sqlerrm not like 'Rolagem inválida%' then raise; end if; end;
  begin perform public.rolar_expressao('500d6'); raise exception 'aceitou 500 dados';
  exception when raise_exception then if sqlerrm not like 'Muitos dados%' then raise; end if; end;
end $$;

-- JOGADOR: vê a sessão, os registros visíveis, a rolagem aberta (não a secreta)
reset role; select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
do $$ declare r jsonb; begin
  assert (select count(*) from public.sessoes) = 1, 'jogador vê só a sessão ao vivo';
  assert (select count(*) from public.registros where texto like '%espião%') = 0, 'jogador viu registro escondido';
  assert (select count(*) from public.registros where texto like '%Javali%') = 1, 'jogador vê o momento';
  assert (select count(*) from public.registros where tipo = 'mapa_criado') = 0, 'criação de mapa fica com o mestre';
  assert (select count(*) from public.rolagens) = 1, 'jogador vê só a rolagem aberta do mestre';
  begin insert into public.rolagens (campanha_id, expressao, partes, total) values ('88888888-0000-4000-8000-000000000000', '1d20', '[]', 20);
        raise exception 'jogador inventou rolagem';
  exception when insufficient_privilege then null; end;
  begin perform public.rolar('88888888-0000-4000-8000-000000000000', '1d20', '', null, true, true); raise exception 'jogador rolou secreto';
  exception when raise_exception then if sqlerrm not like 'Só o mestre%' then raise; end if; end;
  -- para a mesa = oficial
  r := public.rolar('88888888-0000-4000-8000-000000000000', '1d20+5', 'Furtividade', '88888888-0000-4000-8000-0000000000f1', true);
  assert (r->>'oficial')::boolean and r->>'id' is not null, 'rolagem oficial gravada';
  -- não oficial e sem guardar: não fica gravada
  r := public.rolar('88888888-0000-4000-8000-000000000000', '1d20', 'treino', null, false);
  assert r->>'id' is null and not (r->>'guardada')::boolean, 'não oficial sem guardar';
  update public.membros set guardar_rolagens = true where usuario_id = auth.uid();
  r := public.rolar('88888888-0000-4000-8000-000000000000', '1d20', 'treino', '88888888-0000-4000-8000-0000000000f1', false);
  assert (r->>'guardada')::boolean and not (r->>'oficial')::boolean, 'não oficial guardada no diário';
  -- diário do personagem
  insert into public.diario_personagem (campanha_id, ficha_id, texto) values
    ('88888888-0000-4000-8000-000000000000', '88888888-0000-4000-8000-0000000000f1', 'Rita desconfia do taverneiro.');
  assert (select sessao_id from public.diario_personagem) = '88888888-0000-4000-8000-0000000000a1', 'diário carimbado com a sessão';
  begin insert into public.registros (campanha_id, sessao_id, aba, texto) values ('88888888-0000-4000-8000-000000000000', '88888888-0000-4000-8000-0000000000a1', 'momentos', 'hack');
        raise exception 'jogador escreveu momento';
  exception when insufficient_privilege then null; end;
end $$;

-- MESTRA: vê a oficial do jogador, não a de treino; revela a secreta; encerra
reset role; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
do $$ begin
  assert (select count(*) from public.rolagens where not oficial) = 0, 'mestra viu rolagem de treino do jogador';
  assert (select count(*) from public.rolagens where rotulo = 'Furtividade') = 1, 'mestra vê a oficial do jogador';
  assert (select count(*) from public.diario_personagem) = 1, 'mestra lê o diário do personagem';
  perform public.revelar_rolagem((select id from public.rolagens where secreta));
  perform public.encerrar_sessao('88888888-0000-4000-8000-0000000000a1', 'O grupo descobriu o espião.');
  assert (select estado from public.sessoes where numero = 1) = 'encerrada', 'encerrou';
  perform public.por_mapa_na_mesa('88888888-0000-4000-8000-0000000000b1');
  update public.mapas set ativo = false;
  assert (select count(*) from public.registros where aba = 'mapas') = 1, 'fora da sessão não registra';
  delete from public.sessoes where numero = 1;   -- já começou: a regra não deixa apagar (0 linhas)
  assert (select count(*) from public.sessoes) = 2, 'apagou sessão que já começou';
end $$;

-- JOGADOR: agora vê a secreta revelada e o resumo
reset role; select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
do $$ begin
  assert (select count(*) from public.rolagens where secreta) = 1, 'secreta revelada aparece';
  assert (select resumo from public.sessoes) = 'O grupo descobriu o espião.', 'resumo visível';
end $$;

-- INTRUSA: nada
reset role; select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-000000000003', false); set role authenticated;
do $$ begin
  assert (select count(*) from public.sessoes) + (select count(*) from public.registros) + (select count(*) from public.rolagens)
       + (select count(*) from public.diario_personagem) = 0, 'intrusa viu algo';
  begin perform public.rolar('88888888-0000-4000-8000-000000000000', '1d20'); raise exception 'intrusa rolou';
  exception when raise_exception then null; end;
end $$;
reset role;
select 'TODOS OS TESTES DAS SESSÕES PASSARAM' as resultado;

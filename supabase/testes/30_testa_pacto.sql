-- =====================================================================
-- Testes do pacto e das fichas por jogador (migração 005).
-- Mestra (aaaa…) cria uma campanha que deixa mexer na VIDA e nos ITENS,
-- mas NÃO nos atributos. Jogador (bbbb…) entra concordando.
-- =====================================================================
\set ON_ERROR_STOP 1
reset role;
delete from public.campanhas;
delete from public.fichas;

-- ---------- MESTRA cria a campanha com pacto ----------
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
insert into public.campanhas (id, nome, pacote, pacto) values ('55555555-0000-4000-8000-000000000000', 'Pacto', 'fantasia',
  '{"atributos": false, "vida": true, "itens": true, "acordos": "Roubos valem."}');
do $$ begin
  assert (select pacto_versao from public.campanhas) = 1, 'versão inicial 1';
  assert (select pacto_aceito from public.membros where usuario_id = auth.uid()) = 1, 'mestra aceita o próprio pacto';
  begin update public.campanhas set pacto_versao = 9; raise exception 'mudou a versão direto';
  exception when insufficient_privilege then null; end;
end $$;
reset role; update public.campanhas set codigo_convite = 'pacto12345';

-- ---------- JOGADOR: sem concordar não entra ----------
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
do $$ declare r record; begin
  select * into r from public.ver_convite('pacto12345');
  assert (r.pacto->>'vida')::boolean and r.pacto_versao = 1, 'convite mostra o pacto';
  begin perform public.entrar_na_campanha('pacto12345'); raise exception 'entrou sem concordar';
  exception when raise_exception then if sqlerrm not like 'Leia e aceite%' then raise; end if; end;
  begin perform public.entrar_na_campanha('pacto12345', 7); raise exception 'entrou com versão errada';
  exception when raise_exception then if sqlerrm not like '%mudar o pacto%' then raise; end if; end;
  assert public.entrar_na_campanha('pacto12345', 1) = '55555555-0000-4000-8000-000000000000', 'entra concordando';
  assert (select pacto_aceito from public.membros where usuario_id = auth.uid()) = 1, 'aceite gravado';
  assert (select fichas_liberadas from public.membros where usuario_id = auth.uid()) = 1, 'começa com 1 ficha';
end $$;

-- Duas fichas do jogador na nuvem
insert into public.fichas (id, nome, template_id, dados) values
  ('d1000000-0000-4000-8000-000000000001', 'Rita', 'fantasia-5e',
   '{"nome":"Rita","atributos":{"for":16,"des":12},"recursos":{"pv":{"atual":28,"max":28},"pvTemp":{"atual":0,"max":0}},"tabelas":{"inventario":[{"item":"Espada","qtd":1}],"ataques":[]},"textos":{"historia":"x"}}'),
  ('d1000000-0000-4000-8000-000000000002', 'Bruno', 'fantasia-5e', '{"nome":"Bruno","atributos":{"for":10}}');
do $$ declare d jsonb; begin
  d := public.entregar_ficha('55555555-0000-4000-8000-000000000000', 'd1000000-0000-4000-8000-000000000001');
  assert d->>'campanhaId' = '55555555-0000-4000-8000-000000000000', 'entregou e devolveu os dados';
  assert (select ficha_id from public.membros where usuario_id = auth.uid()) = 'd1000000-0000-4000-8000-000000000001', 'virou a ativa';
  -- a segunda passa do limite
  begin perform public.entregar_ficha('55555555-0000-4000-8000-000000000000', 'd1000000-0000-4000-8000-000000000002');
        raise exception 'passou do limite';
  exception when raise_exception then if sqlerrm not like 'Você já usou%' then raise; end if; end;
  -- caminho da sincronia: ligar direto não dá erro, mas a ficha fica sem campanha
  update public.fichas set campanha_id = '55555555-0000-4000-8000-000000000000' where id = 'd1000000-0000-4000-8000-000000000002';
  assert (select campanha_id from public.fichas where id = 'd1000000-0000-4000-8000-000000000002') is null, 'sincronia burlou o limite';
  -- não consegue se dar mais fichas
  begin update public.membros set fichas_liberadas = 5; raise exception 'jogador se deu fichas';
  exception when insufficient_privilege then null; end;
  begin perform public.definir_fichas_liberadas('55555555-0000-4000-8000-000000000000', auth.uid(), 5); raise exception 'rpc do mestre';
  exception when raise_exception then if sqlerrm not like 'Só o mestre%' then raise; end if; end;
  perform public.pedir_ficha_extra('55555555-0000-4000-8000-000000000000', 'O Bruno é o irmão da Rita');
  begin perform public.pedir_ficha_extra('55555555-0000-4000-8000-000000000000', 'de novo'); raise exception 'dois pedidos';
  exception when raise_exception then if sqlerrm not like 'Você já tem%' then raise; end if; end;
  begin perform public.responder_pedido_ficha((select id from public.pedidos_ficha), true); raise exception 'jogador se aceitou';
  exception when raise_exception then if sqlerrm not like 'Pedido não%' then raise; end if; end;
end $$;

-- ---------- MESTRA: responde o pedido e mexe na ficha conforme o pacto ----------
reset role; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
do $$ begin
  assert (select count(*) from public.pedidos_ficha where estado = 'pendente') = 1, 'mestra vê o pedido';
  perform public.responder_pedido_ficha((select id from public.pedidos_ficha), true);
  assert (select fichas_liberadas from public.membros where papel = 'jogador') = 2, 'liberou mais uma';
  -- Vida: pode
  update public.fichas set dados = jsonb_set(dados, '{recursos,pv,atual}', '11') where id = 'd1000000-0000-4000-8000-000000000001';
  assert (select dados->'recursos'->'pv'->>'atual' from public.fichas where id = 'd1000000-0000-4000-8000-000000000001') = '11', 'mestra mudou o PV';
  -- Itens: pode (o "roubo")
  update public.fichas set dados = jsonb_set(dados, '{tabelas,inventario}', '[]') where id = 'd1000000-0000-4000-8000-000000000001';
  assert (select jsonb_array_length(dados->'tabelas'->'inventario') from public.fichas where id = 'd1000000-0000-4000-8000-000000000001') = 0, 'mestra tirou o item';
  -- Atributos: o pacto NÃO deixa
  begin update public.fichas set dados = jsonb_set(dados, '{atributos,for}', '20') where id = 'd1000000-0000-4000-8000-000000000001';
        raise exception 'mestra mudou atributo';
  exception when raise_exception then if sqlerrm not like '%atributos%' then raise; end if; end;
  -- Outras partes (história, ataques, PV temporário): também não
  begin update public.fichas set dados = jsonb_set(dados, '{textos,historia}', '"outra"') where id = 'd1000000-0000-4000-8000-000000000001';
        raise exception 'mestra mudou a história';
  exception when raise_exception then if sqlerrm not like 'O pacto não deixa%' then raise; end if; end;
  begin update public.fichas set dados = jsonb_set(dados, '{recursos,pvTemp,atual}', '5') where id = 'd1000000-0000-4000-8000-000000000001';
        raise exception 'mestra mudou PV temporário';
  exception when raise_exception then if sqlerrm not like 'O pacto não deixa%' then raise; end if; end;
  begin update public.fichas set dados = jsonb_set(dados, '{tabelas,ataques}', '[{"nome":"x"}]') where id = 'd1000000-0000-4000-8000-000000000001';
        raise exception 'mestra mudou ataques';
  exception when raise_exception then if sqlerrm not like 'O pacto não deixa%' then raise; end if; end;
  begin update public.fichas set campanha_id = null where id = 'd1000000-0000-4000-8000-000000000001';
        raise exception 'mestra tirou a ficha da campanha';
  exception when raise_exception or insufficient_privilege or check_violation then null; end;
  assert (select count(*) from public.alteracoes_ficha where tipo = 'mestre_editou') = 2, 'histórico das 2 edições';
  assert (select texto from public.alteracoes_ficha where tipo = 'mestre_editou' order by id limit 1) like '%PV 28/28→11/28%', 'texto do histórico';
end $$;

-- Mestra muda o pacto: versão sobe e ela não mexe mais até o jogador aceitar
update public.campanhas set pacto = '{"atributos": true, "vida": true, "itens": true, "acordos": "Roubos valem."}';
do $$ begin
  assert (select pacto_versao from public.campanhas) = 2, 'versão subiu';
  begin update public.fichas set dados = jsonb_set(dados, '{atributos,for}', '20') where id = 'd1000000-0000-4000-8000-000000000001';
        raise exception 'mexeu antes do aceite';
  exception when raise_exception then if sqlerrm not like '%ainda não aceitou%' then raise; end if; end;
end $$;

-- ---------- JOGADOR: aceita de novo, entrega a 2ª ficha, vê o histórico ----------
reset role; select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
do $$ begin
  perform public.aceitar_pacto('55555555-0000-4000-8000-000000000000', 2);
  perform public.entregar_ficha('55555555-0000-4000-8000-000000000000', 'd1000000-0000-4000-8000-000000000002');
  assert (select count(*) from public.fichas where campanha_id is not null) = 2, 'duas fichas na campanha';
  assert (select ficha_id from public.membros where usuario_id = auth.uid()) = 'd1000000-0000-4000-8000-000000000001', 'a ativa continua a Rita';
  perform public.escolher_personagem('55555555-0000-4000-8000-000000000000', 'd1000000-0000-4000-8000-000000000002');
  assert (select personagem_nome from public.membros where usuario_id = auth.uid()) = 'Bruno', 'trocou o personagem em jogo';
  assert (select count(*) from public.alteracoes_ficha where tipo = 'mestre_editou') = 2, 'jogador vê o que o mestre mudou';
  assert (select count(*) from public.pedidos_ficha) = 1, 'jogador vê o próprio pedido';
  -- o jogador continua livre para editar a própria ficha
  update public.fichas set dados = jsonb_set(dados, '{atributos,for}', '17') where id = 'd1000000-0000-4000-8000-000000000001';
  assert (select dados->'atributos'->>'for' from public.fichas where id = 'd1000000-0000-4000-8000-000000000001') = '17', 'jogador editou';
  -- trocar: tira a Rita para abrir vaga (vaga continua 2, então só testa o "tirar")
  perform public.entregar_ficha('55555555-0000-4000-8000-000000000000', 'd1000000-0000-4000-8000-000000000002', 'd1000000-0000-4000-8000-000000000001');
  assert (select campanha_id from public.fichas where id = 'd1000000-0000-4000-8000-000000000001') is null, 'tirou a Rita';
  assert (select dados->>'campanhaId' from public.fichas where id = 'd1000000-0000-4000-8000-000000000001') = '', 'dados também';
end $$;

-- ---------- MESTRA: agora mexe nos atributos (pacto v2 aceito) ----------
reset role; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
do $$ begin
  update public.fichas set dados = jsonb_set(dados, '{atributos,for}', '14') where id = 'd1000000-0000-4000-8000-000000000002';
  assert (select dados->'atributos'->>'for' from public.fichas where id = 'd1000000-0000-4000-8000-000000000002') = '14', 'mestra mudou atributo com pacto';
  assert (select texto from public.alteracoes_ficha where tipo = 'mestre_editou' order by id desc limit 1) like '%FOR 10→14%', 'histórico do atributo';
  -- a Rita saiu da campanha: a mestra não vê mais
  assert (select count(*) from public.fichas where id = 'd1000000-0000-4000-8000-000000000001') = 0, 'mestra ainda vê ficha retirada';
end $$;

-- ---------- INTRUSA: não vê nada disso ----------
reset role; select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-000000000003', false); set role authenticated;
do $$ begin
  assert (select count(*) from public.alteracoes_ficha) = 0, 'intrusa viu histórico';
  assert (select count(*) from public.pedidos_ficha) = 0, 'intrusa viu pedidos';
  begin perform public.escolher_personagem('55555555-0000-4000-8000-000000000000', 'd1000000-0000-4000-8000-000000000002');
        raise exception 'intrusa escolheu personagem';
  exception when raise_exception then null; end;
end $$;
reset role;
select 'TODOS OS TESTES DO PACTO PASSARAM' as resultado;

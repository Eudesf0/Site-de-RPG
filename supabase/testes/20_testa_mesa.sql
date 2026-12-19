-- =====================================================================
-- Testes das regras da Mesa de Batalha (migração 004).
-- Usa as três pessoas criadas no teste 10: Mestra, Jogador e Intrusa.
-- =====================================================================
\set ON_ERROR_STOP 1
reset role;
delete from public.campanhas;

-- ---------- MESTRA cria a campanha e dois mapas ----------
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
insert into public.campanhas (id, nome) values ('33333333-0000-4000-8000-000000000000', 'Masmorra de Teste');
-- o arquivo sobe primeiro para o Storage, depois nasce a linha do mapa
insert into storage.objects (bucket_id, name) values
  ('mapas', '33333333-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000001.jpg'),
  ('mapas', '33333333-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000002.jpg');
insert into public.mapas (id, campanha_id, nome, imagem_path, largura, altura) values
  ('44444444-0000-4000-8000-000000000001', '33333333-0000-4000-8000-000000000000', 'Taverna', '33333333-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000001.jpg', 1920, 1080),
  ('44444444-0000-4000-8000-000000000002', '33333333-0000-4000-8000-000000000000', 'Cripta (surpresa)', '33333333-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000002.jpg', 1080, 1920);
do $$ begin
  -- tamanhos fora do limite
  begin insert into public.mapas (campanha_id, imagem_path, largura, altura) values ('33333333-0000-4000-8000-000000000000', '33333333-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000003.jpg', 3840, 2160);
        raise exception 'aceitou 4K';
  exception when check_violation then null; end;
  begin insert into public.mapas (campanha_id, imagem_path, largura, altura) values ('33333333-0000-4000-8000-000000000000', '33333333-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000003.jpg', 800, 600);
        raise exception 'aceitou 800x600';
  exception when check_violation then null; end;
  -- arquivo fora da pasta da própria campanha, ou que não é .jpg
  begin insert into public.mapas (campanha_id, imagem_path, largura, altura) values ('33333333-0000-4000-8000-000000000000', '99999999-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000003.jpg', 1920, 1080);
        raise exception 'aceitou pasta de outra campanha';
  exception when check_violation then null; end;
  begin insert into public.mapas (campanha_id, imagem_path, largura, altura) values ('33333333-0000-4000-8000-000000000000', '33333333-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000003.png', 1920, 1080);
        raise exception 'aceitou png';
  exception when check_violation then null; end;
  -- Storage: nome fora do padrão é recusado
  begin insert into storage.objects (bucket_id, name) values ('mapas', '33333333-0000-4000-8000-000000000000/../segredo.exe');
        raise exception 'storage aceitou nome estranho';
  exception when insufficient_privilege then null; end;
end $$;
select public.por_mapa_na_mesa('44444444-0000-4000-8000-000000000001');
update public.mapas set grade_tamanho = 64, grade_x = 12 where id = '44444444-0000-4000-8000-000000000001';

reset role; update public.campanhas set codigo_convite = 'mesa123456';

-- ---------- JOGADOR entra: vê só o mapa da mesa, não mexe em nada ----------
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
select public.entrar_na_campanha('mesa123456', 1);
do $$ begin
  assert (select count(*) from public.mapas) = 1, 'jogador deveria ver só o mapa da mesa';
  assert (select nome from public.mapas) = 'Taverna', 'mapa errado';
  assert (select grade_tamanho from public.mapas) = 64, 'grade não chegou';
  -- Storage: o jogador só enxerga o arquivo do mapa da mesa
  assert (select count(*) from storage.objects) = 1, 'jogador deveria ver só a imagem da mesa';
  assert (select name from storage.objects) like '%0001.jpg', 'imagem errada';
  begin insert into storage.objects (bucket_id, name) values ('mapas', '33333333-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000009.jpg');
        raise exception 'jogador enviou imagem';
  exception when insufficient_privilege then null; end;
end $$;
delete from storage.objects;                          -- regra: jogador não apaga (0 linhas)
update public.mapas set grade_tamanho = 10;           -- regra: não altera nada (0 linhas)
delete from public.mapas;                             -- idem
do $$ begin
  assert (select grade_tamanho from public.mapas) = 64, 'jogador mudou a grade';
  assert (select count(*) from public.mapas) = 1, 'jogador apagou mapa';
  assert (select count(*) from storage.objects) = 1, 'jogador apagou imagem';
  begin insert into public.mapas (campanha_id, imagem_path, largura, altura) values ('33333333-0000-4000-8000-000000000000', '33333333-0000-4000-8000-000000000000/44444444-0000-4000-8000-000000000009.jpg', 1920, 1080);
        raise exception 'jogador criou mapa';
  exception when insufficient_privilege then null; end;
  begin perform public.por_mapa_na_mesa('44444444-0000-4000-8000-000000000002');
        raise exception 'jogador trocou o mapa da mesa';
  exception when raise_exception then
    if sqlerrm not like 'Só o mestre%' then raise; end if;
  end;
end $$;

-- ---------- INTRUSA não vê nada ----------
reset role; select set_config('request.jwt.claim.sub', 'cccccccc-0000-4000-8000-000000000003', false); set role authenticated;
do $$ begin
  assert (select count(*) from public.mapas) = 0, 'intrusa viu mapa';
  assert (select count(*) from storage.objects) = 0, 'intrusa viu imagem';
  begin perform public.por_mapa_na_mesa('44444444-0000-4000-8000-000000000001');
        raise exception 'intrusa mexeu na mesa';
  exception when raise_exception then
    if sqlerrm not like 'Só o mestre%' then raise; end if;
  end;
end $$;

-- ---------- MESTRA troca o mapa da mesa: só um fica ativo ----------
reset role; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
select public.por_mapa_na_mesa('44444444-0000-4000-8000-000000000002');
do $$ begin
  assert (select count(*) from public.mapas where ativo) = 1, 'dois mapas na mesa';
  assert (select nome from public.mapas where ativo) = 'Cripta (surpresa)', 'troca de mapa';
  begin update public.mapas set ativo = true where id = '44444444-0000-4000-8000-000000000001';
        raise exception 'dois ativos passou';
  exception when unique_violation then null; end;
end $$;
-- jogador agora vê a cripta, e não a taverna
reset role; select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000002', false); set role authenticated;
do $$ begin
  assert (select nome from public.mapas) = 'Cripta (surpresa)', 'jogador não viu a troca';
  assert (select name from storage.objects) like '%0002.jpg', 'a imagem liberada acompanha o mapa da mesa';
end $$;
-- mestra apaga a imagem de um mapa
reset role; select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false); set role authenticated;
delete from storage.objects where name like '%0001.jpg';
reset role;
do $$ begin assert (select count(*) from storage.objects) = 1, 'mestra não conseguiu apagar a imagem'; end $$;

-- apagar a campanha leva os mapas junto
reset role; delete from public.campanhas;
do $$ begin assert (select count(*) from public.mapas) = 0, 'cascata dos mapas'; end $$;

select 'TODOS OS TESTES DA MESA PASSARAM' as resultado;

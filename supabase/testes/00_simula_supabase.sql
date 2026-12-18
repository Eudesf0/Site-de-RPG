-- =====================================================================
-- Simula o mínimo do Supabase num PostgreSQL comum, para TESTAR as
-- migrações e as regras de segurança (RLS) antes de rodar no projeto real.
-- Uso: supabase/testes/rodar.sh  (NÃO rode este arquivo no Supabase!)
-- =====================================================================
-- Papéis valem para o servidor todo: só cria se ainda não existem
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated;

create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique
);

-- No Supabase, auth.uid() lê o "sub" do token de quem fez o pedido.
-- Aqui serve dos dois jeitos: a variável que os testes SQL definem, ou o
-- token inteiro que o PostgREST coloca em request.jwt.claims.
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
  )::uuid
$$;

create publication supabase_realtime;

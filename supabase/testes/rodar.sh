#!/usr/bin/env bash
# Roda as migrações num PostgreSQL LOCAL e testa as regras de segurança.
# Uso: PGHOST=/caminho/do/socket PGPORT=5433 supabase/testes/rodar.sh
# (Precisa de um PostgreSQL 15+ com usuário "postgres". Nada aqui toca o Supabase real.)
set -euo pipefail
cd "$(dirname "$0")/../.."
P="psql -U ${PGUSER:-postgres} -v ON_ERROR_STOP=1 -q"
$P -c "drop database if exists toca_teste" -c "create database toca_teste"
$P -d toca_teste -f supabase/testes/00_simula_supabase.sql >/dev/null 2>&1
for m in supabase/migrations/*.sql; do
  $P -d toca_teste -f "$m" >/dev/null 2>&1 || { echo "falhou: $m"; $P -d toca_teste -f "$m"; exit 1; }
  $P -d toca_teste -f "$m" >/dev/null 2>&1 || { echo "não é reexecutável: $m"; exit 1; }
done
for t in supabase/testes/[1-9]*.sql; do
  echo "== $t"; $P -d toca_teste -f "$t"
done

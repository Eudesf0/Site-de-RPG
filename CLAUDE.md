# A Toca do Queijo — regras para o Claude

Site de RPG de mesa feito por uma pessoa (Eudes, "DM MASTERS", estudante de ADS) e o Claude.
Converse e escreva commits em **português**, de forma simples. Objetivo e plano: `docs/OBJETIVO-DO-PROJETO.md`.

## Stack
- Páginas estáticas em JS puro (módulos ES): `*.html`, `js/`, `css/style.css`.
- `campanhas.html` é React 19 + Vite 7, código em `app/` (saída em `_build/`, não versionar).
- Supabase (login, banco com RLS, tempo real, Storage `mapas`). URL: `https://wcrtufljrvotoonftmfk.supabase.co`.
- Publicação: GitHub Pages pelo `.github/workflows/deploy.yml` (testa, monta e publica só na `main`).

## Comandos
- `npm test` — testes de lógica (node --test).
- `npm run build` — monta o React.
- `supabase/testes/` roda **só** num PostgreSQL local (`rodar.sh`), **nunca** no Supabase de verdade.

## Regras que não mudam
- Trabalhar na branch `claude/confident-ritchie-jfrdbk`. **Nada vai para a `main` sem o usuário dizer "pode publicar"** naquela hora.
- Migração nova = arquivo novo numerado em `supabase/migrations/` (idempotente). O usuário roda no SQL Editor antes de publicar; lembrar disso.
- Nunca pedir nem escrever a chave secreta / service_role / senha do banco. A chave `sb_publishable_…` é pública por natureza.
- Não renomear chaves do localStorage (`forja-d20.*`, `toca.*`): as fichas dos usuários dependem delas.
- Imagens passam só por `criarMapa`, `urlDaImagem`, `apagarMapa` em `app/api.js` (para trocar o Storage pelo R2 sem mexer nas telas).
- Carregamentos usam o Kit da Toca (`app/componentes/Carregando.jsx`, `docs/KIT-DA-TOCA.md`), sem inventar outro.
- Visual próprio (deserto, ratinho, padrão mourisco). Inspiração sim, cópia de jogo ou marca existente não.
- Antes de qualquer trabalho visual (CSS, tela, animação, mascote), ler `docs/GUIA-VISUAL.md`.
- Sem identificador de modelo em commits.

## Jeito de escrever código
- Código limpo: nomes claros em português dizem o que fazem; função curta; sem código morto.
- Comentário só quando explica um **porquê** que o código não mostra (regra de segurança, limite, gambiarra necessária). Nada de comentário que repete a linha.
- A explicação didática vai para `docs/ESTUDO-APLICADO.md` e para a conversa, não para o código.
- Ao mexer num arquivo, deixar o trecho tocado um pouco melhor (nome, duplicação, comentário sobrando), sem reformar o arquivo inteiro.
- Antes de entregar: `npm test`, `npm run build` e, se mexeu no banco, um teste SQL novo em `supabase/testes/`.

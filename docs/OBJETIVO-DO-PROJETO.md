# Objetivo do projeto — A Toca do Queijo (20/12/2026)

## Para que existe

1. **Uma mesa de RPG online completa e gratuita**, para jogar com amigos pelo navegador (PC ou celular):
   fichas, campanhas, conversa, mapa de batalha, sessões com diário e a Oficina onde o mestre prepara tudo.
2. **Um estudo aplicado de ADS**: cada parte do site é uma desculpa para aprender um conceito de verdade
   (testes, banco com segurança por linha, tempo real, React, deploy automático), feito por uma pessoa + o Claude.
   O método é: **necessidade → estudo → aplicação → teste → correção → avanço** (`docs/ESTUDO-APLICADO.md`).

## Para quem

| Pessoa | O que vê |
| --- | --- |
| **Jogador** | 5 lugares simples: Mesa · Conversa · Personagem · Diário · Regras. Entra por código e aceita o pacto da mesa. |
| **Mestre** | 🛠 **Oficina** (prepara: cenas, NPCs, cenários, itens, eventos, dinâmicas, mapas, histórico) e 🎬 **Mesa ao vivo** (conduz a sessão). |
| **Visitante** | Início, Sobre e fichas no próprio aparelho, sem conta. |

## O que já existe

- Fichas 5e + Arquivo 1985 + Neon 2099, salvas no aparelho e sincronizadas na nuvem.
- Campanhas com código de convite, pacto da mesa, permissões conferidas no banco (RLS).
- Conversa em tempo real, mapa de batalha com grade, zoom e régua.
- Sessões (preparo → ao vivo → encerrada), rolagens oficiais e secretas, diário do personagem.
- Oficina do Mestre com visual de deserto e o Kit da Toca (carregamentos padrão).

## Onde cada coisa é guardada (e o plano do R2)

| Coisa | Onde fica hoje | Para onde vai quando crescer |
| --- | --- | --- |
| Fichas, histórico do personagem, diário, conversa, cenas, NPCs | **Banco do Supabase** (texto, poucos KB cada; cabem dezenas de milhares no plano grátis) | Continua no banco. Texto é leve e precisa das regras de segurança por campanha. |
| Imagens de mapas (e futuras imagens de NPC/cenário) | **Storage do Supabase** (1 GB grátis) | **Cloudflare R2** (10 GB grátis, download sem custo) |
| Cópia de segurança das fichas (ideia) | — | Arquivo `.json` por conta no R2, ou botão "baixar todas as minhas fichas" |
| Áudio de sessão (futuro) | — | R2 (é o que mais ocuparia espaço) |

Ou seja: o R2 é o **depósito de arquivos pesados**, separado por campanha e por conta
(ex.: `campanhas/<id>/mapas/…`). Fichas e histórico ficam no banco, que é onde as permissões
do mestre e do jogador são conferidas.

**Quando migrar** (pesquisa completa em `docs/ARMAZENAMENTO.md`): Storage passar de ~700 MB,
downloads perto de 5 GB/mês, ou começarmos a guardar áudio. A troca mexe só em
`criarMapa`, `urlDaImagem` e `apagarMapa` (`app/api.js`) e numa pequena função "assinadora"
(Supabase Edge Function ou Cloudflare Worker), porque a chave do R2 não pode ir para o navegador.

## Próximos passos

1. Rodar as migrações 005 → 006 → 007 no Supabase e publicar a Oficina.
2. **Revisão e clean code** do que já existe (plano abaixo).
3. Ideias da Oficina: dinâmica de roubo completa, mostrar NPC/cenário com imagem aos jogadores, arrastar para ordenar.
4. R2 quando o uso pedir.

## Regra de cada entrega: código mais limpo do que estava

Toda mudança nova traz também uma pequena melhoria no trecho que tocou (nome melhor,
duplicação removida, comentário sobrando apagado). As regras estão no `CLAUDE.md`.

## Plano da revisão (clean code)

Hoje são ~14 mil linhas de código, das quais **~1.650 são comentários** (~12%):

| Pasta | Linhas | Comentários |
| --- | --- | --- |
| `app/` (React) | 5.752 | ~547 |
| `js/` (páginas e fichas) | 4.836 | ~673 |
| `css/` | 1.178 | ~136 |
| `supabase/migrations/` | 1.617 | ~301 |

Como fazer, em rodadas pequenas (uma por conversa, para gastar menos tokens e testar cada uma):

1. **`js/`** — tirar comentários que repetem o código; os conceitos didáticos já estão no `ESTUDO-APLICADO.md`.
2. **`app/`** — mesmo critério + juntar funções repetidas entre telas.
3. **`css/`** — remover regras que nenhuma página usa e agrupar por seção com um título curto.
4. **Migrações SQL** — **não reescrever as que já rodaram** no Supabase (o histórico precisa bater).
   Só manter os comentários de segurança; limpeza vale para as migrações novas.

Fica: comentário que explica **porquê** (segurança, limite do navegador, regra do jogo não óbvia).
Sai: comentário que diz **o quê** a linha já diz. Cada rodada termina com `npm test`, build e os testes de navegador.

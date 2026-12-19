# Estado do projeto — 19/12/2026

Resumo do que já existe, do que ficou pronto nesta noite e do que falta você fazer
para tudo aparecer no site. Projeto de **uma pessoa + uma IA** (o Claude): você decide,
testa e aprova; a IA escreve, explica e testa antes de entregar.

## ✅ Checklist para amanhã (≈ 5 minutos)

1. **Rodar o SQL 003 no Supabase**
   - Abra o projeto no Supabase → **SQL Editor** → **New query**.
   - Cole todo o conteúdo de `supabase/migrations/003_regras_em_tempo_real.sql` e clique **Run**.
   - Deve aparecer “Success. No rows returned”. Pode rodar mais de uma vez sem problema.
   - O que ele faz: deixa as mudanças de regras do mestre (classes, itens) chegarem
     **na hora** para os jogadores que estão na campanha. Sem ele tudo funciona, só que
     o jogador precisa recarregar a página para ver a mudança.
   - Faça o mesmo com `supabase/migrations/004_mesa_de_batalha.sql` (cria os **mapas** da Mesa de Batalha e o balde privado "mapas" no Storage, para as imagens).
     Sem ele, a aba 🗺 Mesa avisa que falta rodar a migração 004.
   - **Rodada do pacto:** rode também `supabase/migrations/005_pacto_e_fichas.sql`
     **antes** de publicar (o site novo precisa dela para o jogador entrar na campanha).
   - **Rodada das sessões:** depois da 005, rode `supabase/migrations/006_sessoes_diario_rolagens.sql`.
   - **Rodada da Oficina:** depois da 006, rode `supabase/migrations/007_oficina_do_mestre.sql` (cenas, NPCs, cenários, itens, eventos, dinâmicas e notas do mestre).
     Sem ela, as abas da Oficina avisam que falta rodar a migração 007.
2. **Dizer “pode publicar”** na conversa com o Claude. Ele junta a branch
   `claude/confident-ritchie-jfrdbk` na `main`, o GitHub Actions testa e publica.
3. **Testar no site** (https://eudesf0.github.io/Site-de-RPG/), de preferência com mais uma pessoa:
   - [ ] A abertura do ratinho aparece na primeira visita do Início (clique pula; clicar no logo repete).
   - [ ] No topo só há **Início · Sobre · [sua conta ▾]**; fichas e campanhas estão no menu da conta.
   - [ ] Mestre cria campanha → copia o código → o amigo entra pelo código.
   - [ ] O amigo **não** consegue mudar classes nem itens; o mestre muda e o amigo vê (sem recarregar, se o SQL 003 rodou).
   - [ ] Conversa da Sala, privado com o mestre e entrega de ficha.
   - [ ] Sobre → Plano vs Realidade com o texto novo.
   - [ ] Campanha → aba 🗺 Mesa: o mestre envia uma imagem JPEG do mapa (de 900×700 até Full HD), marca um quadrado
         (🎯) para a grade encaixar, põe na mesa; o jogador vê, dá zoom com a pinça e mede com a régua.
   - Se algo estranhar, mande print — dá para voltar qualquer versão pelo histórico do GitHub.

## O que entra no site quando publicar (3 rodadas guardadas na branch)

| Rodada | O que mudou |
| --- | --- |
| Permissões + Campanhas e Sala juntas | Só o mestre mexe em regras/itens (na tela **e** no banco). Campanhas e Sala viraram uma página só (abas 💬 Sala / Regras e itens). Entrar só por código online, sem importar arquivo. Campanhas antigas do aparelho ganham “Levar para a nuvem”. |
| Menu reorganizado | Minha conta com abas **Meu perfil** (dados, fichas, campanhas) e **Configurações** (senha, sessão, sincronizar). Sobre com abas **Estudo Aplicado** e **Plano vs Realidade**. Página Dados removida (a rolagem já está na ficha). |
| Mesa de Batalha 3.1 | Aba 🗺 Mesa: mapas por arquivo JPEG (Storage, até Full HD), grade ajustável (ou "marcar um quadrado"), mapas escondidos, pôr na mesa, zoom/pinça, régua toque-toque, tela cheia, gaveta do mestre no celular. Precisa do SQL 004. |
| Oficina do Mestre × Mesa (**precisa do SQL 007**) | Jogador com 5 lugares simples (Mesa · Conversa · Personagem · Diário · Regras; no celular, barra embaixo). Mestre com a chave 🛠 Oficina / 🎬 Mesa ao vivo. Oficina com 11 abas (Visão geral da sessão com cenas, NPCs, cenários, itens, eventos, dinâmicas, mapas, histórico, campanha), no visual de deserto com o ratinho. Na Mesa ao vivo o mestre mostra a cena e lança eventos e dinâmicas. Detalhes em `docs/FASE-3-OFICINA-DO-MESTRE.md`. |
| Kit da Toca | Carregamento padrão (ratinho pulando, esqueleto de areia, botão esperando, cortina). Guia em `docs/KIT-DA-TOCA.md`. |
| Sessões, rolagens e diário (**precisa do SQL 006**) | Aba Sessões: preparo (não registrado) → ao vivo → encerrada com resumo; registros em abas (momentos, mapas, alterações, rolagens). Botão 🎲: o banco rola; "para a mesa" = oficial; o mestre rola em segredo e revela quando quiser. Diário do personagem com anotações e números (base do ranking). Mapas ligados a sessões. |
| Pacto da mesa e fichas (**precisa do SQL 005**) | Na criação da campanha o mestre escolhe o que pode mexer nas fichas (vida, equipamento, atributos) e escreve os combinados; o jogador só entra concordando, e aceita de novo se o pacto mudar. O mestre vê a ficha completa e edita só o que o pacto deixa (o banco confere). Mais de uma ficha: o jogador pede, o mestre libera. Histórico de alterações. Detalhes em `docs/FASE-3-SALA-DA-CAMPANHA.md`. |
| Sala em divisões (sem SQL novo) | Abas 💬 Sala · 🗺 Mesa · 🧙 Personagens · 📅 Sessões · 👹 NPCs · 📖 Regras e itens (grade 3×2 no celular). Personagens: o mestre vê o cartão de cada personagem entregue, atualizando sozinho a cada 15 s. Mesa: o jogador vê "o mestre está preparando o mapa…" e avisos de abriu/fechou. Sessões e NPCs ainda "em construção" — proposta em `docs/FASE-3-SALA-DA-CAMPANHA.md`. Abertura: clicar no logo sempre toca a cena; o site passou a forçar o navegador a baixar o CSS/JS novos a cada publicação. |
| Início + abertura | Topo só com Início · Sobre · conta. Logo grande no Início com uma cena do ratinho (~14 s, uma vez por visita, botão "Pular abertura"): olhinhos no escuro, orelhas e cabeça saindo devagar, corrida até a borda, volta pelo outro lado derrapando e mergulho na toca. Plano vs Realidade reescrito: pessoa + IA, Supabase, React, tempo real. |

## Testes feitos esta noite (todos passaram)

- `npm test` — 51 testes das regras e da lógica.
- `npm run build` — o React monta sem erro.
- Testes de segurança do banco (`supabase/testes/`, num PostgreSQL **local**, nunca no seu Supabase).
- Navegador simulado: 13 checagens de campanhas/permissões, 12 do menu e das abas,
  e a animação no PC e no celular (pula com clique, não repete na mesma visita,
  não roda para quem pediu “reduzir movimento”).

## Onde estamos no plano (resumo)

- **Feito:** fichas D&D 5e em 3 temáticas, Guia de apoio, 12 classes SRD, login,
  fichas na nuvem, campanhas com convite, papéis mestre/jogador, Sala com conversa
  em tempo real, publicação automática com testes.
- **Parcial:** React só nas Campanhas; tempo real sem dados compartilhados ainda;
  Sala de voz só mostra quem está presente.
- **Futuro:** mesa do mestre (sessões, cenários, momentos), NPCs, tabuleiro 2D, voz,
  gravação, IA de resumo.

## Próximas ideias

Não precisam de Supabase (a IA pode adiantar sozinha):
- Antecedentes na ficha (Acólito do SRD + antecedentes próprios do mestre).
- Alinhar as temáticas Anos 80 e Neon 2099 ao Guia e às classes.
- Ajustes de uso no celular (ficha e Sala).
- Rolagens da ficha aparecendo na conversa da Sala (usa as tabelas que já existem).

Precisam de um SQL novo (você roda depois, como o 003):
- Mesa do Mestre: sessões dentro da campanha, cenários e momentos.
- Estúdio do Mestre: itens com mecânica, NPCs e inimigos.

Maiores, para mais adiante: tabuleiro 2D (mapa, névoa, iniciativa), voz de verdade
(WebRTC P2P), minijogos originais (Quadro de pistas, Mergulho na Rede).

## Regras que continuam valendo

- Nunca colar na conversa a **secret key / service_role** nem a senha do banco.
  A chave `sb_publishable_…` é pública de propósito.
- Nada vai para a `main` (o site) sem você dizer “pode publicar”.
- Os arquivos de `supabase/testes/` são só para o banco de teste local — não rode no Supabase.

# Fase 3 — Oficina do Mestre

> Status: **feito no app** (rodada 3), na branch `claude/confident-ritchie-jfrdbk`. **Precisa do SQL 007** no Supabase.
> O protótipo estático continua em `docs/prototipos/oficina.html`, com dados de mentira, para comparar.

## O problema

Até agora, mestre e jogador viam **as mesmas abas**. O mestre só tinha uns botões a mais. Isso mistura duas coisas diferentes:

- **preparar** a campanha (o que só o mestre faz, antes e entre as sessões);
- **jogar** a sessão (o que todos fazem juntos).

## A ideia: dois mundos

| Quem | Onde fica | O que vê |
|---|---|---|
| **Jogador** | **Mesa** (simples) | 5 lugares numa barra: 🗺 Mesa · 💬 Conversa · 🧙 Personagem · 📔 Diário · 📖 Regras. Os dados ficam num botão fixo. |
| **Mestre** | 🎬 **Mesa ao vivo** | A mesma mesa do jogador e mais uma faixa de controle: trocar de cena, lançar evento, abrir dinâmica, mostrar imagem, rolagens secretas. |
| **Mestre** | 🛠 **Oficina** | É só dele. Ali ele prepara sessões, cenas, NPCs, itens, eventos e dinâmicas. Os jogadores **nunca** veem nada daqui até o mestre mostrar. |

No topo, o mestre tem uma chave **🛠 Oficina | 🎬 Mesa ao vivo**. Ao apertar **▶ Começar sessão**, ele vai para a Mesa ao vivo e o registro começa (como já combinado na rodada 3).

## Abas da Oficina

1. **🏠 Visão geral** — o painel de preparo de **uma** sessão. Segue o formato do wireframe:
   - à esquerda, as cenas da sessão, em ordem;
   - no centro, a cena escolhida: descrição, ambiente, momentos, NPCs e eventos;
   - embaixo, ferramentas rápidas, dinâmicas e notas do mestre;
   - à direita, a situação da mesa: jogadores, pacto, pedidos e o botão "Começar".
2. **📅 Sessões** — a lista que já existe (preparo / ao vivo / encerrada), com os resumos.
3. **🧙 Jogadores** — o que hoje está em "Personagens" para o mestre: fichas, pacto, pedidos e limites.
4. **👹 NPCs** — a biblioteca de NPCs da campanha. Um NPC é usado em várias cenas e pode ter itens que dá para roubar.
5. **🏞 Cenários** — lugares reaproveitáveis, com imagem e descrição.
6. **🎒 Itens** — os itens da campanha, para entregar ou deixar com NPCs.
7. **⚡ Eventos** — acontecimentos que o mestre "lança" na mesa.
8. **🎲 Dinâmicas** — testes prontos: perícia + CD → resultado. Exemplo: *Roubo ao mercador*. A Rita rola Prestidigitação, tira 18 e escolhe 2 itens do Duarte; os itens passam para a ficha dela, se o pacto permitir.
9. **🗺 Mapas** — os mapas que hoje estão na Mesa, com o vínculo a sessões.
10. **📔 Histórico** — os registros das sessões: mapas, alterações, momentos e rolagens.
11. **⚙ Campanha** — nome, pacote, pacto, convite e regras da casa.

> Diferença do wireframe: lá, o mapa ficava preso na coluna da direita. Aqui, o **mapa grande vai para a Mesa ao vivo**. Na Oficina, a direita mostra a situação da mesa.

## Visual (rodada 2 — pedido do mestre)

- **O fundo continua o mesmo do site:** o padrão mourisco com a estrela de oito pontas, sobre o escuro da toca. O protótipo agora usa o `css/style.css` de verdade.
- **A Oficina ganhou cara de deserto:**
  - no cabeçalho, uma paisagem de dunas com uma torre de areia, uma palmeira, a lua e estrelas piscando;
  - um camelo atravessa o deserto devagar, e um granulado leve dá o ar "de foto";
  - cores de areia (`--areia #E9B97A`, `--areia-escura #B86A12`) nos títulos dos cartões, com a estrelinha de oito pontas na frente.
- **O ratinho (jerboa) mora na Oficina:**
  - ele **pula pela duna até a aba escolhida**;
  - aparece no carregamento, nas telas vazias e no oásis do cartão "Situação da mesa".
- **Animações leves nas abas:** o ícone balança ao passar o mouse, a aba escolhida sobe um pouco, e o conteúdo novo entra subindo devagar (`.surgir`).
- **Carregamento padrão:** virou o **Kit da Toca** (`docs/KIT-DA-TOCA.md`) e já está em uso no app.
- Quem pede "menos movimento" no sistema vê tudo parado.

## Palavras que vamos usar

- **Sessão**: um encontro de jogo (Sessão 4, no sábado).
- **Cena**: um pedaço da sessão (Rua dos Mercadores). No wireframe chamava "Seção". Proponho **Cena** para não confundir com "Sessão", que soa igual.
- **Cenário**: um lugar que pode aparecer em várias cenas.
- **Evento**: algo que acontece. **Dinâmica**: um teste com regra e recompensa.

## O banco: migração 007 (`supabase/migrations/007_oficina_do_mestre.sql`)

- **`conteudos`**: a biblioteca. Uma tabela só para NPCs, cenários, itens, eventos e dinâmicas (coluna `tipo`). O que muda de um tipo para outro fica em `dados` (jsonb). Os campos de cada tipo estão descritos em `TIPOS_DE_CONTEUDO`, no `app/logica.js`.
- **`cenas`**: as cenas de cada sessão, em ordem. Cada uma tem título, ícone, descrição para ler à mesa, cenário, estado (rascunho/pronta) e momentos.
- **`cenas_conteudos`**: o que está ligado a cada cena (NPCs, eventos, itens, dinâmicas).
- **`notas_mestre`**: uma nota por sessão.
- **Segurança (RLS):** as quatro tabelas são **só do mestre**. O jogador não lê nem uma linha delas.
- **Funções da Mesa ao vivo:**
  - `mostrar_cena(cena)`: vira momento da sessão e aviso na conversa geral.
  - `lancar_na_mesa(evento ou dinâmica)`: a dinâmica aparece como "pediu um teste de Prestidigitação (CD 14)".
  - `cena_atual(campanha)`: o jogador vê só título, ícone, descrição e cenário da cena; os segredos ficam com o mestre.
- Testes: `supabase/testes/50_testa_oficina.sql`.

## O que ficou combinado (rodada 3)

Na rodada 3 o mestre respondeu **"FAÇA"**, então valeram as propostas:
- **Cena** em vez de "Seção";
- **5 lugares** para o jogador;
- o mapa grande na Mesa (na Oficina, a aba 🗺 Mapas serve para **preparar** os mapas);
- **11 abas** na Oficina;
- no celular, **uma coluna** só.

### Como ficou no app

- **Ao entrar na campanha**, cada um cai num lugar:
  - o **jogador** cai na Mesa;
  - o **mestre** cai na Oficina, ou na Mesa se houver sessão ao vivo.
  - Um link da Oficina aberto por um jogador leva à Mesa.
- **A Oficina usa sempre o visual da Toca** (deserto à noite), seja qual for o tema da campanha. A Mesa e as telas do jogador seguem o tema da campanha.
- **Começar a sessão**, na Visão geral, leva o mestre direto à Mesa ao vivo.
- **Na Mesa ao vivo**, a faixa de controle tem:
  - a cena da sessão;
  - **Mostrar cena** e **Próxima ▸**;
  - um botão para cada evento ou dinâmica ligado à cena.
- **Todos os jogadores** veem o cartão da cena atual em cima do mapa.
- A lista de campanhas tem **🛠 Oficina / 🎬 Mesa** para o mestre e **Entrar na mesa / 💬 Conversa** para o jogador.

## Próximos passos (ideias)

- **Dinâmica de roubo completa:** depois do teste, o mestre escolhe os itens do NPC e eles passam para a ficha do jogador, se o pacto permitir.
- **Mostrar um NPC ou a imagem do cenário** para os jogadores durante a sessão.
- **Ver em quantas cenas** cada NPC ou item aparece, na biblioteca.
- **Arrastar as cenas** para mudar a ordem (hoje são os botões ↑ ↓).

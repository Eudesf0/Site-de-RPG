# Fase 3 — Oficina do Mestre (proposta para combinar)

> Status: **proposta**. Nada disto foi implementado ainda no app.
> O protótipo é estático, com dados de mentira: `docs/prototipos/oficina.html`. Abra no navegador e use a barra de cima para trocar de visão.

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

## O que muda no banco (futura migração 007, depois de combinar)

- `cenas` (sessao_id, ordem, titulo, descricao, imagem, cenario_id, estado rascunho/pronta, visivel)
- `npcs` (campanha, nome, papel, avatar, notas secretas, itens) e `cenas_npcs`
- `itens_campanha`, `cenarios`, `eventos`
- `dinamicas` (pericia, cd, tipo de recompensa, itens disponíveis, quantos itens dá para escolher)
- `notas_mestre` (só o mestre lê: RLS `eh_mestre`)
- Tudo nasce **escondido** para os jogadores. O mestre "mostra" na Mesa ao vivo, e isso vira registro.

## Ordem sugerida para construir

1. Separar as visões: Mesa do jogador (barra embaixo) e chave Oficina/Mesa ao vivo do mestre, reaproveitando o que já existe.
2. Visão geral com as cenas (migração 007, primeira parte).
3. NPCs e itens, depois as dinâmicas de roubo.
4. Eventos, cenários e notas.

## Para combinar

1. "Cena" no lugar de "Seção"?
2. As 5 abas do jogador (Mesa · Conversa · Personagem · Diário · Regras) bastam?
3. Mapa grande só na Mesa ao vivo, e não na Oficina?
4. A lista e a ordem das 11 abas da Oficina.
5. No celular, a Oficina vira uma coluna só. Ou preparar é coisa só do computador?

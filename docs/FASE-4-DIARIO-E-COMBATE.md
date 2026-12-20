# Fase 4 — Cartas animadas, diário do personagem e combate no tabletop

> Ideia do DM MASTERS (20/12/2026). Proposta para conversar antes de construir.

## 1. Cartas de NPC (estilo card game)

Todo NPC, cenário e item da Oficina vira uma **carta**: imagem, nome, moldura e um selo do tipo.

- **Imagem:** o mestre escolhe uma da **galeria padrão da Toca** (ilustrações próprias: guarda, mercador,
  bandido, mago, criatura…) ou envia a dele (mesmo caminho dos mapas, e depois o R2).
- **Animação liga/desliga por carta**, escolhida pelo mestre:

| Efeito | Para quê |
| --- | --- |
| Respirar (sobe e desce devagar) | NPC vivo, neutro |
| Flutuar | espírito, mago, coisa mágica |
| Aura pulsando (cor escolhida) | chefe, aliado importante |
| Tremer | ameaça, monstro com raiva |
| Brilho passando na moldura | item raro, carta nova liberada |

- Feito só com CSS (leve, roda no celular). Quem pediu "reduzir movimento" vê a carta parada.
- A moldura muda com o papel: aliado, neutro, inimigo, chefe.

## 2. Diário do personagem (o "caderno" do jogador)

O lugar 📔 **Diário** do jogador ganha abas:

| Aba | O que tem |
| --- | --- |
| **Ficha** | a ficha em jogo |
| **Enredo** | a história do personagem, escrita pelo jogador |
| **Relações** | cartas dos personagens e NPCs que ele conhece, com **afinidade** (de 💔 a ❤️❤️❤️, como nos jogos de romance), o que têm em comum e os momentos que viveram juntos |
| **Histórico** | o diário automático: sessões, combates, cenas, rolagens |
| **Mundo** | conhecimentos da campanha (lugares, facções, lendas, NPCs) que **o mestre liberou** |
| **Mapa do mundo** | regiões que se revelam conforme o mestre libera |

**Quem libera:** na Oficina, cada conteúdo ganha um botão 🔓 **Liberar** → para todos ou só para um jogador.
O jogador recebe a carta nova com o brilho de "novo!".

**Afinidade:** o mestre mexe (por exemplo, "o ferreiro agora confia em você: +1"). O jogador escreve notas
próprias sobre cada relação. Entre jogadores, cada um vê a sua visão da relação.

## 3. Combate no tabletop

Fluxo de uma ação (exemplo do mago):

1. O jogador toca no próprio boneco → escolhe **Atacar** ou **Magia** (as magias e ataques vêm da ficha).
2. O site **acende só os alvos válidos**: inimigos dentro do alcance, medido na grade do mapa
   (1 quadrado = 1,5 m / 5 pés; corpo a corpo = quadrados vizinhos; arco/magia = alcance da ficha).
3. Escolhe o alvo → **o banco rola** (função `rolar()`, que já existe, não dá para inventar o resultado) e compara
   com a defesa (CA) ou pede o teste de resistência do alvo.
4. Resultado na tela:
   - **Acertou:** animação da magia ou do golpe + balão em quadrinho **"TCHAK!"**, e o dano rolado.
   - **Errou:** balão **"PLÃO…"**, poeirinha e nada de animação da magia.
   - **Crítico (20 natural):** tremida de tela + "CRÍTICO!"
5. Tudo vira registro automático no **Histórico** de cada participante:
   > *Sessão 3 · 21:42 · Caverna do Eco — você, Lia e Borin contra 3 goblins.
   > Você lançou Raio de Fogo no Goblin Arqueiro: 17 contra CA 13, acertou, 9 de dano.*

O guerreiro funciona igual: o site só mostra os inimigos ao alcance da arma dele.
A vida do alvo cai sozinha. Para a vida dos jogadores, vale o que o pacto deixa.

## 4. O que muda no banco (rascunho)

| Tabela / campo | Para quê |
| --- | --- |
| `conteudos.dados.imagem`, `.animacao`, `.papel` | carta do NPC |
| `liberacoes` (conteúdo, campanha, jogador ou todos, quando) | o que cada jogador já conhece |
| `relacoes` (ficha, alvo ficha/NPC, afinidade −3..+3, notas) | aba Relações |
| `fichas_no_mapa` (mapa, ficha ou NPC, x, y, PV) | bonecos na grade |
| `acoes_de_combate` (sessão, autor, alvo, tipo, rolagem, resultado, dano) | histórico do combate |

As permissões seguem as regras de hoje: o mestre vê tudo, o jogador só o que é dele ou o que foi liberado.

## 5. Ordem sugerida (uma rodada por vez, cada uma testada)

1. **4.1 Cartas de NPC** com galeria padrão e animação liga/desliga.
2. **4.2 Diário em abas** + **Mundo liberado pelo mestre** + **Relações com afinidade**.
3. **4.3 Bonecos no mapa** + medir o alcance pela grade.
4. **4.4 Ações de combate**: alvo no alcance, rolagem do banco, TCHAK/PLÃO, registro no histórico.
5. **4.5 Animações de magia** por escola (fogo, gelo, raio, cura…), todas originais.

## Perguntas para decidir depois (com a sugestão de cada uma)

- A **iniciativa** (ordem dos turnos) entra já na 4.4? *Sugestão: sim, simples (lista arrastável do mestre).*
- O inimigo **vê** a CA dele para os jogadores? *Sugestão: não, só aparece "acertou/errou".*
- Som nos efeitos? *Sugestão: começar só visual, com som opcional desligado por padrão.*

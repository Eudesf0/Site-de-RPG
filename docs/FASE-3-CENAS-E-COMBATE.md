# Fase 3 — Cenas com várias imagens, grupos separados e melhorias de batalha

> Plano e opções (19/12/2026). Nada disto está feito ainda; é para decidirmos juntos.

## Parte 1 — Sair do "um mapa por vez"

### O incômodo
Hoje a mesa mostra **um mapa por vez para todo mundo**. Na prática:
- o mestre não consegue juntar **várias imagens no mesmo cenário** (a taverna + a rua + o
  porão, ou um mapa grande montado em pedaços);
- quando o grupo **se separa** (dois na cripta, três na cidade), não dá para cada parte
  estar num cenário diferente ao mesmo tempo.

Mesas virtuais leves como o Owlbear Rodeo resolvem o primeiro ponto deixando colocar
várias imagens soltas dentro da mesma "cena". Mesas maiores (Foundry, Roll20) resolvem o
segundo deixando o mestre "puxar" jogadores para cenas diferentes.

### As opções

**Opção A — Cena com várias imagens ("palco")**
- Uma cena é um palco grande com **uma grade**; o mestre solta **quantas imagens quiser**
  nela e arrasta, aumenta, gira e põe em ordem (chão, objetos, só-do-mestre).
- Exemplo: a planta da taverna no centro, o porão ao lado, uma carroça por cima da rua.
- Todo mundo continua vendo a mesma cena, mas ela pode ser enorme; cada um navega com a
  própria câmera (o botão "ver tudo" e a pinça já existem).
- ✅ Simples de usar e de explicar. ✅ Resolve "montar o cenário".
- ❌ Não resolve o grupo separado (a não ser deixando os dois lugares lado a lado no palco).

**Opção B — Várias cenas ao mesmo tempo, cada jogador numa**
- O mestre tem **abas de cenas** e um quadro "quem está onde": arrasta o retrato do
  jogador para a cena certa. Cada jogador só vê a cena em que está.
- O mestre pode ver **duas cenas lado a lado** no PC (tela dividida); no celular, troca
  pelas abas.
- ✅ Resolve o grupo separado de verdade. ✅ Dá para preparar cenas escondidas (como hoje).
- ❌ Mais coisa para o mestre controlar; cada cena ainda tem uma imagem só.

**Opção C — As duas juntas (recomendada)** ⭐
- Cenas com **várias imagens** (A) **e** jogadores distribuídos entre cenas (B).
- Feita em duas etapas: primeiro A (o palco), depois B (os grupos). Quem não precisa de
  grupos separados nem percebe que B existe: por padrão, todos estão na "cena da mesa".

**Extra barato — "Mostrar imagem"**
- O mestre mostra uma imagem solta (retrato de NPC, carta, pista) para **um, alguns ou
  todos** os jogadores, por cima da mesa, **sem trocar de mapa**. Fica salva na conversa
  da Sala. Funciona com qualquer opção acima.

### Como fica o banco (se escolhermos C)
Como a migração 004 **ainda não foi rodada**, dá para trocar o desenho agora, sem
"migração de migração":

```
campanhas 1 ──< cenas 1 ──< imagens_da_cena        (várias imagens por cena)
campanhas 1 ──< onde_esta (jogador → cena)          (grupos separados — etapa B)
```
- `cenas`: nome, grade (tamanho, deslocamento, escala), visível para jogadores, "cena da mesa".
- `imagens_da_cena`: arquivo JPEG (as mesmas regras de hoje), posição x/y, escala,
  rotação, camada (`chao`, `objetos`, `mestre`) e ordem.
- `onde_esta`: em qual cena cada jogador está; sem linha = está na "cena da mesa".
- Regras no banco: o jogador só vê a(s) cena(s) em que está e as imagens dela que não são
  da camada `mestre`; só o mestre cria, move e apaga.

### No celular
- Mover/girar imagem: tocar na imagem → aparecem alças grandes (mover, girar, tamanho).
- "Quem está onde": lista com retratos e um botão "mover para…" (sem arrastar miúdo).
- Trocar de cena (mestre): abas roláveis no topo; tela dividida só no PC.

---

## Parte 2 — Melhorias de batalha

### O básico que toda batalha precisa (etapas 3.2 a 3.4)
1. **Tokens ligados à ficha** (3.2): PV, CA e deslocamento vêm da ficha; no celular,
   **tocar no token → tocar no destino**; a área que dá para andar fica destacada
   (ex.: 9 m = 6 quadrados), e o caminho conta os quadrados gastos.
2. **Turnos** (3.3): "Rolar iniciativa" para todos de uma vez (inimigos iguais rolam em
   grupo); **faixa de retratos** no topo na ordem da iniciativa; botão grande **"Passar a vez"**;
   marcadores de **Ação, Ação bônus, Reação e Movimento** da rodada.
3. **Atacar sem sair da mesa** (3.3): tocar na arma (da ficha) → tocar no alvo → a rolagem
   compara com a CA e mostra **Acertou / Errou** em cima do alvo → o dano é aplicado
   (o mestre escolhe se aplica sozinho ou se ele confirma). Crítico dobra os dados.
   Tudo vai para o registro de combate na Sala.
4. **Desfazer**: o último dano/cura/movimento pode ser desfeito com um toque — erro de
   dedo no celular não estraga a rodada.
5. **Condições do SRD** (3.4): ícones no token (caído, agarrado, envenenado, atordoado…),
   com duração em rodadas e lembrete no começo ou fim do turno.

### As novidades (cada uma pode ligar/desligar por campanha, como "regra da casa")
| Ideia | Como funciona | Por que é bom |
| --- | --- | --- |
| **Efeitos contínuos** | Veneno, fogo, sangramento: o efeito fica no token com dado, tipo de dano, duração e "teste para encerrar"; aplica sozinho no começo da vez | Ninguém esquece; o combate anda |
| **Terreno vivo** | O mestre pinta quadrados: terreno difícil (custa o dobro), perigoso (lava, espinhos: dano ao entrar ou começar a vez ali), escuro | O mapa vira parte da tática |
| **Áreas que ficam** | Nuvem tóxica, muralha de fogo: a área fica no mapa por X rodadas e afeta quem entra | Magias de controle ficam fáceis |
| **Reação na hora** | Quando alguém sai do alcance de um inimigo (ataque de oportunidade) ou é atacado (escudo arcano), aparece um aviso **só para quem pode reagir**, com botão "usar" e um tempinho (ex.: 10 s) | Tensão e menos "ah, esqueci" |
| **Concentração** | Ao sofrer dano, o conjurador vê o teste com a CD já calculada | Regra chata vira um toque |
| **Ferimentos à vista** | O token do inimigo muda quando está "ferido" (≤ metade) e "quase caindo", sem mostrar números | Jogadores sentem o progresso sem metagame |
| **Iniciativa por lados** (opcional) | Todo o grupo age, depois todos os inimigos | Mesas grandes ficam rápidas |
| **Zonas em vez de quadrados** (opcional) | Perto / médio / longe, para cenas rápidas sem grade | Ótimo no celular e para iniciantes |
| **Ajuda em dupla** | Um jogador "prepara" o outro: o próximo ataque do aliado ganha vantagem | Incentiva trabalho em equipe |
| **Moral** (para o mestre) | Inimigos marcados como "fogem com 25%" avisam o mestre quando chegam lá | Combates terminam de forma natural |
| **Momento cinematográfico** | Crítico ou golpe final: a câmera de todos dá um zoom curto no alvo, com efeito e vibração no celular | Emoção — sem atrapalhar (dá para desligar) |

### Celular primeiro na batalha
- **Barra da minha vez**: na vez do jogador, sobe uma barra embaixo com Mover · Atacar ·
  Magia · Item · Passar — tudo ao alcance do polegar.
- **Um toque por decisão**: escolher arma, escolher alvo, confirmar. Nada de menus miúdos.
- **Vibração** curta no acerto/erro/crítico (quando o aparelho permite).
- **Câmera segue** o personagem da vez (pode desligar).
- PC ganha **atalhos de teclado** (M mover, A atacar, Espaço passar a vez).

---

## Ordem sugerida
1. **3.1b — Cenas com várias imagens** (Opção A) — trocando o desenho da migração 004 antes de rodar.
2. **3.2 — Tokens** ligados à ficha, andar com toque-toque, área de movimento.
3. **3.3 — Turnos e ataque**: iniciativa, faixa de retratos, acertou/errou, dano, desfazer.
4. **3.4 — Condições e efeitos contínuos.**
5. **3.5 — Áreas** (com áreas que ficam) e **terreno vivo**.
6. **3.6 — Grupos separados** (Opção B) e "Mostrar imagem".
7. **3.7 — Névoa**; **3.8 — Paredes, visão e luz**; reações na hora; modo Cena.

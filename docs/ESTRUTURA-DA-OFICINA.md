# Estrutura da Oficina — pensar antes de programar (20/12/2026)

> Pedido do DM MASTERS: organizar a Oficina do jeito que faz sentido para o mestre.
> Campanha → Sessões → Acontecimentos → Cenários → Cenas → Locais, NPCs, Itens e Momentos.
> Este documento é só o desenho: tabelas, regras e um exemplo. Nada foi programado ainda.

## 1. A árvore

```
Campanha
├── 🌍 Mundo (fica para sempre, serve a todas as sessões)
│   ├── Cenários ........ Praça do Mercado, Taverna do Javali
│   │   ├── imagem representativa e/ou mapa
│   │   └── Locais ...... Fonte, Barraca do ferreiro, Beco
│   ├── NPCs (carta) .... Borin, o ferreiro
│   │   ├── lado Encenação / lado Luta
│   │   └── Itens dele .. Martelo, Chave do porão
│   └── Itens soltos .... Mapa rasgado, Poção
│
└── 📅 Sessões (o roteiro de cada noite de jogo)
    └── Cenas ........... "Chegam à praça", "Exploram as barracas"
        ├── Cenário + Local onde acontece
        ├── NPCs presentes (com a variação daquela cena)
        ├── Itens em jogo
        └── Blocos (narração, evento, teste, dinâmica, combate e
            🔀 acontecimentos opcionais que levam a outras cenas)
```

**Por que o Mundo separado da Sessão?** A Taverna e o Borin aparecem em várias sessões. Se
morassem dentro da sessão, o mestre teria que recriar tudo a cada noite. Assim, ele cria **uma vez**
no Mundo e a cena só **chama** o que precisa. É o que você disse: "tudo alocado", sem repetir.

## 2. As peças (glossário)

| Peça | O que é | Exemplo |
| --- | --- | --- |
| **Acontecimento** | Um capítulo da sessão; junta várias cenas com um objetivo | "O roubo no mercado" |
| **Cenário** | Um lugar grande do mundo, com imagem e/ou mapa | Praça do Mercado |
| **Local** | Um ponto dentro do cenário (um pino no mapa) | Barraca do ferreiro |
| **Cena** | Um momento jogável, num cenário (e local), com quem está lá | "Os heróis chegam à praça" |
| **Momento** | Uma linha do roteiro da cena, que o mestre marca como feito | "Um grito vem do beco" |
| **NPC** | Personagem do mestre, em forma de carta | Borin, o ferreiro |
| **Variação do NPC** | Como o NPC está **naquela cena** | Borin calmo · Borin ferido · Borin disfarçado |
| **Item** | Objeto; pode estar com um NPC, num local ou solto | Chave do porão (com o Borin) |

## 3. A carta do NPC: Encenação × Luta

O mestre vira a carta (filtro no topo da lista: 🎭 Encenação | ⚔ Luta).

| 🎭 Encenação (roleplay) | ⚔ Luta |
| --- | --- |
| Retrato (com animação liga/desliga) | Retrato com moldura de perigo |
| Quem é, em 1 frase | CA, PV, deslocamento |
| Jeito de falar / trejeito | Ataques (bônus, dano, alcance) |
| O que quer · o que esconde | Magias ou habilidades |
| O que sabe (pistas que pode dar) | Fraquezas e resistências |
| Atitude com o grupo (hostil → aliado) | Comportamento (foge com pouca vida? luta até o fim?) |
| Itens que carrega | Itens que carrega (e que podem cair) |

**Variação:** a carta base fica no Mundo. Na cena, o mestre escolhe a variação. A variação só guarda
o que **muda** (por exemplo, "PV 8/20, atitude hostil, está com a chave"). O resto vem da carta base.

## 4. Lógica dos acontecimentos (regras simples, sem programar)

Cada cena tem um **estado** e pode ter **gatilhos** do tipo *quando → então*:

| Estado da cena | Significa |
| --- | --- |
| 📝 Rascunho | o mestre ainda está montando |
| ✅ Pronta | tudo no lugar, pode ir para a mesa |
| 🎬 Em jogo | os jogadores estão vendo agora (só uma por vez) |
| ✔ Concluída | já aconteceu; vira registro no diário |
| ⏭ Pulada | os jogadores foram por outro caminho |

| Quando… | Então… | Exemplo |
| --- | --- | --- |
| o mestre marca um momento | mostra algo aos jogadores | "Grito no beco" → aparece o pino do Beco no mapa |
| os jogadores vão a um local | uma cena começa | foram à Barraca → começa "Conversa com o Borin" |
| um teste dá certo / errado | leva a cena A ou cena B | Persuasão ok → Borin conta do porão; falha → Borin expulsa |
| um NPC é derrotado | os itens dele ficam disponíveis | derrotou o ladrão → a Chave do porão aparece |
| a cena termina | sugere a próxima cena | "Exploram as barracas" → "Perseguição no beco" |

Os gatilhos começam **manuais**: o mestre aperta o botão, e o site só sugere o próximo passo.
Automatizar fica para depois, quando a gente vir o que se repete.

## 5. O mapa como palco

Na Oficina, a aba **🗺 Mapas** passa a ser o **palco** do cenário:

1. Abre o cenário (imagem e/ou mapa).
2. Arrasta **pinos de locais** para cima da imagem (Fonte, Barraca, Beco).
3. Escolhe uma cena: aparecem só os NPCs e os itens **daquela cena**, já posicionados.
4. Marca o que os jogadores **podem ver** (o resto fica escondido até o mestre revelar).
5. Na Mesa ao vivo, o mesmo palco abre para os jogadores, só com o que foi revelado.

Cenário **sem mapa**: mostra só a imagem representativa (por exemplo, a fachada da taverna).

## 6. Exemplo completo: Praça do Mercado

| Nível | Conteúdo |
| --- | --- |
| Sessão 2 | "Chegada a Dunas Altas" |
| Acontecimento | O roubo no mercado |
| Cenário | Praça do Mercado (mapa com grade) · locais: Fonte, Barraca do Borin, Beco |
| Cena 1 | **Chegam à praça** · local: Fonte · NPCs: Guarda (calmo) · momentos: descrever a praça → mercador oferece frutas |
| Cena 2 | **Exploram as barracas** · local: Barraca · NPCs: Borin (calmo, com a Chave) · gatilho: Persuasão CD 12 → pista do porão |
| Cena 3 | **Grito no beco** · local: Beco · NPCs: Ladrão (hostil, carta ⚔) · itens: Bolsa roubada · gatilho: ladrão derrotado → Bolsa e Chave liberadas |

## 7. Como isso encaixa no que já existe

| Já existe (migração 007) | O que muda |
| --- | --- |
| `sessoes` | continua |
| `cenas` (título, cenário, momentos, estado) | ganha `acontecimento_id`, `local_id` e os estados ⏭/✔ |
| `conteudos` (npc, cenario, item, evento, dinamica) | vira o **Mundo**. NPC ganha `dados.encenacao` e `dados.luta`; item ganha `dono` (NPC ou local) |
| `cenas_conteudos` (liga NPC/item à cena) | ganha `variacao` (o que muda naquela cena) e posição no mapa |
| — | **nova** `acontecimentos` (sessão, título, ordem) |
| — | **nova** `locais` (cenário, nome, posição x/y no mapa) |
| `mapas` | ligam-se a um cenário (`cenario_id`) |

Tudo isso entra numa **migração 008** nova. Nada do que existe se perde: as cenas de hoje ficam num
acontecimento "Geral" criado sozinho.

## 8. Decisões do DM MASTERS (20/12/2026)

1. **Evento e Dinâmica viram momentos** dentro da cena. ✅
2. **Um NPC aparece em várias cenas, com variações diferentes**, se o mestre quiser
   (o padeiro vendendo pão na praça de dia; o mesmo padeiro apanhando no beco à noite). ✅
3. **Acontecimento não é obrigatório.** Ele é um **bloco** que o mestre encaixa onde quiser (seção 10). ✅
4. **Abas: horizontal ou vertical?** Ainda em aberto. Vamos comparar num protótipo antes de decidir.

## 9. Princípio: ferramentas, não trilhos

A Oficina **não escreve a campanha**: o mestre escreve. O site dá **peças, atalhos e contas prontas**
(rolar, somar dano, sortear um item), mas nada é obrigatório e nada acontece sem o mestre mandar.
Todo campo é opcional; todo gatilho é um botão do mestre; todo número pode ser mudado na hora.

## 10. Acontecimentos como blocos (estilo programação por blocos)

A cena é uma pilha de **blocos** que o mestre monta e reorganiza arrastando:

| Bloco | Para quê | Exemplo |
| --- | --- | --- |
| 📜 Narração | texto para ler ou resumir | "A praça está cheia de barracas…" |
| ⚡ Evento | algo acontece | "Um grito vem do beco" |
| 🎲 Teste | pede uma perícia, com CD | Percepção CD 12 |
| 🎰 Dinâmica | minigame pronto (roubo, barganha…) | Roubar o bêbado |
| ⚔ Combate | abre o tabuleiro com os lados prontos | Ladrões × grupo |
| 🔀 Acontecimento | **caminho opcional**: "se os jogadores forem para…" leva a outra cena ou cenário | "Se forem para o lado contrário → Padeiro assaltado no beco (noite)" |

O 🔀 pode ter dentro dele outros blocos, como um "se" da programação. Se os jogadores não forem
por ali, ele fica guardado sem uso (e pode ser reaproveitado em outra sessão).

## 11. Tabuleiro de combate (o "board game" do mestre)

O que mais atrasa o mestre numa luta grande: lembrar a vida de todo mundo, de quem é a vez e quem
alcança quem. O tabuleiro resolve isso **na tela**:

- **Barra lateral de iniciativa:** todos na ordem dos turnos, cada um com a **barra de vida** (verde → vermelho),
  CA e condições (caído, envenenado…). Jogadores e NPCs juntos. Quem está na vez fica destacado.
- **Bonecos no mapa** com a vida em cima. O mestre arrasta, e o site mede o alcance pela grade.
- **Turno do NPC em 3 toques:** escolhe o NPC → escolhe o ataque da carta ⚔ → os alvos ao alcance acendem →
  toca no alvo → o banco rola o ataque e o dano → a vida cai sozinha → TCHAK! / PLÃO…
- **Grupos iguais:** "6 goblins" entram de uma vez, numerados (Goblin 1…6), cada um com a própria vida.
- **Botão desfazer** na última ação, porque mestre também erra.
- **Tudo vai para o histórico** do combate e o diário de cada personagem.
- Vida dos jogadores: segue o pacto (o mestre só mexe se o pacto deixar).

## 12. Mecânica de roubo (dinâmica interativa)

Não é uma regra para um NPC específico: é uma **mecânica** que vale para qualquer roubo. Jogador rouba NPC,
NPC rouba jogador e **jogador rouba jogador**. O objetivo é criar a resenha: quem viu, quem desconfia,
quem levou o quê.

**Quem participa**

| Papel | Quem pode ser | O que faz |
| --- | --- | --- |
| 🦝 Ladrão | jogador ou NPC | tenta pegar algo |
| 🎯 Alvo | jogador ou NPC | pode perceber (ou não) |
| 👀 Testemunhas | quem está na cena | cada uma pode notar o roubo, em segredo |
| 🎩 Mestre | sempre | aprova, ajusta a dificuldade e decide as consequências |

**Passo a passo**

1. **O jogador aperta 🤏 Tentar roubar** na tela dele (ou o mestre lança, se o ladrão for NPC).
   Escolhe o alvo e a intenção: **ouro**, **um item que viu** ou **qualquer coisa**.
2. **O mestre recebe o pedido** e confirma, mudando a dificuldade se quiser (alvo distraído, lugar cheio…).
3. **O banco rola** a perícia do ladrão (Prestidigitação ou Furtividade) contra a Percepção do alvo
   ou a CD que o mestre escolher.
4. **As testemunhas rolam Percepção sozinhas**, sem saber por quê. Quem passa recebe um aviso **só para ele**:
   *"Você viu a Lia mexendo na bolsa do Borin."* É daqui que sai a resenha.
5. **Deu certo:** abre o checklist. **Ouro** rola a quantia pela regra do mestre; **item visto** leva aquele item;
   **qualquer coisa** gira a **roleta** com os itens do alvo. O item muda de dono.
6. **Deu errado:** o alvo percebe (e quem viu também). O mestre decide o que acontece.
7. **Segredo:** os outros jogadores só sabem se perceberam. O mestre vê tudo e pode revelar depois.
   No histórico, o roubo aparece como "algo sumiu da sua bolsa" para a vítima que não percebeu.

**Regras de segurança**

- **Jogador × jogador** só vale se o **pacto da campanha** tiver a opção "roubos entre jogadores".
- O item só muda de ficha pela função do banco, como as rolagens: ninguém inventa o resultado.
- O mestre pode desfazer um roubo.

## 13. O que o jogador vê numa cena normal (decisão de 20/12/2026)

- **As cartas de NPC são ferramenta do mestre.** O lado de encenação (o que o NPC quer, esconde, sabe)
  **não aparece** para o jogador. Ele só conhece alguém pelo que acontece na mesa (e pelo Diário, se o mestre liberar).
- **O jogador vê só o que o mestre deixou visível.** Na prática, isso é o **mapa do cenário**, se o mestre preparou um:
  os locais, os bonecos e os itens que ele marcou como visíveis.
- **Sem mapa**, a tela do jogador fica simples: o nome da cena, o texto que o mestre quiser mostrar
  (ou uma imagem, se ele escolher) e os pedidos de teste. O resto acontece na conversa e na voz.
- **A ficha fica aberta ao lado**, para rolar o que o mestre pedir sem trocar de tela.

## 14. Itens no mapa (tamanho padrão)

- O site tem uma **biblioteca de itens prontos para o mapa**: pergaminho, chave, baú, poção, moeda, espada,
  livro, armadilha… Todos no **mesmo estilo** e no **tamanho da grade**.
- Tamanhos: **miúdo** (¼ de quadrado, por exemplo uma chave), **pequeno** (1 quadrado, um pergaminho),
  **grande** (2×2, um baú grande ou uma carroça). O item se ajusta sozinho à grade de cada mapa.
- O mestre arrasta o item para o mapa e escolhe: **visível** ou **escondido**.
- O item escondido pode ficar ligado a um **bloco de Teste**: *"Investigação CD 12 → se passar, revela o Pergaminho"*.

**Exemplo:**
1. O mestre pede **Investigação** e o pedido aparece na tela do jogador, com a perícia já destacada na ficha.
2. O jogador toca em rolar. O banco rola e aparece **SUCESSO!** (ou **FALHA**) bem grande, como num jogo.
3. Se passou, o **pergaminho surge no mapa** com um brilho. O jogador toca nele → **"Pegar"** → vai para o equipamento
   da ficha (se o pacto deixar) e fica no histórico: *"Sessão 1 · Cena 2 · encontrou um pergaminho velho"*.
4. O mestre pode revelar só para quem passou, ou para todos.

## 15. O dado do jogador (proposta de 22/12/2026)
Protótipo: `docs/prototipos/dado-flutuante.html`.
- **Bolha d20** flutuando por cima do mapa, como as conversas minimizadas de rede social. Arrasta para qualquer canto e gruda na borda mais perto.
- **Bandeja compacta** (dados livres d4…d100 e o último resultado) e **bandeja grande** (⤢) com a ficha: tocar num atributo ou perícia já rola o teste com o bônus.
- **Todas as 18 perícias** aparecem, não só as treinadas: ● treinada soma a proficiência, ◉ especialista soma 2×, ○ sem treino rola só com o modificador do atributo (borda tracejada). Filtro "Todas / Treinadas". Também ficam lá os 6 testes de atributo e as 6 salvaguardas (● nas proficientes).
- O resultado mostra a conta separada (ex.: `d20 9 + SAB 1`, `d20 12 + DES 3 + prof.×2 4`), para o jogador e o mestre entenderem de onde veio o número. Mesmas regras de `js/ficha.js` (`proficiencias`, `especialidades`).
- **📌 Prender ao lado**: a bandeja vira painel fixo à direita e o mapa encolhe (só no computador). **—** volta a ser bolha. **ⓘ** explica os botões.
- **Pedido do mestre**: o mestre escolhe o jogador e o teste (Percepção, roubo, briga…). Na bolha aparece um selo e um aviso; a perícia pedida pulsa; o resultado vai direto para o mestre.
- No celular a bandeja vira gaveta de baixo e a bolha fica acima da barra dos 5 lugares.
- 20 e 1 naturais mostram as reações do jerboa (`ReacaoDoD20`).
- **No site (23/12/2026):** `app/componentes/DadoFlutuante.jsx` (bolha, tamanhos, arrastar, som) + `BandejaDeDados` com a aba "Testes da ficha" (`app/testes.js`). Lugar e tamanho ficam em `toca.dado.lugar` e `toca.dado.tamanho`; o som em `toca.som`.
- Falta: o **pedido de teste do mestre** (tabela/canal novo, junto da migração 008).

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
    └── Acontecimentos .. "Chegada à cidade", "O roubo no mercado"
        └── Cenas ....... "Chegam à praça", "Exploram as barracas"
            ├── Cenário + Local onde acontece
            ├── NPCs presentes (com a variação daquela cena)
            ├── Itens em jogo
            └── Momentos (o roteiro: o que acontece, em ordem)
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

## 8. Perguntas para você decidir (com a minha sugestão)

1. **Evento e Dinâmica** (abas de hoje) viram **momentos** dentro da cena? *Sugestão: sim. Somem as abas,
   e o momento ganha o tipo: narração, evento, teste (dinâmica), combate.*
2. Um **NPC pode estar em duas cenas** da mesma sessão com variações diferentes? *Sugestão: sim.*
3. O **acontecimento** é obrigatório? *Sugestão: não. Sessão curta pode ir direto às cenas
   (ficam num acontecimento "Geral" invisível).*
4. Quantas **abas** a Oficina mantém? *Sugestão: 6. Visão geral (roteiro: acontecimentos → cenas) ·
   🗺 Palco (cenário + mapa) · 🌍 Mundo (cenários, NPCs, itens, com filtro) · 🧙 Jogadores · 📜 Histórico ·
   ⚙ Campanha.* Hoje são 11.

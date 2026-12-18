# Fase 2 — Perfis, Mesa do Mestre e histórico com sentido

> Estudo aplicado: antes de programar, fixamos o **vocabulário** e **onde os
> dados moram**. Um nome errado aqui vira bagunça no banco depois.

## 1. Vocabulário (para não confundir campanha com sessão)

| Termo | O que é | Exemplo | Pertence a |
|---|---|---|---|
| **Campanha** | A história inteira, com mundo, regras liberadas e jogadores | “Arquivo Augusta” | — |
| **Sessão** | Um capítulo: uma noite de jogo. Uma campanha tem 1, 10, 50 sessões | “Sessão 3 — 12/12” | Campanha |
| **Cenário** | Um lugar ou situação **preparado** pelo mestre, com itens e encontros. Pode ser visitado em mais de uma sessão | “Casa Abandonada” | Campanha |
| **Momento** | Quando o mestre **abre** um cenário dentro de uma sessão e depois **fecha** | “Casa Abandonada, aberta às 21h10 na Sessão 3” | Sessão + Cenário |
| **Encontro** | Uma batalha ou desafio dentro de um cenário | “Os cães no porão” | Cenário |
| **Evento** | Cada coisa registrada: rolagem, dano, cura, queda, morte, item achado | “Elara causou 14 de dano (combate)” | Momento (ou ficha livre) |

Regra de ouro: **o cenário é preparado uma vez; o momento acontece na sessão**.
Assim, voltar à Casa Abandonada na Sessão 5 gera um **novo momento**, e o
histórico da Sessão 3 continua separado.

## 2. Histórico com contexto (o que hoje falta)

Hoje a rolagem diz só “d20+5 = 17”. Cada **evento** passa a carregar:

```js
{
  tipo: 'rolagem' | 'dano_causado' | 'dano_sofrido' | 'cura' | 'queda' | 'morte' | 'item_achado' | 'nota',
  contexto: 'combate' | 'investigacao' | 'social' | 'exploracao' | 'descanso',
  rotulo: 'Ataque — Espada longa',
  valor: 17,
  detalhe: { expressao: '1d20+5', dados: [12] },
  personagemId, campanhaId, sessaoId, momentoId, encontroId,   // null numa ficha livre
  alvo: 'Cão do porão',                                         // opcional
  criadoEm: '2026-12-17T21:14:00Z'
}
```

- O **contexto** segue o momento: se o mestre abriu um encontro, as rolagens
  são “combate”; numa conversa, “social”. O jogador pode trocar.
- As **estatísticas** (maior dano, quedas, mortes, dano total) não são
  guardadas prontas: são calculadas a partir dos eventos.
- **Ficha livre** (sem campanha): os eventos ficam só na ficha, sem momento.

## 3. Onde guardar (a decisão que destrava tudo)

GitHub Pages só serve arquivos; não guarda dados de ninguém. Para perfis,
campanha compartilhada e histórico, precisamos de um **backend**:

| Opção | Prós | Contras |
|---|---|---|
| **Supabase** (recomendado) | PostgreSQL de verdade (o modelo relacional do plano), login pronto, tempo real, regras de acesso por linha (RLS), plano gratuito | Conta e projeto criados pelo dono; chave pública no site (isso é normal e seguro com RLS) |
| Firebase | Login e tempo real fáceis | Banco de documentos: consultas de estatística ficam mais difíceis |
| Servidor próprio (Node + Postgres) | Controle total | Hospedagem paga, manutenção, segurança por nossa conta |

O site continua no GitHub Pages; só os **dados** vão para o Supabase.

## 4. Perfis e papéis

- **Conta** (pessoa): e-mail/Google, apelido, avatar.
- **Papel é por campanha**, não global: a mesma pessoa é **mestre** numa e
  **jogadora** em outra. Tabela `membro (campanha_id, usuario_id, papel)`.
- Papéis: `mestre` (edita tudo da campanha, abre e fecha momentos),
  `jogador` (edita só as próprias fichas, vê o que o mestre revelou),
  `espectador` (só vê).
- Entrada na campanha por **link de convite**.

## 5. Mapa de batalha (tabletop)

- Grade quadrada (1,5 m por quadrado), imagem de fundo enviada pelo mestre.
- **Tokens** ligados às fichas (PV e condições aparecem no token) e aos inimigos
  do encontro.
- **Iniciativa**: ordem de turnos e destaque de quem age.
- **Névoa de guerra**: o mestre revela áreas.
- Cada ação no mapa gera **eventos** (seção 2), já ligados ao momento.
- Tecnologia: Canvas com Konva ou PixiJS; posições sincronizadas pelo tempo real.
- Ordem: só depois de perfis e momentos, porque o mapa depende dos dois.

## 6. React — o que muda (e o que não muda)

- React **não deixa o site bonito sozinho**. O visual vem do design (temas,
  componentes, animações). React ajuda a **organizar telas muito interativas**:
  a Mesa do Mestre, o mapa e as atualizações em tempo real.
- Plano: **Vite + React** dentro do mesmo repositório, com uma etapa de build no
  GitHub Actions. As regras (`regras.js`, `catalogo.js`, `js/srd/`) são
  reaproveitadas sem mudança, porque são funções puras.
- Primeiro em React: **Mesa do Mestre**. A ficha migra depois, tela por tela.

## 7. Sistema — pendências levantadas

- **Antecedentes**: o SRD 5.1 libera só **um** (Acólito). O plano é incluí-lo e
  permitir que o mestre crie antecedentes próprios na camada de campanha
  (perícias, ferramentas, idiomas, equipamento, característica).
- **Raças** (SRD: 9) com bônus de atributo, deslocamento e traços.
- **Alinhar anos 80 e cyberpunk** ao que a fantasia ganhou: classe e
  equipamento na guia, ataques ⚔/✦, Rituais e Programas no lugar do Grimório.

## 8. Ordem proposta

| Etapa | Precisa de servidor? | Entrega |
|---|---|---|
| A. Eventos com contexto na ficha (local) | Não | Histórico diz “combate/investigação/social”; estatísticas da ficha |
| B. Supabase + login + perfis ✅ código pronto | Sim | Conta, apelido, minhas fichas na nuvem |
| C. Campanha online + convite + papéis | Sim | Mestre e jogadores na mesma campanha |
| D. Sessões, cenários e momentos (Mesa do Mestre, em React) | Sim | Mestre abre e fecha momentos; eventos ligados |
| E. Itens descobertos e estatísticas | Sim | “Quem achou”, maior dano, mortes por sessão |
| F. Mapa de batalha + iniciativa | Sim | Tokens ligados às fichas, eventos automáticos |

## 9. Etapa B — como ficou

- Projeto Supabase criado pelo dono do projeto (região us-east-1, plano Free).
- `supabase/migrations/001_perfis_e_fichas.sql`: tabelas `perfis` e `fichas`, RLS
  (cada pessoa só vê e edita o que é seu) e o gatilho que cria o perfil no cadastro.
  É rodado à mão no **SQL Editor** do Supabase.
- `js/nuvem.js`: cliente do Supabase, login por link mágico, perfil e fichas.
  A URL e a *publishable key* ficam no código; são públicas por design.
- `js/sincronia.js` + `js/mesclagem.js`: local-first. A ficha continua no
  navegador; logado, ela sobe para a nuvem 2 s depois da última alteração e,
  ao abrir o site, as versões mais novas descem. Exclusões também sincronizam.
- `conta.html`: entrar, apelido, sincronizar e sair. O ☁ no menu mostra o estado.
- Limitação conhecida: a mesma ficha editada ao mesmo tempo em dois aparelhos
  fica com a alteração mais recente ("last write wins").

## 10. Visão ampliada (conversa de 19/12) — Sala da Campanha

Ideias registradas, com a tecnologia de cada uma e a ordem sugerida.

### Sala da Campanha (estilo Discord, dentro do site)
| Canal | Quem vê | Como |
|---|---|---|
| **Geral** (texto) | Todos da campanha | Supabase Realtime (mensagens em tempo real) |
| **Sala de voz** | Todos | WebRTC (ver abaixo) |
| **Privado com o mestre** (sussurro) | Jogador + mestre | Canal criado sob pedido do jogador |
| **Mesa do jogador** | Jogador + mestre | Cada jogador envia/vincula fichas; o mestre vê tudo detalhado |
| **Mesa do mestre** | Só o mestre | Notas, cenários preparados, momentos, controle de batalha |

Identidade na lista de membros: **nome do personagem em destaque** e, embaixo,
o **apelido da conta** (ex.: “Elara” / *DM MASTERS*). O mestre vê ficha, PV e
condições de cada um ao lado do nome.

### Voz
- WebRTC é o padrão dos navegadores para áudio em tempo real.
- **P2P (malha)**: grátis, usando o Supabase Realtime para “apresentar” os
  navegadores; funciona bem até ~5–6 pessoas. Algumas redes (4G, empresas)
  exigem um servidor TURN, que costuma ser pago.
- **Serviço gerenciado** (LiveKit Cloud, Daily): mais estável e escala melhor,
  tem plano gratuito limitado; precisa de uma função no servidor (Supabase
  Edge Function) para gerar o “ingresso” de cada pessoa.
- Recomendação: começar pelo texto; voz depois, testando P2P com o grupo real.

### Tabletop “2D com cara de 3D” (2.5D)
- É possível. Camadas: **2D de cima** com grade (base, rápido no celular) →
  **luz e sombra dinâmicas**, paredes que bloqueiam visão e **névoa por linha de
  visão** → tokens com altura/sombra, **dados 3D com física** → opcional:
  modo isométrico ou cena 3D.
- Ferramentas: **PixiJS** (2D acelerado por GPU, ótimo para mapa, luz e névoa),
  **Konva** (2D mais simples), **Three.js / Babylon.js** (3D), **cannon-es /
  Rapier** (física dos dados 3D).
- Recomendação: mapa 2D com PixiJS + névoa + luz; dados 3D com Three.js como
  “efeito especial”. 3D completo só se o 2.5D não bastar.

### Estúdio do Mestre
- Itens próprios com **mecânica própria** (não só renomear): dano, CA,
  propriedades, raridade, imagem — para as 3 temáticas.
- NPCs/inimigos (blocos de estatística), cenários com itens escondidos e
  encontros, mapas com névoa preparada.

### Minijogos interativos (originais da Toca do Queijo)
- **Quadro de pistas** (investigação): arrastar evidências, ligar com linhas,
  o mestre revela pistas no momento certo.
- **Mergulho na Rede** (netrunner): grafo de nós com defesas; cada passo é um
  teste de Hacking; tempo limitado; falhas acionam contra-ataques.
- **Fechaduras e cofres**, **cifras para decifrar**, **interrogatório** com
  tensão crescente.
- O mestre dispara o minijogo dentro de um momento; o resultado vira **evento**.

### Ordem sugerida
1. **Sala da Campanha** (base de tudo): campanha na nuvem, convite por link,
   papéis, lista de membros (personagem + apelido), canal Geral e Privado,
   envio de fichas ao mestre. **Em React** (Vite), pois é a primeira tela muito
   interativa e em tempo real.
2. **Mesa do Mestre**: sessões, cenários, momentos, histórico com contexto.
3. **Estúdio do Mestre**: itens, NPCs, cenários.
4. **Tabletop 2D** + névoa + iniciativa → luz dinâmica → dados 3D.
5. **Voz** (P2P primeiro).
6. **Minijogos** (Quadro de pistas e Mergulho na Rede primeiro).

## 11. Sala da Campanha — o que foi feito (passo 1)

**Banco** (`supabase/migrations/002_sala_da_campanha.sql`):

| Tabela | Para quê | Quem vê |
|---|---|---|
| `campanhas` | nome, temática, descrição, regras (`config`), código do convite | só membros |
| `membros` | quem está na campanha, papel (mestre/jogador), ficha ligada, nome do personagem | membros da mesma campanha |
| `canais` | `geral`, `voz`, `privado` (jogador ↔ mestre), `mesa` (entrega da ficha) | mestre vê todos; jogador vê geral, voz e os próprios |
| `mensagens` | texto, ficha entregue, aviso do sistema | quem vê o canal |

- Entrar só pelo **convite** (`entrar_na_campanha(codigo)`); trocar o convite
  (`novo_convite`) mata o link antigo. Ninguém se promove a mestre: a coluna
  `papel` não pode ser alterada pelo site.
- O mestre **lê** as fichas ligadas à campanha, mas não altera.
- **Lição aprendida (testada):** `insert ... returning` em `campanhas` falha,
  porque a regra de leitura é checada antes do gatilho tornar o criador
  membro. Por isso o site gera o id no navegador e cria sem pedir retorno.
- **Testes de segurança:** `supabase/testes/rodar.sh` sobe as migrações num
  PostgreSQL local (com um "mini-Supabase" simulado) e testa mestra, jogador e
  intrusa. Também confere que cada migração pode rodar duas vezes.

**Tela** (`sala.html` + `app/`, React + Vite):

- `app/logica.js` — regras puras (rotas, nomes de canal, ordem, resumo da
  ficha), testadas em `tests/sala.test.js`.
- `app/api.js` — conversa com o Supabase usando o **mesmo cliente** de
  `js/nuvem.js` (quem entrou na conta já está logado na Sala).
- `app/telas/` (Lista, Convite, Sala) e `app/componentes/` (Chat, Membros,
  Voz, PainelMesa, PainelMestre).
- **Tempo real:** mensagens novas e mudanças de membros chegam sozinhas
  (Supabase Realtime, respeitando as regras); a **presença** mostra quem está
  com a sala aberta (bolinha verde).
- O resto do site continua sem build. Só a Sala passa pelo Vite; o robô de
  publicação roda `npm ci && npm run build` e copia `_build/` por cima.

**Ainda não:** voz de verdade (a sala de voz mostra quem está presente),
editar regras da campanha dentro da Sala, sessões/cenários/momentos.

## 12. Campanhas e Sala juntas (revisão de permissões)

**O problema encontrado no teste:** a página Campanhas ainda era a antiga,
que salvava a campanha só no navegador. A Sala guardava ali uma cópia da
campanha da nuvem — e qualquer jogador conseguia abrir essa cópia e
renomear classes ou apagar itens do mestre. No banco nada mudava (a regra
RLS já barrava), mas a Guia da ficha do jogador passava a usar a cópia
alterada.

**O que mudou:**
- Uma página só: **Campanhas** (`campanhas.html`, React). Cada campanha tem
  as abas **Sala** e **Regras e itens**. `sala.html` virou um
  redirecionamento (os convites já enviados continuam valendo).
- A campanha mora **só na nuvem**. Mestre edita as regras ali mesmo (salva
  sozinho); o jogador vê um **resumo de leitura**, sem nenhum campo.
- `js/campanha.js` virou um **espelho de leitura**: a cada sincronia, refaz
  a cópia com o que está no banco (e apaga a de campanhas das quais a
  pessoa saiu). Mexer na cópia não muda nada para ninguém.
- **Sem arquivo de campanha.** Entrar = código (ou link) do convite.
  Campanhas antigas, só do aparelho, ganham o botão “Levar para a nuvem”
  (mantém o mesmo id, então as fichas continuam ligadas).
- Migração **003**: as mudanças de regras chegam em tempo real para quem
  está com a campanha aberta.

**Testes de permissão** (`supabase/testes/10_testa_sala.sql` e o teste no
navegador): o jogador NÃO consegue mudar nome, temática, descrição, regras,
itens; não apaga a campanha; não vira dono; não cria canal; não muda o
próprio papel — nem pela tela, nem chamando a API direto.

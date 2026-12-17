# Marca — A Toca do Queijo

> *Mais que um site. Um refúgio para suas aventuras.*

## Conceito
**Toca** (refúgio, segurança) + **jerboa** (o “rato-canguru” do deserto: esperto, ágil, sobrevivente) + **queijo** (recompensa, aventura).
O tema é **árabe/desértico**: a toca tem forma de **arco mourisco** (ultrapassado e apontado), com friso pontilhado como azulejaria, dunas na base e uma estrela no céu noturno. O padrão de fundo do site usa a **estrela de oito pontas** dos padrões geométricos árabes.

## Arquivos
| Arquivo | Uso | Tamanho |
|---|---|---|
| `assets/simbolo.svg` | Símbolo completo (cabeçalho, página inicial) | vetorial |
| `assets/favicon.svg` | Versão simplificada para aba do navegador | vetorial, legível a 16–32 px |
| `assets/icone-32.png` | Favicon para navegadores antigos | 32×32 |
| `assets/icone-180.png` | Ícone de “Adicionar à tela inicial” (iPhone) | 180×180 |
| `assets/icone-512.png` | Ícone de app (Android/PWA) | 512×512 |
| `assets/og-image.png` | Prévia ao compartilhar o link (WhatsApp, Discord) | 1200×630 |
| `docs/marca/gera-simbolo.py` | Script que gera os SVGs (o arco é calculado com geometria) | — |
| `docs/marca/referencias/` | Imagens de referência originais (não vão para o site) | — |

## Paleta
| Nome | Hex | Uso |
|---|---|---|
| Queijo | `#FFC928` | Cor primária, botões, destaques |
| Aventura | `#E08B1F` | Secundária, dunas, furos do queijo |
| Toca | `#1A1A1A` / `#141210` | Fundo |
| Creme | `#F6E9D7` | Texto, o jerboa |

## Tipografia (auto-hospedada em `fonts/`, licença SIL OFL)
- **Playfair Display** 800 — “QUEIJO”, títulos.
- **Montserrat** 500–700 — “A TOCA DO” (espaçado), textos e botões.

## Regra de aplicação
O cabeçalho e o rodapé usam **sempre** o tema da marca (`data-tema="toca"`). As fichas mantêm o tema próprio de cada temática (fantasia, anos 80, cyberpunk).

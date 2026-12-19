# Onde guardar as coisas — limites e plano B (pesquisa de 19/12/2026)

> Pergunta: o plano grátis do Supabase (1 GB de arquivos) vai limitar o projeto?
> Dá para guardar imagens e fichas em outro lugar (Notion, por exemplo)?

## 1. O que ocupa o quê hoje

| Coisa | Onde fica | Conta no Supabase? | Tamanho típico |
| --- | --- | --- | --- |
| Código do site (HTML, CSS, JavaScript, React) | GitHub Pages | **Não** | — |
| Fichas | Banco (PostgreSQL) + cópia no aparelho | Banco: 500 MB | 5 a 20 KB cada → **dezenas de milhares** de fichas |
| Conversa da Sala | Banco | Banco: 500 MB | ~0,5 KB por mensagem → **cerca de um milhão** |
| Imagens de mapas | Storage | Arquivos: 1 GB | 100 KB a 1 MB (já reduzimos para Full HD JPEG) → **~1.000 a 2.000 mapas** |
| Voz ao vivo (futuro, WebRTC P2P) | Vai direto entre os aparelhos | **Não** | — |
| Gravação de sessão (futuro, Bloco 10) | ? | Seria o problema | ~30 MB por hora de áudio |

Limites do plano grátis do Supabase hoje: **500 MB de banco, 1 GB de arquivos, 5 GB de
download por mês, 50 mil usuários ativos por mês**, e o projeto **pausa depois de 1 semana
sem uso** (os dados ficam guardados; é só reativar no painel).

**Conclusão:** para um projeto pessoal, com algumas mesas, o 1 GB não aperta tão cedo. O que
chega primeiro, nesta ordem:
1. **A pausa por inatividade** (uma semana sem ninguém usar).
2. **Os 5 GB de download por mês.** Cada vez que alguém abre um mapa de 500 KB, gasta 0,5 MB.
   Dá uns 10 mil carregamentos de mapa por mês.
3. **Gravar áudio de sessões**, se um dia fizermos isso. Esse sim lota rápido.

## 2. As alternativas pesquisadas

| Opção | Grátis | Serve para nós? | Por quê |
| --- | --- | --- | --- |
| **Notion** | Arquivo até 5 MiB no plano grátis; ~3 pedidos por segundo | **Não** | A chave do Notion não pode ficar no navegador (precisaria de um servidor); os links das imagens expiram; o limite de pedidos é baixo para uma mesa ao vivo; a partir de set/2026 o plano grátis também limita blocos criados pela API. O Notion é ótimo para **anotações do mestre**, não para ser o "disco" de um site. |
| **Google Drive** | 15 GB da conta | **Não** | Cada pessoa teria que dar permissão à própria conta Google, ou precisaríamos de um servidor com a chave; não foi feito para servir imagens a um site. |
| **Cloudflare R2** | **10 GB** de arquivos e **download sem custo** | **Sim — melhor plano B** | Funciona igual ao Storage de hoje (endereços assinados, pasta privada). Precisa de um "assinador" pequeno (uma função no próprio Supabase ou um Worker da Cloudflare, também grátis), porque a chave secreta não pode ir para o navegador. |
| **Backblaze B2** | ~10 GB; download grátis até 3× o que está guardado | Sim, alternativa | Parecido com o R2; o download é limitado, a não ser que passe pela Cloudflare. |
| **Cloudinary** | 25 "créditos" por mês (1 crédito = 1 GB guardado **ou** 1 GB de download) | Talvez | Muito bom para imagens (redimensiona sozinho), mas os créditos somam guardar + baixar, e o envio direto do navegador sem servidor abre espaço para abuso. |
| **Supabase Pro** | US$ 25/mês | Só se crescer muito | 8 GB de banco, 100 GB de arquivos, nunca pausa. |

## 3. Recomendação

1. **Agora: continuar só com o Supabase.** Ele cobre login, banco, tempo real e imagens com
   folga para o tamanho do projeto. Já reduzimos o peso: só JPEG, no máximo Full HD, até 3 MB.
2. **Deixar a troca fácil (já está assim):** tudo o que mexe com imagens passa por três funções
   de `app/api.js` (`criarMapa`, `urlDaImagem`, `apagarMapa`). Trocar o Storage pelo R2 mexe
   só nelas e numa pequena função "assinadora" — as telas não mudam.
3. **Quando migrar as imagens para o Cloudflare R2:**
   - o Storage passar de ~700 MB; **ou**
   - os downloads chegarem perto de 5 GB num mês; **ou**
   - começarmos a gravar áudio de sessões.
4. **Contra a pausa por inatividade:** usar o site pelo menos uma vez por semana, ou reativar
   no painel quando pausar (os dados não se perdem).
5. **Garantia das fichas:** elas já vivem também no aparelho (funcionam sem internet). Dá para
   acrescentar um botão "baixar cópia de todas as minhas fichas" como seguro extra.
6. **Notion:** fica como ideia para outra coisa — por exemplo, um dia exportar o diário da
   campanha para o Notion do mestre — e não como depósito de arquivos do site.

## Fontes

- Supabase — cobrança e limites: https://supabase.com/docs/guides/platform/billing-on-supabase · preços: https://supabase.com/pricing · banco de 0,5 GB por projeto: https://supabase.com/changelog/33121-relaxing-database-size-limit-on-free-plan-0-5-gb-database-size-per-project
- Cloudflare R2 — preços e plano grátis: https://upstash.com/kb/cloudflare-r2-pricing-in-2026-storage-operations-and-real-monthly-bills · endereços assinados: https://developers.cloudflare.com/r2/api/s3/presigned-urls/ · CORS: https://developers.cloudflare.com/r2/buckets/cors
- Notion — arquivos: https://developers.notion.com/docs/working-with-files-and-media · limites de pedidos: https://developers.notion.com/reference/request-limits · https://developers.notion.com/reference/rate-limits
- Backblaze B2: https://www.backblaze.com/cloud-storage/solutions/developers · com Cloudflare: https://www.backblaze.com/blog/backblaze-and-cloudflare-partner-to-provide-free-data-transfer/
- Cloudinary — planos: https://cloudinary.com/documentation/billing_and_plans
- Comparação geral: https://freetier.co/articles/free-object-storage-tiers-2026

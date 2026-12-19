// =====================================================================
// EmBreve.jsx — Divisões da campanha que já têm lugar no layout, mas
// ainda serão construídas (Sessões e NPCs). Mostra o que vai ter ali,
// para o mestre e os jogadores saberem — e para discutirmos o desenho.
// =====================================================================
const CONTEUDO = {
  sessoes: {
    titulo: '📅 Sessões',
    mestre: [
      'Cada encontro vira uma sessão numerada (Sessão 1, 2, 3…) com data e um título.',
      'Antes: o preparo — mapas, NPCs, itens e anotações que você vai usar naquela sessão.',
      'Durante: "Começar sessão" separa a conversa, as rolagens e os mapas abertos daquela noite.',
      'Depois: um resumo (o que aconteceu, quem apareceu, o que foi ganho) e o interlúdio até a próxima.',
      'Linha do tempo da campanha: volte a qualquer sessão antiga e veja o que foi feito.',
    ],
    jogador: [
      'O diário da campanha: as sessões que já aconteceram, com o resumo que o mestre liberar.',
      'A data da próxima sessão.',
    ],
  },
  npcs: {
    titulo: '👹 NPCs e inimigos',
    mestre: [
      'Seus NPCs, criaturas e inimigos, com ficha simples (PV, CA, ataques) ou do bestiário do SRD.',
      'Marque quem os jogadores já conhecem: só esses aparecem para eles.',
      'Na Mesa, viram tokens com um toque — e entram na iniciativa.',
      'Anotações secretas de cada NPC (motivação, segredos), só para você.',
    ],
    jogador: [
      'Os NPCs que o grupo já conheceu, com retrato e o que o mestre revelar.',
    ],
  },
};

export function EmBreve({ qual, souMestre }) {
  const c = CONTEUDO[qual];
  return (
    <section className="cartao em-breve">
      <h2>{c.titulo} <span className="tag tag-futuro">em construção</span></h2>
      <p className="texto-suave">{souMestre ? 'O que esta divisão vai ter para você, mestre:' : 'O que vai aparecer aqui:'}</p>
      <ul>{(souMestre ? c.mestre : c.jogador).map((t) => <li key={t}>{t}</li>)}</ul>
    </section>
  );
}

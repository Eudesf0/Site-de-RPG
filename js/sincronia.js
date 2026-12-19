// =====================================================================
// sincronia.js — Liga as fichas do navegador à nuvem, se a pessoa
// tiver entrado na conta. Sem conta, não faz nada (e nem carrega a
// biblioteca do Supabase).
//
// Fluxo:
//   1. ao abrir a página: baixa da nuvem, mescla (mesclagem.js) e envia
//      o que for mais novo aqui;
//   2. a cada "toca:ficha-salva" (armazenamento.js): envia aquela ficha
//      depois de 2 s sem mudanças (debounce, para não mandar a cada tecla);
//   3. a cada "toca:ficha-removida": apaga também na nuvem;
//   4. refaz a cópia de leitura das campanhas (campanha.js).
// Um indicador ☁ no menu mostra o estado.
// =====================================================================

import { nuvemAtiva, usuarioAtual, listarFichasNuvem, enviarFichas, apagarFichasNuvem, obterPerfil, listarCampanhasNuvem } from './nuvem.js';
import { listarFichas, gravarDaNuvem, fichasExcluidas, esquecerExcluidas, esquecerFichasAlheias } from './armazenamento.js';
import { mesclarFichas, idValidoNaNuvem } from './mesclagem.js';
import { espelharTodas, campanhaParaLocal } from './campanha.js';
import { lembrarApelido } from './menu.js';

const linkConta = () => document.querySelector('.link-conta');
function indicar(estado, titulo) {
  const a = linkConta();
  if (!a) return;
  a.dataset.nuvem = estado;
  a.title = titulo;
}

/** Sincroniza tudo agora. Devolve um resumo ou null se não estiver logado. */
/** Cópia de leitura das campanhas no aparelho (a Guia da ficha usa). */
export async function atualizarEspelhoDeCampanhas(meuId) {
  const lista = await listarCampanhasNuvem();
  espelharTodas(lista.map((c) => campanhaParaLocal(c, {
    mestre: c.membros?.find((m) => m.papel === 'mestre')?.perfis?.apelido || '',
    papel: c.membros?.find((m) => m.usuario_id === meuId)?.papel || 'jogador',
  })));
  return lista;
}

export async function sincronizarAgora() {
  const u = await usuarioAtual();
  if (!u) { indicar('off', 'Sem conta: fichas só neste navegador'); return null; }
  indicar('sincronizando', 'Sincronizando…');
  try {
    const nuvem = await listarFichasNuvem(u.id);
    esquecerFichasAlheias(nuvem.alheias);   // cópias antigas das fichas dos jogadores (no aparelho do mestre)
    const r = mesclarFichas(listarFichas(), nuvem, fichasExcluidas().filter((id) => !nuvem.alheias.includes(id)));
    await apagarFichasNuvem(r.apagarNaNuvem);
    esquecerExcluidas(r.apagarNaNuvem);
    // Envia em lote; se o lote falhar, tenta uma por uma — assim UMA ficha
    // com problema não impede as outras de subirem.
    const falhas = [];
    try { await enviarFichas(r.enviar); } catch {
      for (const f of r.enviar) { try { await enviarFichas([f]); } catch (e) { falhas.push({ nome: f.nome || 'Sem nome', erro: e.message }); } }
    }
    for (const f of r.baixar) gravarDaNuvem(f);
    await atualizarEspelhoDeCampanhas(u.id).catch(() => { /* sem a 002 ainda: segue só com as fichas */ });
    const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (falhas.length) indicar('erro', `${falhas.length} ficha(s) não subiram: ${falhas[0].erro}`);
    else indicar('ok', `Sincronizado às ${hora}`);
    return { enviadas: r.enviar.length - falhas.length, baixadas: r.baixar.length, ignoradas: r.ignoradas.length, falhas };
  } catch (e) {
    indicar('erro', e.message);
    throw e;
  }
}

/**
 * Liga a sincronia nesta página.
 * @param {{ aoBaixar?: () => void, forcar?: boolean }} o
 *   aoBaixar: chamado quando chegaram fichas da nuvem (para redesenhar);
 *   forcar: carrega a nuvem mesmo sem a marca local (página Conta).
 */
export async function iniciarSincronia({ aoBaixar, forcar = false } = {}) {
  const voltouDoLink = /access_token|code=|error_description/.test(location.hash + location.search);
  if (!forcar && !nuvemAtiva() && !voltouDoLink) return null;

  try {
    const r = await sincronizarAgora();
    if (r?.baixadas && aoBaixar) aoBaixar();
    const perfil = r ? await obterPerfil().catch(() => null) : null;
    if (perfil) lembrarApelido(perfil.apelido || '');
  } catch { /* o indicador já mostra o erro; o site continua funcionando local */ }

  let timer;
  const pendentes = new Map();
  window.addEventListener('toca:ficha-salva', (e) => {
    if (!nuvemAtiva() || !idValidoNaNuvem(e.detail.id)) return;
    pendentes.set(e.detail.id, e.detail);
    indicar('sincronizando', 'Enviando…');
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const lote = [...pendentes.values()];
      pendentes.clear();
      try {
        await enviarFichas(lote);
        indicar('ok', `Salvo na nuvem às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`);
      } catch (err) { indicar('erro', err.message); }
    }, 2000);
  });
  window.addEventListener('toca:ficha-removida', async (e) => {
    if (!nuvemAtiva() || !idValidoNaNuvem(e.detail.id)) return;
    try { await apagarFichasNuvem([e.detail.id]); esquecerExcluidas([e.detail.id]); } catch { /* tenta de novo na próxima sincronia */ }
  });
  return true;
}

// Kit da Toca: as peças de carregamento prontas para o React.
// O visual mora em css/style.css (procure "Kit da Toca"); aqui só montamos o HTML.
// Guia: docs/KIT-DA-TOCA.md

/** O ratinho pulando com um texto. `emLinha` = versão pequena, ao lado do texto. */
export function Carregando({ texto = 'Farejando…', emLinha = false, como: Tag = 'div' }) {
  return <Tag className={emLinha ? 'carregando em-linha' : 'carregando'} role="status" aria-live="polite">{texto}</Tag>;
}

/** Cobre a tela inteira enquanto algo grande carrega (trocar de página, recarregar). */
export function CortinaCarregando({ texto = 'Abrindo a toca…' }) {
  return <div className="cortina-carregando"><Carregando texto={texto} /></div>;
}

/** Areia brilhando no formato do que vai chegar: um título e algumas linhas. */
export function Esqueleto({ linhas = 3, titulo = true, avatar = false }) {
  return (
    <div className="esqueleto-bloco" role="status" aria-label="Carregando">
      {avatar && <span className="esqueleto-avatar" />}
      <div style={{ flex: 1 }}>
        {titulo && <span className="esqueleto-titulo" />}
        {Array.from({ length: linhas }, (_, i) => <span key={i} className="esqueleto-linha" />)}
      </div>
    </div>
  );
}

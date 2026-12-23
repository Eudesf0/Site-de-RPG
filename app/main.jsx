// Ponto de entrada da Sala: monta o React dentro de <div id="raiz-sala">.
import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import './sala.css';
import './jerboa.css';
import './dado.css';

createRoot(document.getElementById('raiz-sala')).render(<App />);

// Mesmo indicador de nuvem (☁) e apelido no menu que as outras páginas usam.
import('../js/sincronia.js').then((m) => m.iniciarSincronia());

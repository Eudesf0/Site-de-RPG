// =====================================================================
// vite.config.js — Como o Vite monta a Sala da Campanha (React).
//
// ESTUDO APLICADO: o resto do site continua "sem build" (HTML + JS
// puro). Só a campanhas.html (com a Sala) passa pelo Vite, que transforma o JSX do React
// em JS comum e junta tudo em _build/. O robô de publicação copia o
// site normal e, por cima, a campanhas.html montada.
//   npm run dev    → servidor de desenvolvimento (site inteiro + Sala)
//   npm run build  → gera _build/campanhas.html e _build/sala/*.js
// =====================================================================
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',              // caminhos relativos: funciona em /Site-de-RPG/
  publicDir: false,        // css/, assets/ etc. já são copiados pelo robô
  build: {
    outDir: '_build',
    emptyOutDir: true,
    assetsDir: 'sala',
    rollupOptions: { input: { campanhas: 'campanhas.html' } },
  },
  server: { port: 5173 },
});

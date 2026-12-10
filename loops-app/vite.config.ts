import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// La app se publica en /loops/ dentro del sitio de la landing.
// El build sale a ../loops (carpeta estática servida por Vercel).
export default defineConfig({
  base: '/loops/',
  plugins: [react()],
  build: { outDir: '../loops', emptyOutDir: true },
});

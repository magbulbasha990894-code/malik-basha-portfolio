import { defineConfig } from 'vite';
// Builds into the folder above, beside style.css and the pictures. One plain script, so the site runs from any host.
export default defineConfig({
  base: './', publicDir: false, server: { fs: { allow: ['..'] } },
  build: { outDir: '..', emptyOutDir: false, target: 'es2020', modulePreload: false, chunkSizeWarningLimit: 900, rollupOptions: { output: { format: 'iife', entryFileNames: 'site.js' } } },
  plugins: [
    { name: 'plain-script', enforce: 'post', transformIndexHtml: { order: 'post', handler: (h) => h.replace(/<script type="module" crossorigin src/g, '<script defer src') } },
    { name: 'files-above', configureServer(s) { s.middlewares.use((q, _r, next) => { if (/^\/(style\.css|pieces\/|stills\/)/.test(q.url ?? '')) q.url = `/@fs${decodeURI(new URL('..', import.meta.url).pathname)}${q.url!.slice(1)}`; next(); }); } },
  ],
});

import { defineConfig } from 'vite';

/* GitHub Pages serves this app from a subpath (/voffice/), so everything is relative.
   The build is flat: no assets/ folder and no hashed names, which keeps a project-page
   deploy to a handful of stable files. */
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: '',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name][extname]'
      }
    }
  }
});

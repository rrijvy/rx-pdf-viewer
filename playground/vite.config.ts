import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const root = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    // The library's own source, so edits show at once. Import it exactly as an app would.
    alias: {
      'rx-pdf-viewer/dist/index.css': root('src/styles.css'),
      'rx-pdf-viewer': root('src/index.ts'),
      'pdfjs-dist': root('node_modules/pdfjs-dist'),
    },
    // The library's folder has its own React. Two copies on one page break hooks.
    dedupe: ['react', 'react-dom'],
  },
  // Pre-bundling breaks the worker's `?url` import.
  optimizeDeps: { exclude: ['pdfjs-dist'] },
  server: { port: 5173, fs: { allow: [root('')] } },
})

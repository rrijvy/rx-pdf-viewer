import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const fromRoot = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))

// Default: "rx-pdf-viewer" is the live source in ../src, so library edits hot-reload.
// `--mode dist`: no alias, so it resolves through the package's real `exports` to ../dist.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias:
      mode === 'dist'
        ? []
        : [
            { find: 'rx-pdf-viewer/dist/index.css', replacement: fromRoot('src/styles.css') },
            { find: /^rx-pdf-viewer$/, replacement: fromRoot('src/index.ts') },
          ],
    // The library sits outside this folder and would otherwise load its own copies.
    dedupe: ['react', 'react-dom', 'pdfjs-dist'],
  },
  server: { port: 5173, strictPort: true, fs: { allow: [fromRoot('')] } },
}))

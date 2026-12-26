import { createRequire } from 'node:module'
import { statSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// PGlite's package exports don't expose dist/, but we need the raw wasm and
// data files so the app can download them itself and report real progress.
const require = createRequire(import.meta.url)
const pgliteDist = require.resolve('@electric-sql/pglite').replace(/index\.cjs$/, '')
const PGLITE_WASM = `${pgliteDist}pglite.wasm`
const PGLITE_DATA = `${pgliteDist}pglite.data`

export default defineConfig({
  // Relative base so the build works on GitHub Pages under /<repo>/ and at a root domain.
  base: './',
  plugins: [react()],
  resolve: {
    // Regex form so the ?url suffix survives the rewrite.
    alias: [
      { find: /^pglite-asset\/wasm/, replacement: PGLITE_WASM },
      { find: /^pglite-asset\/data/, replacement: PGLITE_DATA },
    ],
  },
  // Uncompressed sizes, so the progress bar can measure decoded bytes against a
  // real total (Content-Length reports the gzipped size and would never reach 100%).
  define: {
    __PGLITE_WASM_BYTES__: statSync(PGLITE_WASM).size,
    __PGLITE_DATA_BYTES__: statSync(PGLITE_DATA).size,
  },
  // PGlite ships a wasm+fs bundle that Vite's dep optimizer must not pre-bundle.
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  worker: { format: 'es' },
  build: {
    // No modulepreload polyfill script on the critical path; every browser
    // that can run PGlite/WASM supports modulepreload natively.
    modulePreload: { polyfill: false },
  },
})

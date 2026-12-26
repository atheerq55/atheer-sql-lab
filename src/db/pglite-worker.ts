import { PGlite } from '@electric-sql/pglite'
import { OpfsAhpFS } from '@electric-sql/pglite/opfs-ahp'
import { worker } from '@electric-sql/pglite/worker'
import wasmUrl from 'pglite-asset/wasm?url'
import dataUrl from 'pglite-asset/data?url'
import { BOOT_CHANNEL, type BootProgress } from './boot-channel'

// Runs Postgres (WASM) off the main thread so long queries never freeze the UI.
//
// Desktop retains OPFS. Mobile uses a separate IndexedDB database when possible;
// persistence must be verified on real devices before production use.
//
// OPFS's access-handle-pool VFS preallocates a fixed number of sync handles.
// Its default of 1000 is barely above what initdb alone needs, so on some
// profiles boot died with "No more file handles available in the pool". The
// pool below has real headroom for user tables, indexes and WAL; the extra
// handles cost roughly 250ms of boot.
const INITIAL_POOL_SIZE = 4000
const MAINTAINED_POOL_SIZE = 500

const TOTAL_BYTES = __PGLITE_WASM_BYTES__ + __PGLITE_DATA_BYTES__

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(BOOT_CHANNEL) : null
const report = (p: BootProgress) => channel?.postMessage(p)

/**
 * Fetches an asset while reporting decoded bytes.
 *
 * PGlite would happily fetch these itself, but then the ~5MB download is
 * invisible and the app just looks frozen. Content-Length is the gzipped
 * length, so progress is measured against the known uncompressed size instead.
 */
async function fetchWithProgress(url: string, onChunk: (bytes: number) => void): Promise<Response> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 45000)
  let res: Response
  try { res = await fetch(url, { signal: ctl.signal }) } finally { clearTimeout(timer) }
  if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status} ${res.statusText}`)
  if (!res.body) return res

  const reader = res.body.getReader()
  const stream = new ReadableStream({
    async pull(controller) {
      const { done, value } = await reader.read()
      if (done) {
        controller.close()
        return
      }
      onChunk(value.byteLength)
      controller.enqueue(value)
    },
    cancel(reason) {
      return reader.cancel(reason)
    },
  })
  return new Response(stream, { headers: res.headers })
}

worker({
  async init(options) {
    const dataDir = options.dataDir ?? 'pg-sandbox'

    let loaded = 0
    const onChunk = (bytes: number) => {
      loaded += bytes
      report({ phase: 'downloading', loaded, total: TOTAL_BYTES })
    }

    // Both in flight at once — they are independent and this is the slow part.
    const [wasmModule, fsBundle] = await Promise.all([
      fetchWithProgress(wasmUrl, onChunk).then(async (r) => WebAssembly.compile(await r.arrayBuffer())),
      fetchWithProgress(dataUrl, onChunk).then((r) => r.blob()),
    ])

    report({ phase: 'starting' })
    return new PGlite({
      ...(dataDir.startsWith('idb://') || dataDir.startsWith('memory://')
        ? { dataDir }
        : { fs: new OpfsAhpFS(dataDir.replace(/^opfs-ahp:\/\//, ''), {
          initialPoolSize: INITIAL_POOL_SIZE,
          maintainedPoolSize: MAINTAINED_POOL_SIZE,
        }) }),
      relaxedDurability: false,
      pgliteWasmModule: wasmModule,
      fsBundle,
      loadDataDir: options.loadDataDir,
    })
  },
})

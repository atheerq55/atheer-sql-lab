/// <reference types="vite/client" />

declare const __PGLITE_WASM_BYTES__: number
declare const __PGLITE_DATA_BYTES__: number

declare module 'pglite-asset/wasm?url' {
  const url: string
  export default url
}
declare module 'pglite-asset/data?url' {
  const url: string
  export default url
}

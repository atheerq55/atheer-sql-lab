/** Boot progress travels worker -> main thread out of band of PGlite's own RPC. */
export const BOOT_CHANNEL = 'pgs-boot'

export type BootProgress =
  | { phase: 'downloading'; loaded: number; total: number }
  | { phase: 'starting' }
  | { phase: 'seeding' }
  | { phase: 'ready' }

// auto: the crab follows what Claude is doing; manual: it keeps what /crab picked.
export type Pet = { action: string; status: string; mode: 'auto' | 'manual' }

declare module 'claude-code' {
  interface PluginState {
    'crab-runway': { pet: Shaped<Pet> }
  }
}

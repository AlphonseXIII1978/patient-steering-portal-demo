/// <reference types="vite/client" />

declare module '@reference-data/*.json' {
  const data: Record<string, unknown>
  export default data
}

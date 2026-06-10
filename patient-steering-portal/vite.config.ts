import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@reference-data': path.resolve(__dirname, '../reference-data'),
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: true,
    port: 5175,
    strictPort: false,
    open: false,
    fs: {
      allow: [path.resolve(__dirname, '..'), path.resolve(__dirname, '../reference-data')],
    },
  },
  preview: {
    host: true,
    port: 4175,
    strictPort: false,
  },
})

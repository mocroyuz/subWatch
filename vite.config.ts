import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    // The pages are drawn during the build without Supabase, so without its keys.
    alias: isSsrBuild ? [{ find: /^.*\/lib\/supabase$/, replacement: fileURLToPath(new URL('./src/lib/supabase.build.ts', import.meta.url)) }] : [],
  },
  build: isSsrBuild ? { copyPublicDir: false } : { manifest: true },
  preview: {
    allowedHosts: ['subwatch.onrender.com'],
  },
}))

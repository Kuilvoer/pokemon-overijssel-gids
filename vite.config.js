import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' keeps the build portable: it works from any folder or subpath.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})

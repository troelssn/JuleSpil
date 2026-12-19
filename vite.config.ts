import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves the site from /JuleSpil/.
export default defineConfig({
  base: '/JuleSpil/',
  plugins: [react()],
})

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://superwup.github.io/dashboard-tokens/
export default defineConfig({
  base: '/dashboard-tokens/',
  plugins: [react()],
})

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // In development the UI runs on :5173 and the Spring Boot API on :8080
    // (override with API_PROXY=http://localhost:PORT if the backend uses another port)
    proxy: { '/api': process.env.API_PROXY || 'http://localhost:8080' },
  },
})

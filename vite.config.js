import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [tailwindcss(),react()],
  server: {
    // Serve index.html for all routes so React Router handles them
    historyApiFallback: true,
  },
  preview: {
    // Also needed for `npm run preview`
    historyApiFallback: true,
  },
})
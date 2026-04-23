import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { 
    port: 8888, 
    host: true,
    allowedHosts: ['thrush-clean-bass.ngrok-free.app', 'ninety-frogs-follow.loca.lt', 'localhost', '127.0.0.1'],
    hmr: {
      host: 'thrush-clean-bass.ngrok-free.app',
      protocol: 'wss',
      clientPort: 443
    },
    proxy: {
      '/auth': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/companies': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/events': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/users': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/scanner': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/attendee': { target: 'http://127.0.0.1:8001', changeOrigin: true },
      '/staff-api': { target: 'http://127.0.0.1:8001', changeOrigin: true }
    }
  }
})

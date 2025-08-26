import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Set base path based on environment
  
  return {
    plugins: [
      react(),
      {
        name: 'remove-dot-from-assets',
        transformIndexHtml(html) {
          // Replace ./assets/ with assets/ in the HTML content
          return html.replace(/\.\/assets\//g, 'assets/')
        }
      }
    ],
    envDir: './',
    base: "",
    define: {
      __ROUTER_BASENAME__: JSON.stringify(mode === 'production' ? '/static' : '')
    },
    server: {
      allowedHosts: [
        'kaerazu.xxxy.info',
        'jm.fraft.org'
      ]
    }
  }
})

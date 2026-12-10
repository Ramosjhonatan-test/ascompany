import { fileURLToPath, URL } from 'node:url'

import { createLogger, defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

// En desarrollo, /api se redirige al backend NestJS.
// API_PROXY permite apuntar a otro backend (por ejemplo, uno con la base de pruebas).
const BACKEND = process.env.API_PROXY ?? 'http://localhost:3000'

/**
 * Si el backend no está encendido, Vite imprime un error largo por cada solicitud.
 * Se reemplaza por un aviso claro, como máximo cada 30 segundos.
 */
const logger = createLogger()
const errorOriginal = logger.error.bind(logger)
let ultimoAviso = 0
logger.error = (msg, opciones) => {
  if (msg.includes('http proxy error') && msg.includes('ECONNREFUSED')) {
    if (Date.now() - ultimoAviso > 30_000) {
      ultimoAviso = Date.now()
      logger.warn(
        `\n  ⚠  El backend todavía no responde en ${BACKEND}.\n` +
          '     Si acaba de iniciarlo, espere unos segundos. Si no, inícielo con\n' +
          '     npm run dev  (en la carpeta del proyecto: levanta backend y frontend)\n',
        { timestamp: true },
      )
    }
    return
  }
  errorOriginal(msg, opciones)
}

// https://vite.dev/config/
export default defineConfig({
  customLogger: logger,
  plugins: [vue(), vueDevTools(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: { '/api': BACKEND },
  },
})

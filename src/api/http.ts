import axios, { AxiosError } from 'axios'

/** Cliente HTTP único hacia la API (en desarrollo, Vite redirige /api al backend). */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: 30_000,
})

const CLAVE_TOKEN = 'ascompany.token'

/** El token se guarda en sessionStorage: se borra al cerrar el navegador. */
export const token = {
  obtener: () => sessionStorage.getItem(CLAVE_TOKEN),
  guardar: (t: string) => sessionStorage.setItem(CLAVE_TOKEN, t),
  borrar: () => sessionStorage.removeItem(CLAVE_TOKEN),
}

http.interceptors.request.use((config) => {
  const t = token.obtener()
  if (t) config.headers.Authorization = `Bearer ${t}`
  return config
})

/** Se llama cuando el servidor responde 401 (sesión vencida). La registra el store de sesión. */
let alExpirar: (() => void) | null = null
export const alExpirarSesion = (fn: () => void) => (alExpirar = fn)

http.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    const url = error.config?.url ?? ''
    if (
      error.response?.status === 401 &&
      !url.includes('/auth/login') &&
      !url.startsWith('/consulta')
    ) {
      alExpirar?.()
    }
    return Promise.reject(error)
  },
)

/** Mensaje legible de un error de la API. */
export function mensajeError(e: unknown): string {
  if (e instanceof AxiosError) {
    if (!e.response) return 'No hay conexión con el servidor'
    const m = (e.response.data as { message?: string | string[] } | undefined)?.message
    if (Array.isArray(m)) return m.join('. ')
    if (typeof m === 'string') return m
    if (e.response.status === 413) return 'El archivo es demasiado grande (máximo 4 MB)'
    if (e.response.status === 429)
      return 'Demasiados intentos. Espere un momento e intente de nuevo.'
    return `Error ${e.response.status}`
  }
  return e instanceof Error ? e.message : 'Error inesperado'
}

/** Abre un PDF o descarga un Excel protegido (envía el token). */
export async function abrirArchivo(
  ruta: string,
  nombre?: string,
  params?: Record<string, unknown>,
) {
  const r = await http.get<Blob>(ruta, { responseType: 'blob', params })
  abrirBlob(r.data, nombre)
}

export function abrirBlob(blob: Blob, nombre?: string) {
  const url = URL.createObjectURL(blob)
  if (blob.type === 'application/pdf' && !nombre) {
    window.open(url, '_blank', 'noopener')
  } else {
    const a = document.createElement('a')
    a.href = url
    a.download = nombre ?? 'archivo'
    a.click()
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export interface EstadoSalud {
  estado: string
  baseDatos: string
  fecha: string
}

export const verificarSalud = () => http.get<EstadoSalud>('/salud').then((r) => r.data)

export interface Paginado<T> {
  datos: T[]
  total: number
  pagina: number
  porPagina: number
  paginas: number
}

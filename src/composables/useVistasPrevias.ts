import { onBeforeUnmount, reactive } from 'vue'
import { http } from '@/api/http'
import type { DocumentoSubido } from '@/util/documentos'

/** Ancho de la miniatura en píxeles (suficiente para leer el tipo de documento). */
const ANCHO = 420

let pdfjs: Promise<typeof import('pdfjs-dist')> | null = null

/** pdf.js se carga solo la primera vez que hace falta (pesa ~1 MB). */
function cargarPdfjs() {
  pdfjs ??= Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default
    return lib
  })
  return pdfjs
}

/** Dibuja la primera página del PDF y devuelve una imagen PNG. */
async function primeraPagina(blob: Blob): Promise<Blob> {
  const lib = await cargarPdfjs()
  const tarea = lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) })
  try {
    const pdf = await tarea.promise
    const pagina = await pdf.getPage(1)
    const base = pagina.getViewport({ scale: 1 })
    const viewport = pagina.getViewport({ scale: ANCHO / base.width })
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.ceil(viewport.width)
    lienzo.height = Math.ceil(viewport.height)
    await pagina.render({ canvas: lienzo, viewport }).promise
    const png = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, 'image/png'))
    if (!png) throw new Error('No se pudo dibujar el PDF')
    return png
  } finally {
    await tarea.destroy()
  }
}

/**
 * Miniaturas de los documentos del expediente (URL locales).
 * `estado` vale 'cargando', 'error' o la URL de la imagen. Se liberan al salir de la pantalla.
 */
export function useVistasPrevias() {
  const vistas = reactive(new Map<number, string>())
  const urls: string[] = []
  let activo = true

  async function pedir(d: DocumentoSubido) {
    if (vistas.has(d.id)) return
    vistas.set(d.id, 'cargando')
    try {
      const r = await http.get<Blob>(`/documentos/${d.id}/archivo`, { responseType: 'blob' })
      const imagen = d.mimeType === 'application/pdf' ? await primeraPagina(r.data) : r.data
      if (!activo) return
      const url = URL.createObjectURL(imagen)
      urls.push(url)
      vistas.set(d.id, url)
    } catch {
      if (activo) vistas.set(d.id, 'error')
    }
  }

  /** Pide las miniaturas de a una para no saturar la red ni el navegador. */
  async function cargar(documentos: DocumentoSubido[]) {
    for (const d of documentos) await pedir(d)
  }

  function olvidar(id: number) {
    vistas.delete(id)
  }

  const url = (id: number) => {
    const v = vistas.get(id)
    return v && v !== 'cargando' && v !== 'error' ? v : null
  }

  onBeforeUnmount(() => {
    activo = false
    urls.forEach((u) => URL.revokeObjectURL(u))
  })

  return { vistas, cargar, olvidar, url }
}

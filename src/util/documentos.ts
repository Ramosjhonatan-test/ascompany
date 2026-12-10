import type { Component } from 'vue'
import { Balanza, Carnet, Casa, Certificado, Clip, Gota, MapPin, Rayo, Tienda } from '@/iconos'

export type TipoDocumento =
  | 'CARNET'
  | 'FACTURA_LUZ'
  | 'FACTURA_AGUA'
  | 'CROQUIS_DOMICILIO'
  | 'CROQUIS_NEGOCIO'
  | 'PATENTE_PUESTO'
  | 'RESPALDO_DEUDAS'
  | 'TITULO_PROPIEDAD'
  | 'OTRO'

export interface DocumentoSubido {
  id: number
  tipo: TipoDocumento
  nombreOriginal: string
  mimeType: string
  tamano: number
  observacion: string | null
  creadoEn: string
  subidoPor: { nombres: string; apellidos: string } | null
}

export interface ResumenExpediente {
  obligatorios: number
  cumplidos: number
  completo: boolean
  faltantes: string[]
}

export interface Requisito {
  tipo: TipoDocumento
  nombre: string
  obligatorio: boolean
  ayuda: string
  documentos: DocumentoSubido[]
}

/** Persona cuyo expediente se revisa al aprobar un préstamo. */
export interface PersonaRevision {
  clave: string
  rol: string
  nombre: string
  ruta: string
}

export interface Expediente {
  requisitos: Requisito[]
  resumen: ResumenExpediente
}

export const ICONO_DOCUMENTO: Record<TipoDocumento, Component> = {
  CARNET: Carnet,
  FACTURA_LUZ: Rayo,
  FACTURA_AGUA: Gota,
  CROQUIS_DOMICILIO: MapPin,
  CROQUIS_NEGOCIO: Tienda,
  PATENTE_PUESTO: Certificado,
  RESPALDO_DEUDAS: Balanza,
  TITULO_PROPIEDAD: Casa,
  OTRO: Clip,
}

/** Formatos que acepta el servidor (se validan también allá, por contenido). */
export const ACEPTA = 'application/pdf,image/jpeg,image/png,image/webp'
export const TAMANO_MAXIMO = 10 * 1024 * 1024

export function tamanoLegible(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}

/**
 * Las fotos del celular pesan varios MB: se reducen a un tamaño legible para un documento
 * (lado mayor 2200 px, JPEG 85 %) antes de subirlas. Los PDF y las imágenes livianas no se tocan.
 */
export async function prepararArchivo(archivo: File): Promise<File> {
  const esFoto = ['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)
  if (!esFoto || archivo.size <= 1.5 * 1024 * 1024) return archivo
  try {
    const imagen = await createImageBitmap(archivo)
    const escala = Math.min(1, 2200 / Math.max(imagen.width, imagen.height))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(imagen.width * escala)
    lienzo.height = Math.round(imagen.height * escala)
    const ctx = lienzo.getContext('2d')
    if (!ctx) return archivo
    ctx.fillStyle = '#fff' // fondo blanco para PNG con transparencia
    ctx.fillRect(0, 0, lienzo.width, lienzo.height)
    ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    imagen.close()
    const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, 'image/jpeg', 0.85))
    if (!blob || blob.size >= archivo.size) return archivo
    const nombre = archivo.name.replace(/\.[^.]+$/, '') + '.jpg'
    return new File([blob], nombre, { type: 'image/jpeg' })
  } catch {
    return archivo
  }
}

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export interface Punto {
  lat: number
  lng: number
}

/** Lugar marcado de una persona (domicilio, negocio). */
export interface Lugar {
  clave: string
  nombre: string
  direccion: string | null
  punto: Punto
}

/** Dirección obtenida del mapa (OpenStreetMap, a través del backend). */
export interface DireccionSugerida {
  calle: string | null
  zona: string | null
  ciudad: string | null
  texto: string
}

/** Lugar encontrado con el buscador del mapa. */
export interface LugarEncontrado extends DireccionSugerida {
  lat: number
  lng: number
}

/** Centro por defecto: El Alto (oficina de la empresa). */
export const CENTRO_EL_ALTO: Punto = { lat: -16.5047, lng: -68.1633 }

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services'
const ATRIBUCION_ESRI = 'Imágenes © Esri, Maxar, Earthstar Geographics'

/** Imagen satelital con nombres de calles, zonas y lugares encima. */
export function capaSatelital() {
  const opciones = { maxZoom: 20, maxNativeZoom: 19 }
  return L.layerGroup([
    L.tileLayer(`${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`, {
      ...opciones,
      attribution: ATRIBUCION_ESRI,
    }),
    L.tileLayer(`${ESRI}/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}`, opciones),
    L.tileLayer(
      `${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`,
      opciones,
    ),
  ])
}

/** Mapa de calles (útil donde la imagen satelital es antigua o confusa). */
export function capaCalles() {
  return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: '© colaboradores de OpenStreetMap',
  })
}

/** Pin con los colores de la empresa (marino con centro dorado). */
export function iconoPin(color: 'marino' | 'oro' = 'marino', etiqueta = '') {
  const [fondo, centro] = color === 'marino' ? ['#0f2753', '#d9aa45'] : ['#c6902b', '#0f2753']
  return L.divIcon({
    className: 'pin-ascompany',
    html: `<svg width="36" height="46" viewBox="0 0 36 46" aria-hidden="true">
      <path d="M18 45s15-15.3 15-27A15 15 0 0 0 3 18c0 11.7 15 27 15 27z" fill="${fondo}" stroke="#fff" stroke-width="2.5"/>
      <circle cx="18" cy="18" r="6.5" fill="${centro}"/>
    </svg>${etiqueta ? `<span class="pin-etiqueta">${etiqueta}</span>` : ''}`,
    iconSize: [36, 46],
    iconAnchor: [18, 44],
  })
}

/** Convierte los valores guardados (texto o número) en un punto válido. */
export function aPunto(lat: unknown, lng: unknown): Punto | null {
  if (lat == null || lng == null || lat === '' || lng === '') return null
  const p = { lat: Number(lat), lng: Number(lng) }
  return Number.isFinite(p.lat) && Number.isFinite(p.lng) ? p : null
}

export const textoCoordenadas = (p: Punto) => `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`

/** Enlace para abrir la ruta en Google Maps desde el celular de la asesora. */
export const enlaceComoLlegar = (p: Punto) =>
  `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`

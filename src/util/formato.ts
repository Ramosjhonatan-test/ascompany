/** Utilidades de formato para montos, fechas y nombres (formato boliviano). */

type Num = string | number | null | undefined

const fmtBs = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** 1234.5 → "1.234,50" */
export const bs = (v: Num) =>
  v === null || v === undefined || v === '' ? '—' : fmtBs.format(Number(v))

/** 1234.5 → "Bs 1.234,50" */
export const bsTxt = (v: Num) => (v === null || v === undefined || v === '' ? '—' : `Bs ${bs(v)}`)

/** 0.03 → "3 %" */
export const porcentaje = (v: Num, decimales = 2) =>
  v === null || v === undefined || v === ''
    ? '—'
    : `${(Number(v) * 100).toLocaleString('es-BO', { maximumFractionDigits: decimales })} %`

/** "2026-10-29" o ISO completo → "29/10/2026" */
export function fecha(v: string | Date | null | undefined) {
  if (!v) return '—'
  const s = typeof v === 'string' ? v.slice(0, 10) : v.toISOString().slice(0, 10)
  const [a, m, d] = s.split('-')
  return `${d}/${m}/${a}`
}

/** Fecha y hora local (La Paz). */
export function fechaHora(v: string | Date | null | undefined) {
  if (!v) return '—'
  return new Date(v).toLocaleString('es-BO', {
    timeZone: 'America/La_Paz',
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

export function hoyISO() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date())
}

export function nombreCompleto(
  p?: { nombres: string; apellidoPaterno?: string | null; apellidoMaterno?: string | null } | null,
) {
  if (!p) return '—'
  return [p.nombres, p.apellidoPaterno, p.apellidoMaterno].filter(Boolean).join(' ')
}

export const FRECUENCIAS: Record<string, { nombre: string; plural: string }> = {
  DIARIA: { nombre: 'Diaria', plural: 'días' },
  SEMANAL: { nombre: 'Semanal', plural: 'semanas' },
  QUINCENAL: { nombre: 'Quincenal', plural: 'quincenas' },
  MENSUAL: { nombre: 'Mensual', plural: 'meses' },
  BIMESTRAL: { nombre: 'Bimestral', plural: 'bimestres' },
  TRIMESTRAL: { nombre: 'Trimestral', plural: 'trimestres' },
  CUATRIMESTRAL: { nombre: 'Cuatrimestral', plural: 'cuatrimestres' },
  SEMESTRAL: { nombre: 'Semestral', plural: 'semestres' },
  ANUAL: { nombre: 'Anual', plural: 'años' },
}

export const SISTEMAS: Record<string, string> = {
  FRANCES: 'Cuota constante (francés)',
  ALEMAN: 'Cuota decreciente (alemán)',
  CRECIENTE: 'Cuota creciente',
}

export const CATEGORIAS: Record<string, string> = {
  VIGENTE: 'Vigente',
  VENCIDA: 'Vencida',
  EJECUCION: 'En ejecución',
  CASTIGO: 'En castigo',
}

export const ESTADOS_PRESTAMO: Record<string, string> = {
  SOLICITADO: 'Solicitado',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
  VIGENTE: 'Vigente',
  CANCELADO: 'Cancelado',
  REPROGRAMADO: 'Reprogramado',
  CASTIGADO: 'Castigado',
  ANULADO: 'Anulado',
}

export const ESTADOS_CUOTA: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  PARCIAL: 'Parcial',
  PAGADA: 'Pagada',
  REPROGRAMADA: 'Reprogramada',
}

export const TIPOS_GESTION: Record<string, string> = {
  LLAMADA: 'Llamada',
  MENSAJE: 'Mensaje',
  VISITA: 'Visita',
  NOTIFICACION: 'Notificación',
  ACUERDO_PAGO: 'Acuerdo de pago',
  PROCESO_JUDICIAL: 'Proceso judicial',
}

export const RESULTADOS_GESTION: Record<string, string> = {
  CONTACTADO: 'Contactado',
  NO_CONTACTADO: 'No contactado',
  PROMESA_PAGO: 'Promesa de pago',
  PAGO_REALIZADO: 'Pago realizado',
  RENUENTE: 'Renuente',
  OTRO: 'Otro',
}

export const METODOS_PAGO: Record<string, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  QR: 'QR',
  DEPOSITO: 'Depósito',
}

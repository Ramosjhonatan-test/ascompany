/** Condiciones financieras de un préstamo. La tasa se ingresa en % y se envía como fracción. */
export interface Condiciones {
  monto: string
  tasaMensualPct: string
  frecuencia: string
  numeroCuotas: string
  sistema: string
  costoFijoTotal: string
  tasaAdicionalPct: string
  fechaDesembolso?: string
  fechaPrimeraCuota?: string
}

export function aCuerpo(c: Condiciones) {
  return {
    monto: Number(c.monto),
    tasaMensual: Number((Number(c.tasaMensualPct) / 100).toFixed(6)),
    frecuencia: c.frecuencia,
    numeroCuotas: Number(c.numeroCuotas),
    sistema: c.sistema,
    costoFijoTotal: c.costoFijoTotal ? Number(c.costoFijoTotal) : 0,
    tasaAdicional: c.tasaAdicionalPct ? Number((Number(c.tasaAdicionalPct) / 100).toFixed(6)) : 0,
    ...(c.fechaDesembolso ? { fechaDesembolso: c.fechaDesembolso } : {}),
    ...(c.fechaPrimeraCuota ? { fechaPrimeraCuota: c.fechaPrimeraCuota } : {}),
  }
}

export const condicionesVacias = (): Condiciones => ({
  monto: '',
  tasaMensualPct: '3',
  frecuencia: 'SEMANAL',
  numeroCuotas: '24',
  sistema: 'FRANCES',
  costoFijoTotal: '',
  tasaAdicionalPct: '',
  fechaDesembolso: '',
  fechaPrimeraCuota: '',
})

export interface CuotaSimulada {
  numero: number
  fechaVencimiento: string
  saldoInicial: string
  capital: string
  interes: string
  costoAdicional: string
  total: string
  saldoFinal: string
}

export interface Simulacion {
  tasaPeriodo: string
  totalCapital: string
  totalInteres: string
  totalCostos: string
  totalPagar: string
  cuotas: CuotaSimulada[]
  advertencias: string[]
}

export interface Persona {
  id: number
  ci: string
  nombres: string
  apellidoPaterno: string | null
  apellidoMaterno: string | null
  celular?: string | null
}

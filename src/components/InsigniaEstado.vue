<script setup lang="ts">
import { computed } from 'vue'
import { CATEGORIAS, ESTADOS_CUOTA, ESTADOS_PRESTAMO } from '@/util/formato'

const props = defineProps<{ valor: string; tipo?: 'prestamo' | 'cuota' | 'categoria' }>()

type Tono = 'verde' | 'ambar' | 'naranja' | 'rojo' | 'azul' | 'violeta' | 'gris'
const TONOS: Record<Tono, { caja: string; punto: string }> = {
  verde: { caja: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', punto: 'bg-emerald-500' },
  ambar: { caja: 'bg-amber-50 text-amber-800 ring-amber-600/20', punto: 'bg-amber-500' },
  naranja: { caja: 'bg-orange-50 text-orange-700 ring-orange-600/20', punto: 'bg-orange-500' },
  rojo: { caja: 'bg-rose-50 text-rose-700 ring-rose-600/20', punto: 'bg-rose-500' },
  azul: { caja: 'bg-sky-50 text-sky-700 ring-sky-600/20', punto: 'bg-sky-500' },
  violeta: { caja: 'bg-violet-50 text-violet-700 ring-violet-600/20', punto: 'bg-violet-500' },
  gris: { caja: 'bg-slate-50 text-slate-600 ring-slate-500/20', punto: 'bg-slate-400' },
}
const POR_VALOR: Record<string, Tono> = {
  SOLICITADO: 'ambar',
  APROBADO: 'azul',
  RECHAZADO: 'gris',
  ANULADO: 'gris',
  VIGENTE: 'verde',
  REPROGRAMADO: 'violeta',
  CANCELADO: 'gris',
  CASTIGADO: 'rojo',
  PENDIENTE: 'gris',
  PARCIAL: 'ambar',
  PAGADA: 'verde',
  REPROGRAMADA: 'violeta',
  VENCIDA: 'ambar',
  EJECUCION: 'naranja',
  CASTIGO: 'rojo',
}

const texto = computed(() => {
  if (props.tipo === 'categoria') return CATEGORIAS[props.valor] ?? props.valor
  if (props.tipo === 'cuota') return ESTADOS_CUOTA[props.valor] ?? props.valor
  return ESTADOS_PRESTAMO[props.valor] ?? props.valor
})
const tono = computed(() => TONOS[POR_VALOR[props.valor] ?? 'gris'])
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset"
    :class="tono.caja"
  >
    <span class="size-1.5 rounded-full" :class="tono.punto" />
    {{ texto }}
  </span>
</template>

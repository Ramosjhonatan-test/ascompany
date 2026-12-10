<script setup lang="ts">
import { computed } from 'vue'
import { bs, fecha } from '@/util/formato'

export interface FilaPlan {
  numero: number
  fechaVencimiento: string
  capital: string
  interes: string
  costoAdicional: string
  total: string
  saldoFinal?: string
  saldoCapital?: string
}

const props = defineProps<{ cuotas: FilaPlan[] }>()

const totales = computed(() => {
  const s = (k: keyof FilaPlan) => props.cuotas.reduce((a, c) => a + Number(c[k] ?? 0), 0)
  return {
    capital: s('capital'),
    interes: s('interes'),
    costo: s('costoAdicional'),
    total: s('total'),
  }
})
</script>

<template>
  <div class="max-h-[30rem] overflow-auto rounded-xl ring-1 ring-slate-200">
    <table class="tabla">
      <thead class="sticky top-0 z-[1]">
        <tr>
          <th>N°</th>
          <th>Fecha</th>
          <th class="num">Amortización</th>
          <th class="num">Interés</th>
          <th class="num">Costos</th>
          <th class="num">Total cuota</th>
          <th class="num">Saldo</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="c in cuotas" :key="c.numero">
          <td class="text-slate-500">{{ c.numero }}</td>
          <td>{{ fecha(c.fechaVencimiento) }}</td>
          <td class="num">{{ bs(c.capital) }}</td>
          <td class="num">{{ bs(c.interes) }}</td>
          <td class="num">{{ bs(c.costoAdicional) }}</td>
          <td class="num font-semibold text-slate-900">{{ bs(c.total) }}</td>
          <td class="num text-slate-500">{{ bs(c.saldoFinal ?? c.saldoCapital) }}</td>
        </tr>
      </tbody>
      <tfoot class="sticky bottom-0">
        <tr class="font-semibold text-slate-900">
          <td colspan="2">Total</td>
          <td class="num">{{ bs(totales.capital) }}</td>
          <td class="num">{{ bs(totales.interes) }}</td>
          <td class="num">{{ bs(totales.costo) }}</td>
          <td class="num">{{ bs(totales.total) }}</td>
          <td></td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

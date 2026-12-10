<script setup lang="ts">
import { Calculator, CircleAlert, LoaderCircle } from '@/iconos'
import { ref } from 'vue'
import { http, mensajeError } from '@/api/http'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import FormularioCondiciones from '@/components/FormularioCondiciones.vue'
import TablaPlanPagos from '@/components/TablaPlanPagos.vue'
import { aCuerpo, condicionesVacias, type Simulacion } from '@/util/condiciones'
import { bsTxt, porcentaje } from '@/util/formato'

const condiciones = ref(condicionesVacias())
const plan = ref<Simulacion | null>(null)
const error = ref('')
const calculando = ref(false)

async function simular() {
  error.value = ''
  calculando.value = true
  try {
    plan.value = (
      await http.post<Simulacion>('/prestamos/simular', aCuerpo(condiciones.value))
    ).data
  } catch (e) {
    plan.value = null
    error.value = mensajeError(e)
  } finally {
    calculando.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Simulador de préstamos"
      descripcion="Calcule un plan de pagos sin registrar nada. Útil para mostrar opciones al cliente."
    />

    <div class="grid gap-6 xl:grid-cols-5">
      <form v-validar class="tarjeta space-y-5 self-start xl:col-span-2" @submit.prevent="simular">
        <h2 class="titulo-seccion">Condiciones</h2>
        <FormularioCondiciones v-model="condiciones" con-fechas />
        <div
          v-if="error"
          class="flex items-start gap-2.5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200"
        >
          <CircleAlert class="mt-0.5 size-4 shrink-0" /> {{ error }}
        </div>
        <button class="btn-primario w-full" :disabled="calculando">
          <LoaderCircle v-if="calculando" class="animate-spin" /><Calculator v-else /> Calcular plan
          de pagos
        </button>
      </form>

      <div class="space-y-4 xl:col-span-3">
        <template v-if="plan">
          <div class="relative overflow-hidden rounded-2xl bg-tinta p-6 text-white shadow-flotante">
            <div
              class="pointer-events-none absolute -top-20 -right-20 size-60 rounded-full bg-marca-600/40 blur-3xl"
            />
            <div class="relative grid gap-5 sm:grid-cols-3">
              <div>
                <p class="text-sm text-slate-400">Cuota</p>
                <p class="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
                  {{ bsTxt(plan.cuotas[0]?.total) }}
                </p>
                <p class="text-xs text-slate-400">
                  tasa por periodo {{ porcentaje(plan.tasaPeriodo, 4) }}
                </p>
              </div>
              <div>
                <p class="text-sm text-slate-400">Interés + costos</p>
                <p class="mt-1 text-xl font-semibold tabular-nums">
                  {{ bsTxt(Number(plan.totalInteres) + Number(plan.totalCostos)) }}
                </p>
                <p class="text-xs text-slate-400">interés {{ bsTxt(plan.totalInteres) }}</p>
              </div>
              <div>
                <p class="text-sm text-slate-400">Total a pagar</p>
                <p class="mt-1 text-xl font-semibold text-emerald-300 tabular-nums">
                  {{ bsTxt(plan.totalPagar) }}
                </p>
                <p class="text-xs text-slate-400">{{ plan.cuotas.length }} cuotas</p>
              </div>
            </div>
          </div>
          <div class="tarjeta"><TablaPlanPagos :cuotas="plan.cuotas" /></div>
        </template>
        <div v-else class="tarjeta">
          <EstadoVacio
            :icono="Calculator"
            texto="El plan de pagos aparecerá aquí"
            detalle="Ingrese el monto, la tasa y el plazo, y presione «Calcular»."
          />
        </div>
      </div>
    </div>
  </div>
</template>

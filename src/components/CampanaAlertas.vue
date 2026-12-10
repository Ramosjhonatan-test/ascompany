<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, type Component } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import { http, type Paginado } from '@/api/http'
import { CalendarClock, Campana, ClipboardList, TriangleAlert } from '@/iconos'
import { useSesion } from '@/stores/sesion'
import { bsTxt } from '@/util/formato'

interface Alerta {
  clave: string
  icono: Component
  tono: string
  titulo: string
  detalle: string
  destino: RouteLocationRaw
}

const sesion = useSesion()
const abierta = ref(false)
const alertas = ref<Alerta[]>([])
const caja = ref<HTMLElement | null>(null)

async function cargar() {
  const lista: Alerta[] = []
  try {
    if (sesion.tiene('cobranza.ver')) {
      const [mora, hoy] = await Promise.all([
        http.get<{ datos: { totalVencido: string }[] }>('/cobranza/cartera-mora'),
        http.get<unknown[]>('/cobranza/vencimientos', { params: { dias: 0 } }),
      ])
      if (mora.data.datos.length) {
        const total = mora.data.datos.reduce((a, f) => a + Number(f.totalVencido), 0)
        lista.push({
          clave: 'mora',
          icono: TriangleAlert,
          tono: 'bg-rose-50 text-rose-600',
          titulo: `${mora.data.datos.length} préstamo(s) con cuotas vencidas`,
          detalle: `Total vencido ${bsTxt(total)}`,
          destino: { name: 'cobranza' },
        })
      }
      if (hoy.data.length) {
        lista.push({
          clave: 'hoy',
          icono: CalendarClock,
          tono: 'bg-oro-50 text-oro-600',
          titulo: `${hoy.data.length} cuota(s) vencen hoy`,
          detalle: 'Envíe un recordatorio a tiempo',
          destino: { name: 'cobranza' },
        })
      }
    }
    if (sesion.tiene('prestamos.aprobar', 'prestamos.desembolsar')) {
      const r = await http.get<Paginado<unknown>>('/prestamos', {
        params: { estado: 'SOLICITADO,APROBADO', porPagina: 1 },
      })
      if (r.data.total) {
        lista.push({
          clave: 'solicitudes',
          icono: ClipboardList,
          tono: 'bg-marca-50 text-marca-700',
          titulo: `${r.data.total} solicitud(es) por atender`,
          detalle: 'Por aprobar o desembolsar',
          destino: { name: 'prestamos', query: { estado: 'SOLICITADO,APROBADO' } },
        })
      }
    }
  } catch {
    // Las alertas son informativas: si fallan no se interrumpe el trabajo.
  }
  alertas.value = lista
}

const cantidad = computed(() => alertas.value.length)

function alternar() {
  abierta.value = !abierta.value
  if (abierta.value) cargar()
}

function fuera(e: MouseEvent) {
  if (caja.value && !caja.value.contains(e.target as Node)) abierta.value = false
}

let intervalo: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  cargar()
  intervalo = setInterval(cargar, 120_000)
  document.addEventListener('mousedown', fuera)
})
onBeforeUnmount(() => {
  clearInterval(intervalo)
  document.removeEventListener('mousedown', fuera)
})
</script>

<template>
  <div ref="caja" class="relative">
    <button class="btn-icono relative" :aria-label="`Alertas (${cantidad})`" @click="alternar">
      <Campana class="size-5" />
      <span
        v-if="cantidad"
        class="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-oro-400 text-[10px] font-bold text-marca-950 ring-2 ring-white"
      >
        {{ cantidad }}
      </span>
    </button>
    <Transition
      enter-from-class="opacity-0 -translate-y-1"
      enter-active-class="transition"
      leave-active-class="transition"
      leave-to-class="opacity-0"
    >
      <div
        v-if="abierta"
        class="absolute right-0 z-30 mt-2 w-80 overflow-hidden rounded-2xl bg-white shadow-flotante ring-1 ring-tinta/10"
      >
        <p class="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-marca-950">
          Alertas de hoy
        </p>
        <RouterLink
          v-for="a in alertas"
          :key="a.clave"
          :to="a.destino"
          class="flex items-start gap-3 px-4 py-3 transition hover:bg-oro-50/60"
          @click="abierta = false"
        >
          <span class="grid size-9 shrink-0 place-items-center rounded-xl" :class="a.tono"
            ><component :is="a.icono" class="size-[18px]"
          /></span>
          <span class="text-sm">
            <span class="block font-medium text-slate-900">{{ a.titulo }}</span>
            <span class="text-xs text-slate-500">{{ a.detalle }}</span>
          </span>
        </RouterLink>
        <p v-if="!alertas.length" class="px-4 py-8 text-center text-sm text-slate-500">
          Todo en orden por ahora.
        </p>
      </div>
    </Transition>
  </div>
</template>

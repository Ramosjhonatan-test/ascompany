<script setup lang="ts">
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import { computed, onMounted, ref } from 'vue'
import { Chart, Doughnut } from 'vue-chartjs'
import { RouterLink, useRouter } from 'vue-router'
import { http } from '@/api/http'
import EstadoVacio from '@/components/EstadoVacio.vue'
import InsigniaEstado from '@/components/InsigniaEstado.vue'
import CifraMonto from '@/components/CifraMonto.vue'
import RosetaGuilloche from '@/components/RosetaGuilloche.vue'
import TarjetaIndicador from '@/components/TarjetaIndicador.vue'
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  CalendarClock,
  ClipboardList,
  FilePlus2,
  HandCoins,
  PartyPopper,
  TriangleAlert,
  Users,
} from '@/iconos'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'
import { bs, bsTxt, fecha } from '@/util/formato'

ChartJS.register(
  ArcElement,
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  Filler,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
)
ChartJS.defaults.font.family = "'Plus Jakarta Sans Variable', system-ui, sans-serif"
ChartJS.defaults.color = '#6c778c'

interface Dashboard {
  fechaCorte: string
  carteraTotal: string
  carteraMora: string
  indiceMora: string
  prestamosActivos: number
  prestamosConAtraso: number
  clientesActivos: number
  vencenHoy: number
  moraPendiente: string
  totalVencido: string
  cobrosMes: { total: string; cantidad: number }
  desembolsosMes: { total: string; cantidad: number }
  solicitudesPendientes: Record<string, number>
  porCategoria: { codigo: string; nombre: string; cantidad: number; saldo: string }[]
  porProducto: { producto: string; cantidad: number; saldo: string }[]
  serie: { mes: string; cobros: string; desembolsos: string; cantidadDesembolsos: number }[]
  mayoresAtrasos: {
    prestamoId: number
    numero: string
    cliente: string
    celular: string | null
    diasAtraso: number
    categoria: string
    totalVencido: string
  }[]
}

const avisos = useAvisos()
const sesion = useSesion()
const router = useRouter()
const d = ref<Dashboard | null>(null)

onMounted(async () => {
  try {
    d.value = (await http.get<Dashboard>('/reportes/dashboard')).data
  } catch (e) {
    avisos.error(e)
  }
})

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
/** Vigente (azul marino), vencida (dorado), en ejecución (naranja), en castigo (rojo) */
const COLORES_CATEGORIA = ['#163468', '#dcad47', '#c2652a', '#a8363d']

const pendientes = computed(
  () =>
    (d.value?.solicitudesPendientes.SOLICITADO ?? 0) +
    (d.value?.solicitudesPendientes.APROBADO ?? 0),
)
const totalCartera = computed(
  () => d.value?.porCategoria.reduce((a, c) => a + Number(c.saldo), 0) ?? 0,
)
const salud = computed(() =>
  (d.value?.porCategoria ?? []).map((c, i) => ({
    ...c,
    color: COLORES_CATEGORIA[i],
    pct: totalCartera.value ? (Number(c.saldo) / totalCartera.value) * 100 : 0,
  })),
)
const alDia = computed(() => (totalCartera.value ? 100 - Number(d.value?.indiceMora ?? 0) : 100))

const graficoSerie = computed(() => ({
  labels:
    d.value?.serie.map((s) => `${MESES[Number(s.mes.slice(5)) - 1]} ${s.mes.slice(2, 4)}`) ?? [],
  datasets: [
    {
      type: 'bar' as const,
      label: 'Desembolsos',
      data: d.value?.serie.map((s) => Number(s.desembolsos)) ?? [],
      backgroundColor: '#163468',
      hoverBackgroundColor: '#24447f',
      borderRadius: 8,
      maxBarThickness: 30,
      order: 2,
    },
    {
      type: 'line' as const,
      label: 'Cobros',
      data: d.value?.serie.map((s) => Number(s.cobros)) ?? [],
      borderColor: '#c6902b',
      backgroundColor: (ctx: {
        chart: { ctx: CanvasRenderingContext2D; chartArea?: { top: number; bottom: number } }
      }) => {
        const area = ctx.chart.chartArea
        if (!area) return 'rgba(217,170,69,0.15)'
        const g = ctx.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom)
        g.addColorStop(0, 'rgba(217,170,69,0.35)')
        g.addColorStop(1, 'rgba(217,170,69,0)')
        return g
      },
      fill: true,
      tension: 0.4,
      borderWidth: 2.5,
      pointRadius: 4,
      pointBackgroundColor: '#fff',
      pointBorderColor: '#c6902b',
      pointBorderWidth: 2,
      order: 1,
    },
  ],
}))

const graficoCategorias = computed(() => ({
  labels: d.value?.porCategoria.map((c) => c.nombre) ?? [],
  datasets: [
    {
      data: d.value?.porCategoria.map((c) => Number(c.saldo)) ?? [],
      backgroundColor: COLORES_CATEGORIA,
      borderWidth: 0,
      hoverOffset: 6,
    },
  ],
}))

const tooltip = {
  backgroundColor: '#04112e',
  titleColor: '#efd99f',
  padding: 12,
  cornerRadius: 10,
  boxPadding: 4,
  callbacks: {
    label: (c: { dataset: { label?: string }; label: string; raw: unknown }) =>
      ` ${c.dataset.label ?? c.label}: Bs ${bs(Number(c.raw))}`,
  },
}
const opcionesSerie = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index' as const, intersect: false },
  plugins: {
    legend: {
      position: 'top' as const,
      align: 'end' as const,
      labels: { usePointStyle: true, boxWidth: 8, padding: 16 },
    },
    tooltip,
  },
  scales: {
    x: { grid: { display: false }, border: { display: false } },
    y: {
      grid: { color: '#eef1f6' },
      border: { display: false },
      ticks: { callback: (v: number | string) => `${Number(v) / 1000}k` },
    },
  },
}
const opcionesDona = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '74%',
  plugins: { legend: { display: false }, tooltip },
}
</script>

<template>
  <div v-if="d" class="space-y-6">
    <!-- Encabezado -->
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="text-xs font-semibold tracking-[0.25em] text-oro-600 uppercase">
          Panel de indicadores
        </p>
        <h1 class="titulo-pagina mt-1">Situación de la cartera</h1>
        <p class="mt-1 text-sm text-slate-500">Datos al {{ fecha(d.fechaCorte) }}</p>
      </div>
      <div class="flex gap-2">
        <RouterLink
          v-if="sesion.tiene('cobranza.ver')"
          :to="{ name: 'cobranza' }"
          class="btn-secundario"
          ><TriangleAlert class="text-rose-500" /> Cartera en mora</RouterLink
        >
        <RouterLink
          v-if="sesion.tiene('prestamos.crear')"
          :to="{ name: 'prestamo-nuevo' }"
          class="btn-primario"
          ><FilePlus2 class="text-oro-300" /> Nuevo préstamo</RouterLink
        >
      </div>
    </div>

    <!-- Tarjeta principal -->
    <section
      class="superficie-marina animate-aparecer rounded-[1.75rem] p-6 shadow-flotante sm:p-8"
    >
      <!-- Título valor: grabado de ondas, roseta y doble marco dorado como un billete -->
      <div class="fondo-guilloche pointer-events-none absolute inset-0 opacity-[0.08]" />
      <RosetaGuilloche
        class="pointer-events-none absolute -top-24 right-[30%] size-[26rem] text-oro-300/[0.12]"
        :lineas="20"
        :petalos="14"
      />
      <div
        class="pointer-events-none absolute inset-2.5 rounded-[1.35rem] border border-oro-300/25 sm:inset-3"
        aria-hidden="true"
      >
        <div class="absolute inset-1 rounded-[1.1rem] border border-oro-300/10" />
      </div>
      <p
        class="absolute top-5 right-8 hidden font-mono text-[10px] tracking-[0.3em] text-oro-300/60 uppercase sm:block"
        aria-hidden="true"
      >
        ASCOMPANY · Corte {{ fecha(d.fechaCorte) }}
      </p>
      <div class="relative grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p class="rotulo text-oro-300">Cartera total vigente</p>
          <p class="mt-3 text-5xl leading-none text-white sm:text-[4rem]">
            <CifraMonto :valor="bsTxt(d.carteraTotal)" claro />
          </p>
          <div class="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div>
              <p class="text-marca-300">Préstamos activos</p>
              <p class="mt-0.5 text-lg font-semibold">{{ d.prestamosActivos }}</p>
            </div>
            <div>
              <p class="text-marca-300">Clientes</p>
              <p class="mt-0.5 text-lg font-semibold">{{ d.clientesActivos }}</p>
            </div>
            <div>
              <p class="text-marca-300">Mora acumulada</p>
              <p class="mt-0.5 text-lg font-semibold">{{ bsTxt(d.moraPendiente) }}</p>
            </div>
          </div>
        </div>
        <div class="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 backdrop-blur">
          <div class="flex items-start justify-between">
            <div>
              <p class="text-sm font-medium text-marca-200">Índice de mora</p>
              <p
                class="mt-1 text-4xl"
                :class="Number(d.indiceMora) > 5 ? 'text-rose-300' : 'text-white'"
              >
                <CifraMonto :valor="`${bs(d.indiceMora)} %`" claro />
              </p>
            </div>
            <span
              class="rounded-full px-2.5 py-1 text-xs font-semibold"
              :class="
                Number(d.indiceMora) > 5
                  ? 'bg-rose-500/20 text-rose-200'
                  : 'bg-emerald-400/15 text-emerald-200'
              "
            >
              {{ Number(d.indiceMora) > 5 ? 'Atención' : 'Saludable' }}
            </span>
          </div>
          <p class="mt-1 text-xs text-marca-300">
            Cartera con más de 30 días de atraso: {{ bsTxt(d.carteraMora) }}
          </p>
          <!-- Salud de la cartera -->
          <div class="mt-5 flex h-2.5 overflow-hidden rounded-full bg-white/10">
            <div
              v-for="s in salud"
              :key="s.codigo"
              :style="{
                width: `${s.pct}%`,
                background: s.color === '#163468' ? '#8fa6d1' : s.color,
              }"
              :title="`${s.nombre}: ${s.pct.toFixed(1)} %`"
            />
          </div>
          <p class="mt-2 text-xs text-marca-200">{{ alDia.toFixed(1) }} % de la cartera al día</p>
        </div>
      </div>
    </section>

    <!-- Indicadores -->
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <TarjetaIndicador
        titulo="Cobrado este mes"
        :valor="bsTxt(d.cobrosMes.total)"
        :icono="HandCoins"
        :detalle="`${d.cobrosMes.cantidad} pago(s) registrados`"
      />
      <TarjetaIndicador
        titulo="Desembolsado este mes"
        :valor="bsTxt(d.desembolsosMes.total)"
        :icono="Banknote"
        :detalle="`${d.desembolsosMes.cantidad} préstamo(s)`"
      />
      <TarjetaIndicador
        titulo="Préstamos con atraso"
        :valor="String(d.prestamosConAtraso)"
        :icono="TriangleAlert"
        tono="peligro"
        :detalle="`Total vencido ${bsTxt(d.totalVencido)}`"
      />
      <TarjetaIndicador
        titulo="Por atender hoy"
        :valor="String(pendientes + d.vencenHoy)"
        :icono="ClipboardList"
        tono="alerta"
        :detalle="`${pendientes} solicitud(es) · ${d.vencenHoy} cuota(s) vencen hoy`"
      />
    </div>

    <!-- Gráficos -->
    <div class="grid gap-4 lg:grid-cols-3">
      <div class="tarjeta lg:col-span-2">
        <div class="flex items-start justify-between">
          <div>
            <h2 class="titulo-seccion">Desembolsos y cobros</h2>
            <p class="text-sm text-slate-500">Últimos 6 meses, en bolivianos</p>
          </div>
        </div>
        <div class="mt-4 h-72">
          <Chart type="bar" :data="graficoSerie" :options="opcionesSerie" />
        </div>
      </div>
      <div class="tarjeta">
        <h2 class="titulo-seccion">Cartera por categoría</h2>
        <p class="text-sm text-slate-500">Según días de atraso</p>
        <div class="relative mt-4 h-48">
          <Doughnut :data="graficoCategorias" :options="opcionesDona" />
          <div class="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p class="text-[11px] tracking-wider text-slate-400 uppercase">Total</p>
              <p class="font-display text-xl font-semibold text-marca-950 tabular-nums">
                {{ bs(totalCartera) }}
              </p>
            </div>
          </div>
        </div>
        <ul class="mt-5 space-y-2.5 text-sm">
          <li v-for="s in salud" :key="s.codigo" class="flex items-center gap-2.5">
            <span class="size-2.5 rotate-45 rounded-[3px]" :style="{ background: s.color }" />
            <span class="flex-1 text-slate-600"
              >{{ s.nombre }} <span class="text-slate-400">({{ s.cantidad }})</span></span
            >
            <span class="font-medium text-marca-950 tabular-nums">{{ bs(s.saldo) }}</span>
          </li>
        </ul>
      </div>
    </div>

    <div class="grid gap-4 lg:grid-cols-3">
      <div class="tarjeta lg:col-span-2">
        <div class="flex items-center justify-between pb-4">
          <div>
            <h2 class="titulo-seccion">Mayores atrasos</h2>
            <p class="text-sm text-slate-500">Clientes a contactar primero</p>
          </div>
          <RouterLink :to="{ name: 'cobranza' }" class="btn-fantasma btn-chico"
            >Ver todos <ArrowRight
          /></RouterLink>
        </div>
        <div class="contenedor-tabla -mb-5">
          <table v-if="d.mayoresAtrasos.length" class="tabla">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Crédito</th>
                <th class="num">Días</th>
                <th>Categoría</th>
                <th class="num">Vencido</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="m in d.mayoresAtrasos"
                :key="m.prestamoId"
                class="cursor-pointer"
                @click="router.push({ name: 'prestamo', params: { id: m.prestamoId } })"
              >
                <td>
                  <span class="block font-medium text-marca-950">{{ m.cliente }}</span
                  ><span class="text-xs text-slate-400">{{ m.celular ?? 'sin celular' }}</span>
                </td>
                <td class="tabular-nums text-slate-600">{{ m.numero }}</td>
                <td class="num font-semibold text-rose-600">{{ m.diasAtraso }}</td>
                <td><InsigniaEstado :valor="m.categoria" tipo="categoria" /></td>
                <td class="num font-semibold text-marca-950">{{ bs(m.totalVencido) }}</td>
                <td class="w-8 text-slate-300"><ArrowUpRight class="size-4" /></td>
              </tr>
            </tbody>
          </table>
          <EstadoVacio
            v-else
            :icono="PartyPopper"
            texto="No hay préstamos con atraso"
            detalle="Toda la cartera está al día."
          />
        </div>
      </div>
      <div class="tarjeta">
        <h2 class="titulo-seccion pb-4">Cartera por producto</h2>
        <ul v-if="d.porProducto.length" class="space-y-5">
          <li v-for="p in d.porProducto" :key="p.producto">
            <div class="flex justify-between text-sm">
              <span class="text-slate-600"
                >{{ p.producto }} <span class="text-slate-400">({{ p.cantidad }})</span></span
              >
              <span class="font-semibold text-marca-950 tabular-nums">{{ bs(p.saldo) }}</span>
            </div>
            <div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                class="h-full rounded-full bg-gradient-to-r from-marca-800 to-oro-400"
                :style="{ width: `${(Number(p.saldo) / (Number(d.carteraTotal) || 1)) * 100}%` }"
              />
            </div>
          </li>
        </ul>
        <EstadoVacio v-else :icono="Users" texto="Sin préstamos activos" />
        <div
          class="-mx-5 mt-6 -mb-5 flex items-center gap-3 rounded-b-2xl border-t border-slate-100 bg-marfil/70 px-5 py-4"
        >
          <CalendarClock class="size-5 text-oro-500" />
          <p class="text-xs text-slate-600">
            Hoy vencen <strong class="text-marca-950">{{ d.vencenHoy }}</strong> cuota(s).
          </p>
        </div>
      </div>
    </div>
  </div>

  <!-- Esqueleto de carga -->
  <div v-else class="space-y-6">
    <div class="h-10 w-72 animate-pulse rounded-lg bg-slate-200" />
    <div class="h-56 animate-pulse rounded-[1.75rem] bg-marca-900/80" />
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div v-for="i in 4" :key="i" class="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
    </div>
  </div>
</template>

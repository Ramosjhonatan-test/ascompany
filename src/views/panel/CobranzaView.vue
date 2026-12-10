<script setup lang="ts">
import {
  CalendarClock,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  PartyPopper,
  TriangleAlert,
} from '@/iconos'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { abrirArchivo, http } from '@/api/http'
import CampoBusqueda from '@/components/CampoBusqueda.vue'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import InsigniaEstado from '@/components/InsigniaEstado.vue'
import PestanasNav from '@/components/PestanasNav.vue'
import TarjetaIndicador from '@/components/TarjetaIndicador.vue'
import { useAvisos } from '@/stores/avisos'
import { bs, bsTxt, CATEGORIAS, fecha, RESULTADOS_GESTION, TIPOS_GESTION } from '@/util/formato'

interface Fila {
  prestamoId: number
  numero: string
  cliente: string
  ci: string
  celular: string | null
  asesor: string
  producto: string
  saldoCapital: string
  cuotasVencidas: number
  diasAtraso: number
  categoria: string
  capitalVencido: string
  moraPendiente: string
  totalVencido: string
  ultimaGestion: {
    fecha: string
    tipo: string
    resultado: string
    fechaCompromiso: string | null
  } | null
}
interface Vencimiento {
  cuotaId: number
  numero: number
  fechaVencimiento: string
  pendiente: string
  prestamoId: number
  numeroPrestamo: string
  cliente: string
  celular: string | null
}

const avisos = useAvisos()
const router = useRouter()
const pestana = ref<'mora' | 'proximos'>('mora')
const filtros = reactive({ categoria: '', asesorId: '', buscar: '' })
const filas = ref<Fila[]>([])
const vencimientos = ref<Vencimiento[]>([])
const dias = ref(7)
const asesores = ref<{ id: number; nombres: string; apellidos: string }[]>([])
const cargando = ref(false)

async function cargarMora() {
  cargando.value = true
  try {
    const params = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v !== ''))
    filas.value = (
      await http.get<{ datos: Fila[] }>('/cobranza/cartera-mora', { params })
    ).data.datos
  } catch (e) {
    avisos.error(e)
  } finally {
    cargando.value = false
  }
}

async function cargarProximos() {
  try {
    vencimientos.value = (
      await http.get<Vencimiento[]>('/cobranza/vencimientos', { params: { dias: dias.value } })
    ).data
  } catch (e) {
    avisos.error(e)
  }
}

onMounted(async () => {
  cargarMora()
  cargarProximos()
  asesores.value = (await http.get('/usuarios/asesores')).data
})

let espera: ReturnType<typeof setTimeout> | undefined
watch(filtros, () => {
  clearTimeout(espera)
  espera = setTimeout(cargarMora, 300)
})
watch(dias, cargarProximos)

const totales = computed(() => ({
  vencido: filas.value.reduce((a, f) => a + Number(f.totalVencido), 0),
  mora: filas.value.reduce((a, f) => a + Number(f.moraPendiente), 0),
  sinGestion: filas.value.filter((f) => !f.ultimaGestion).length,
}))

const pestanas = computed(() => [
  {
    valor: 'mora' as const,
    texto: 'Préstamos con atraso',
    icono: TriangleAlert,
    contador: filas.value.length,
  },
  {
    valor: 'proximos' as const,
    texto: 'Próximos vencimientos',
    icono: CalendarClock,
    contador: vencimientos.value.length,
  },
])

/** Enlace de WhatsApp con un recordatorio de pago prellenado (Bolivia: +591). */
function whatsapp(celular: string | null, texto: string) {
  const n = (celular ?? '').replace(/\D/g, '')
  if (n.length < 8) return null
  return `https://wa.me/${n.startsWith('591') ? n : `591${n}`}?text=${encodeURIComponent(texto)}`
}
const mensajeMora = (f: Fila) =>
  `Estimado(a) ${f.cliente}, le recordamos que su crédito ${f.numero} tiene un saldo vencido de Bs ${bs(f.totalVencido)}. ASCOMPANY S.R.L.`
const mensajeProximo = (v: Vencimiento) =>
  `Estimado(a) ${v.cliente}, le recordamos que su cuota N° ${v.numero} del crédito ${v.numeroPrestamo} por Bs ${bs(v.pendiente)} vence el ${fecha(v.fechaVencimiento)}. ASCOMPANY S.R.L.`

const descargar = (ruta: string, nombre?: string) =>
  abrirArchivo(ruta, nombre).catch((e) => avisos.error(e))
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Cartera en mora y cobranza"
      descripcion="Clientes atrasados y cuotas por vencer, para organizar las llamadas y visitas."
    >
      <button class="btn-secundario" @click="descargar('/reportes/mora.pdf')">
        <FileText /> PDF
      </button>
      <button class="btn-secundario" @click="descargar('/reportes/mora.xlsx', 'cartera-mora.xlsx')">
        <FileSpreadsheet /> Excel
      </button>
    </EncabezadoPagina>

    <div class="grid gap-4 sm:grid-cols-3">
      <TarjetaIndicador
        titulo="Total vencido"
        :valor="bsTxt(totales.vencido)"
        :icono="TriangleAlert"
        tono="peligro"
        :detalle="`${filas.length} préstamo(s) con atraso`"
      />
      <TarjetaIndicador
        titulo="Mora acumulada"
        :valor="bsTxt(totales.mora)"
        :icono="CalendarClock"
        tono="alerta"
      />
      <TarjetaIndicador
        titulo="Sin gestión de cobranza"
        :valor="String(totales.sinGestion)"
        :icono="MessageCircle"
        tono="neutro"
        detalle="Préstamos atrasados que nadie contactó"
      />
    </div>

    <div class="tarjeta">
      <div class="flex flex-wrap items-center justify-between gap-3 pb-4">
        <PestanasNav v-model="pestana" :pestanas="pestanas" />
        <label v-if="pestana === 'proximos'" class="flex items-center gap-2 text-sm text-slate-600">
          Vencen en los próximos
          <select v-model="dias" class="campo h-9 w-28">
            <option :value="0">0 (hoy)</option>
            <option :value="3">3 días</option>
            <option :value="7">7 días</option>
            <option :value="15">15 días</option>
            <option :value="30">30 días</option>
          </select>
        </label>
      </div>

      <template v-if="pestana === 'mora'">
        <div class="grid gap-3 pb-4 sm:grid-cols-4">
          <CampoBusqueda
            v-model="filtros.buscar"
            class="sm:col-span-2"
            placeholder="Cliente, C.I. o N° de crédito"
          />
          <select v-model="filtros.categoria" class="campo">
            <option value="">Todas las categorías</option>
            <option v-for="(n, k) in CATEGORIAS" :key="k" :value="k">{{ n }}</option>
          </select>
          <select v-model="filtros.asesorId" class="campo">
            <option value="">Todos los asesores</option>
            <option v-for="a in asesores" :key="a.id" :value="a.id">
              {{ a.nombres }} {{ a.apellidos }}
            </option>
          </select>
        </div>
        <div class="contenedor-tabla -mb-5">
          <table v-if="filas.length" class="tabla">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Crédito</th>
                <th class="num">Cuotas</th>
                <th class="num">Días</th>
                <th>Categoría</th>
                <th class="num">Mora</th>
                <th class="num">Vencido</th>
                <th>Última gestión</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="f in filas"
                :key="f.prestamoId"
                class="cursor-pointer"
                @click="router.push({ name: 'prestamo', params: { id: f.prestamoId } })"
              >
                <td>
                  <span class="block font-medium text-slate-900">{{ f.cliente }}</span>
                  <span class="text-xs text-slate-500"
                    >{{ f.celular ?? 'sin celular' }} · {{ f.asesor }}</span
                  >
                </td>
                <td class="whitespace-nowrap">
                  <RouterLink
                    :to="{ name: 'prestamo', params: { id: f.prestamoId } }"
                    class="enlace"
                    @click.stop
                    >{{ f.numero }}</RouterLink
                  >
                </td>
                <td class="num">{{ f.cuotasVencidas }}</td>
                <td class="num font-semibold text-rose-600">{{ f.diasAtraso }}</td>
                <td><InsigniaEstado :valor="f.categoria" tipo="categoria" /></td>
                <td class="num">{{ bs(f.moraPendiente) }}</td>
                <td class="num font-semibold text-slate-900">{{ bs(f.totalVencido) }}</td>
                <td class="text-xs">
                  <template v-if="f.ultimaGestion">
                    <span class="block text-slate-700"
                      >{{ TIPOS_GESTION[f.ultimaGestion.tipo] }} ·
                      {{ fecha(f.ultimaGestion.fecha) }}</span
                    >
                    <span class="text-slate-500"
                      >{{ RESULTADOS_GESTION[f.ultimaGestion.resultado]
                      }}{{
                        f.ultimaGestion.fechaCompromiso
                          ? ` (${fecha(f.ultimaGestion.fechaCompromiso)})`
                          : ''
                      }}</span
                    >
                  </template>
                  <span
                    v-else
                    class="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700 ring-1 ring-amber-200"
                    >Sin gestión</span
                  >
                </td>
                <td class="w-10">
                  <a
                    v-if="whatsapp(f.celular, mensajeMora(f))"
                    :href="whatsapp(f.celular, mensajeMora(f))!"
                    target="_blank"
                    rel="noopener"
                    class="btn-icono size-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                    title="Recordatorio por WhatsApp"
                    @click.stop
                  >
                    <MessageCircle class="size-4" />
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
          <EstadoVacio
            v-else-if="!cargando"
            :icono="PartyPopper"
            texto="No hay préstamos con cuotas vencidas"
            detalle="Toda la cartera está al día."
          />
        </div>
      </template>

      <div v-else class="contenedor-tabla -mb-5">
        <table v-if="vencimientos.length" class="tabla">
          <thead>
            <tr>
              <th>Vence</th>
              <th>Cliente</th>
              <th>Crédito</th>
              <th>Cuota</th>
              <th class="num">Monto</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="v in vencimientos" :key="v.cuotaId">
              <td class="font-medium tabular-nums">{{ fecha(v.fechaVencimiento) }}</td>
              <td>
                <span class="block font-medium text-slate-900">{{ v.cliente }}</span
                ><span class="text-xs text-slate-500">{{ v.celular ?? 'sin celular' }}</span>
              </td>
              <td>
                <RouterLink
                  :to="{ name: 'prestamo', params: { id: v.prestamoId } }"
                  class="enlace"
                  >{{ v.numeroPrestamo }}</RouterLink
                >
              </td>
              <td class="text-slate-500">N° {{ v.numero }}</td>
              <td class="num font-semibold">{{ bs(v.pendiente) }}</td>
              <td class="w-10">
                <a
                  v-if="whatsapp(v.celular, mensajeProximo(v))"
                  :href="whatsapp(v.celular, mensajeProximo(v))!"
                  target="_blank"
                  rel="noopener"
                  class="btn-icono size-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                  title="Recordatorio por WhatsApp"
                >
                  <MessageCircle class="size-4" />
                </a>
              </td>
            </tr>
          </tbody>
        </table>
        <EstadoVacio v-else :icono="CalendarClock" texto="No hay cuotas por vencer en ese plazo" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowRight, HandCoins, Printer, Receipt, Search } from '@/iconos'
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { abrirArchivo, http, type Paginado } from '@/api/http'
import BarraPaginacion from '@/components/BarraPaginacion.vue'
import CampoBusqueda from '@/components/CampoBusqueda.vue'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import VentanaModal from '@/components/VentanaModal.vue'
import { useLista } from '@/composables/useLista'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'
import { bs, bsTxt, fecha, hoyISO, METODOS_PAGO, nombreCompleto } from '@/util/formato'

interface Pago {
  id: number
  numeroRecibo: string
  fecha: string
  montoTotal: string
  aplicadoCapital: string
  aplicadoInteres: string
  aplicadoCosto: string
  aplicadoMora: string
  metodo: string
  anulado: boolean
  prestamo: {
    id: number
    numero: string
    cliente: {
      ci: string
      nombres: string
      apellidoPaterno: string | null
      apellidoMaterno: string | null
    }
  }
  registradoPor: { nombres: string; apellidos: string }
}

const sesion = useSesion()
const avisos = useAvisos()
const router = useRouter()
const inicioMes = `${hoyISO().slice(0, 8)}01`
const { datos, total, paginas, cargando, filtros, extra, cargar } = useLista<Pago>('/pagos', {
  desde: inicioMes,
  hasta: hoyISO(),
  metodo: '',
  incluirAnulados: false,
})
const totalMonto = computed(() => String(extra.value.totalMonto ?? '0'))

onMounted(cargar)

// Buscar el préstamo al que se cobrará
const buscando = ref(false)
const texto = ref('')
const encontrados = ref<
  {
    id: number
    numero: string
    estado: string
    cliente: {
      ci: string
      nombres: string
      apellidoPaterno: string | null
      apellidoMaterno: string | null
    }
  }[]
>([])

async function buscarPrestamo() {
  if (texto.value.trim().length < 2) return
  const r = await http.get<Paginado<(typeof encontrados.value)[number]>>('/prestamos', {
    params: { buscar: texto.value, estado: 'VIGENTE,REPROGRAMADO', porPagina: 10 },
  })
  encontrados.value = r.data.datos
}

const recibo = (id: number) =>
  abrirArchivo(`/reportes/pagos/${id}/recibo.pdf`).catch((e) => avisos.error(e))
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Pagos"
      descripcion="Cobros registrados y su distribución entre capital, interés, costos y mora."
    >
      <button v-if="sesion.tiene('pagos.registrar')" class="btn-exito" @click="buscando = true">
        <HandCoins /> Registrar pago
      </button>
    </EncabezadoPagina>

    <div class="tarjeta">
      <div class="grid gap-3 pb-4 sm:grid-cols-6">
        <CampoBusqueda
          v-model="filtros.buscar"
          class="sm:col-span-2"
          placeholder="Recibo, crédito, C.I. o apellido"
        />
        <input v-model="filtros.desde" type="date" class="campo" aria-label="Desde" />
        <input v-model="filtros.hasta" type="date" class="campo" aria-label="Hasta" />
        <select v-model="filtros.metodo" class="campo">
          <option value="">Todas las formas</option>
          <option v-for="(n, k) in METODOS_PAGO" :key="k" :value="k">{{ n }}</option>
        </select>
        <label class="flex items-center gap-2 text-sm text-slate-600"
          ><input
            v-model="filtros.incluirAnulados"
            type="checkbox"
            class="size-4 rounded accent-marca-600"
          />
          Ver anulados</label
        >
      </div>
      <div
        class="-mx-5 flex items-center justify-between border-t border-slate-100 bg-emerald-50/50 px-5 py-3 text-sm"
      >
        <span class="text-slate-600">Total cobrado en el periodo</span>
        <span class="text-lg font-semibold text-emerald-700 tabular-nums">{{
          bsTxt(totalMonto)
        }}</span>
      </div>
      <div class="contenedor-tabla">
        <table v-if="datos.length" class="tabla">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Recibo</th>
              <th>Crédito / cliente</th>
              <th class="num">Monto</th>
              <th class="num">Capital</th>
              <th class="num">Interés</th>
              <th class="num">Costos</th>
              <th class="num">Mora</th>
              <th>Forma</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in datos" :key="p.id" :class="p.anulado ? 'opacity-50' : ''">
              <td class="tabular-nums">{{ fecha(p.fecha) }}</td>
              <td class="whitespace-nowrap tabular-nums">
                <span :class="p.anulado ? 'line-through' : ''">{{ p.numeroRecibo }}</span>
                <span
                  v-if="p.anulado"
                  class="ml-1.5 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700"
                  >Anulado</span
                >
              </td>
              <td>
                <RouterLink
                  :to="{ name: 'prestamo', params: { id: p.prestamo.id } }"
                  class="enlace"
                  >{{ p.prestamo.numero }}</RouterLink
                >
                <span class="block text-xs text-slate-500">{{
                  nombreCompleto(p.prestamo.cliente)
                }}</span>
              </td>
              <td class="num font-semibold text-slate-900">{{ bs(p.montoTotal) }}</td>
              <td class="num">{{ bs(p.aplicadoCapital) }}</td>
              <td class="num">{{ bs(p.aplicadoInteres) }}</td>
              <td class="num">{{ bs(p.aplicadoCosto) }}</td>
              <td class="num">{{ bs(p.aplicadoMora) }}</td>
              <td class="text-slate-500">
                {{ METODOS_PAGO[p.metodo]
                }}<span class="block text-xs text-slate-400">{{ p.registradoPor.nombres }}</span>
              </td>
              <td class="w-10">
                <button
                  class="btn-icono size-8"
                  title="Recibo"
                  aria-label="Recibo"
                  @click="recibo(p.id)"
                >
                  <Printer class="size-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <EstadoVacio v-else-if="!cargando" :icono="Receipt" texto="No hay pagos en el periodo" />
      </div>
      <BarraPaginacion
        :pagina="Number(filtros.pagina)"
        :paginas="paginas"
        :total="total"
        @cambiar="filtros.pagina = $event"
      />
    </div>

    <VentanaModal
      v-if="buscando"
      titulo="Registrar pago"
      descripcion="Busque el préstamo al que corresponde el pago."
      @cerrar="buscando = false"
    >
      <form v-validar class="flex gap-2" @submit.prevent="buscarPrestamo">
        <div class="relative flex-1">
          <Search
            class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
          />
          <input
            v-model="texto"
            class="campo pl-10"
            placeholder="N° de crédito, C.I. o apellido del cliente"
            autofocus
          />
        </div>
        <button class="btn-primario">Buscar</button>
      </form>
      <ul
        v-if="encontrados.length"
        class="mt-4 divide-y divide-slate-100 overflow-hidden rounded-xl ring-1 ring-slate-200"
      >
        <li v-for="p in encontrados" :key="p.id">
          <button
            class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-slate-50"
            @click="router.push({ name: 'prestamo', params: { id: p.id } })"
          >
            <span>
              <span class="block font-medium text-slate-900">{{ nombreCompleto(p.cliente) }}</span>
              <span class="text-xs text-slate-500">{{ p.numero }} · C.I. {{ p.cliente.ci }}</span>
            </span>
            <span class="inline-flex items-center gap-1 font-medium text-marca-600"
              >Cobrar <ArrowRight class="size-4"
            /></span>
          </button>
        </li>
      </ul>
      <p class="mt-4 text-xs text-slate-500">
        El pago se registra desde la ficha del préstamo, donde se ve cómo se reparte entre las
        cuotas.
      </p>
    </VentanaModal>
  </div>
</template>

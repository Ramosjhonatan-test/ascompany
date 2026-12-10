<script setup lang="ts">
import {
  Ban,
  CalendarClock,
  CircleCheck,
  CircleX,
  ClipboardList,
  Expediente,
  FileDown,
  HandCoins,
  Info,
  ListChecks,
  MessageSquarePlus,
  Phone,
  Printer,
  Receipt,
  RefreshCcw,
  Send,
  TriangleAlert,
  Undo2,
  Wallet,
} from '@/iconos'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { abrirArchivo, http, mensajeError } from '@/api/http'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import InsigniaEstado from '@/components/InsigniaEstado.vue'
import InsigniaExpediente from '@/components/InsigniaExpediente.vue'
import RevisionDocumentos from '@/components/RevisionDocumentos.vue'
import PestanasNav from '@/components/PestanasNav.vue'
import VentanaModal from '@/components/VentanaModal.vue'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'
import type { PersonaRevision, ResumenExpediente } from '@/util/documentos'
import {
  bs,
  bsTxt,
  CATEGORIAS,
  fecha,
  fechaHora,
  FRECUENCIAS,
  hoyISO,
  METODOS_PAGO,
  nombreCompleto,
  porcentaje,
  RESULTADOS_GESTION,
  SISTEMAS,
  TIPOS_GESTION,
} from '@/util/formato'

const props = defineProps<{ id: string }>()
const sesion = useSesion()
const avisos = useAvisos()

interface Cuota {
  id: number
  numero: number
  fechaVencimiento: string
  capital: string
  interes: string
  costoAdicional: string
  total: string
  saldoCapital: string
  capitalPagado: string
  interesPagado: string
  costoPagado: string
  moraPagada: string
  estado: string
  diasAtraso: number
  moraPendiente: string
  totalPendiente: string
}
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
  referencia: string | null
  anulado: boolean
  motivoAnulacion: string | null
  registradoPor: { nombres: string; apellidos: string }
}
interface Gestion {
  id: number
  fecha: string
  tipo: string
  resultado: string
  fechaCompromiso: string | null
  montoCompromiso: string | null
  observaciones: string | null
  usuario: { nombres: string; apellidos: string }
}
interface Prestamo {
  id: number
  numero: string
  estado: string
  monto: string
  tasaMensual: string
  tasaAdicional: string
  costoFijoTotal: string
  frecuencia: string
  numeroCuotas: number
  sistema: string
  destino: string | null
  observaciones: string | null
  fechaSolicitud: string
  fechaAprobacion: string | null
  fechaDesembolso: string | null
  totalInteres: string
  totalCostos: string
  totalPagar: string
  saldoCapital: string
  numeroReprogramaciones: number
  cliente: {
    id: number
    ci: string
    nombres: string
    apellidoPaterno: string | null
    apellidoMaterno: string | null
    celular: string | null
  }
  producto: { nombre: string }
  evaluacion: { capacidadPago: string; fecha: string } | null
  asesor: { nombres: string; apellidos: string }
  aprobadoPor: { nombres: string; apellidos: string } | null
  garantes: {
    relacion: string | null
    garante: {
      id: number
      ci: string
      nombres: string
      apellidoPaterno: string | null
      apellidoMaterno: string | null
      celular: string | null
    }
  }[]
  cuotas: Cuota[]
  pagos: Pago[]
  gestiones: Gestion[]
  resumen: {
    capitalPendiente: string
    interesPendiente: string
    costoPendiente: string
    moraPendiente: string
    totalPendiente: string
    totalVencido: string
    cuotasPagadas: number
    cuotasPendientes: number
    cuotasVencidas: number
    diasAtrasoMaximo: number
    categoria: string
    proximaCuota: { numero: number; fechaVencimiento: string; total: string } | null
  } | null
}

const p = ref<Prestamo | null>(null)
const pestana = ref<'cuotas' | 'pagos' | 'gestiones' | 'datos'>('cuotas')
const verReprogramadas = ref(false)
const modal = ref<
  | ''
  | 'aprobar'
  | 'rechazar'
  | 'anular'
  | 'desembolsar'
  | 'pago'
  | 'reprogramar'
  | 'gestion'
  | 'anularPago'
>('')
const procesando = ref(false)
const errorModal = ref('')

interface ExpedientePrestamo {
  completo: boolean
  /** Parámetro activo: no se aprueba con documentos obligatorios faltantes */
  exigido: boolean
  cliente: ResumenExpediente
  garantes: (ResumenExpediente & {
    id: number
    nombres: string
    apellidoPaterno: string | null
    apellidoMaterno: string | null
  })[]
}
const expediente = ref<ExpedientePrestamo | null>(null)

/** Cliente y garantes cuyos documentos se revisan antes de aprobar. */
const personasRevision = computed<PersonaRevision[]>(() =>
  p.value
    ? [
        {
          clave: 'cliente',
          rol: 'Cliente',
          nombre: nombreCompleto(p.value.cliente),
          ruta: `/clientes/${p.value.cliente.id}`,
        },
        ...p.value.garantes.map((g) => ({
          clave: `garante-${g.garante.id}`,
          rol: g.relacion ? `Garante · ${g.relacion}` : 'Garante',
          nombre: nombreCompleto(g.garante),
          ruta: `/garantes/${g.garante.id}`,
        })),
      ]
    : [],
)
const bloqueadoPorDocumentos = computed(
  () => !!expediente.value?.exigido && !expediente.value.completo,
)

async function cargar() {
  try {
    p.value = (await http.get<Prestamo>(`/prestamos/${props.id}`)).data
    // Antes del desembolso se revisa que el expediente documental esté completo
    expediente.value = ['SOLICITADO', 'APROBADO'].includes(p.value.estado)
      ? (await http.get<ExpedientePrestamo>(`/prestamos/${props.id}/expediente`)).data
      : null
  } catch (e) {
    avisos.error(e)
  }
}
onMounted(cargar)

const activo = computed(() => p.value && ['VIGENTE', 'REPROGRAMADO'].includes(p.value.estado))
const cuotasVisibles = computed(
  () => p.value?.cuotas.filter((c) => verReprogramadas.value || c.estado !== 'REPROGRAMADA') ?? [],
)
const pagado = (c: Cuota) =>
  Number(c.capitalPagado) + Number(c.interesPagado) + Number(c.costoPagado) + Number(c.moraPagada)
const vigentes = computed(
  () => p.value?.cuotas.filter((c) => c.estado !== 'REPROGRAMADA').length ?? 0,
)
const avance = computed(() =>
  vigentes.value ? Math.round(((p.value?.resumen?.cuotasPagadas ?? 0) / vigentes.value) * 100) : 0,
)
const pestanas = computed(() => [
  { valor: 'cuotas' as const, texto: 'Plan de pagos', icono: ListChecks },
  { valor: 'pagos' as const, texto: 'Pagos', icono: Receipt, contador: p.value?.pagos.length ?? 0 },
  {
    valor: 'gestiones' as const,
    texto: 'Gestiones',
    icono: Phone,
    contador: p.value?.gestiones.length ?? 0,
  },
  { valor: 'datos' as const, texto: 'Datos del crédito', icono: Info },
])

// ─── Formularios de las acciones ───
const f = reactive({
  motivo: '',
  observaciones: '',
  fechaDesembolso: hoyISO(),
  fechaPrimeraCuota: '',
  monto: '',
  fechaPago: hoyISO(),
  metodo: 'EFECTIVO',
  referencia: '',
  obsPago: '',
  numeroCuotas: '',
  frecuencia: '',
  sistema: '',
  tasaPct: '',
  primeraReprog: '',
  capitalizar: false,
  tipo: 'LLAMADA',
  resultado: 'CONTACTADO',
  fechaCompromiso: '',
  montoCompromiso: '',
  obsGestion: '',
})
const pagoAnular = ref<Pago | null>(null)

interface Reparto {
  totalPendiente: string
  totalVencido: string
  aplicado: Record<string, string>
  detalle: {
    numero: number
    mora: string
    interes: string
    costo: string
    capital: string
    cancelada: boolean
  }[]
}
const reparto = ref<Reparto | null>(null)

function abrir(m: typeof modal.value) {
  errorModal.value = ''
  reparto.value = null
  if (m === 'pago' && p.value?.resumen)
    f.monto = String(
      Number(p.value.resumen.totalVencido) || Number(p.value.resumen.proximaCuota?.total ?? 0),
    )
  if (m === 'reprogramar' && p.value)
    Object.assign(f, {
      frecuencia: p.value.frecuencia,
      sistema: p.value.sistema,
      tasaPct: String(Number(p.value.tasaMensual) * 100),
    })
  modal.value = m
}

// Vista previa del reparto del pago
let espera: ReturnType<typeof setTimeout> | undefined
watch(
  () => [f.monto, f.fechaPago, modal.value],
  () => {
    if (modal.value !== 'pago' || !Number(f.monto)) return (reparto.value = null)
    clearTimeout(espera)
    espera = setTimeout(async () => {
      try {
        reparto.value = (
          await http.post<Reparto>(`/prestamos/${props.id}/simular-pago`, {
            monto: Number(f.monto),
            fecha: f.fechaPago,
          })
        ).data
        errorModal.value = ''
      } catch (e) {
        reparto.value = null
        errorModal.value = mensajeError(e)
      }
    }, 400)
  },
)

async function ejecutar(accion: () => Promise<unknown>, exito: string) {
  errorModal.value = ''
  procesando.value = true
  try {
    await accion()
    avisos.exito(exito)
    modal.value = ''
    Object.assign(f, { motivo: '', observaciones: '', obsGestion: '', referencia: '', obsPago: '' })
    await cargar()
  } catch (e) {
    errorModal.value = mensajeError(e)
  } finally {
    procesando.value = false
  }
}

const base = () => `/prestamos/${props.id}`
const aprobar = () =>
  ejecutar(
    () => http.post(`${base()}/aprobar`, { observaciones: f.observaciones || undefined }),
    'Préstamo aprobado',
  )
/** Rechazar, anular la solicitud o anular un pago: las tres piden un motivo. */
const confirmarMotivo = () =>
  modal.value === 'rechazar' ? rechazar() : modal.value === 'anular' ? anular() : anularPago()
const rechazar = () =>
  ejecutar(() => http.post(`${base()}/rechazar`, { motivo: f.motivo }), 'Préstamo rechazado')
const anular = () =>
  ejecutar(() => http.post(`${base()}/anular`, { motivo: f.motivo }), 'Solicitud anulada')
const desembolsar = () =>
  ejecutar(
    () =>
      http.post(`${base()}/desembolsar`, {
        fechaDesembolso: f.fechaDesembolso,
        fechaPrimeraCuota: f.fechaPrimeraCuota || undefined,
      }),
    'Desembolso registrado: plan de pagos generado',
  )
const reprogramar = () =>
  ejecutar(
    () =>
      http.post(`${base()}/reprogramar`, {
        numeroCuotas: Number(f.numeroCuotas),
        frecuencia: f.frecuencia,
        sistema: f.sistema,
        tasaMensual: Number((Number(f.tasaPct) / 100).toFixed(6)),
        fechaPrimeraCuota: f.primeraReprog || undefined,
        capitalizarPendientes: f.capitalizar,
        motivo: f.motivo,
      }),
    'Préstamo reprogramado',
  )
const gestion = () =>
  ejecutar(
    () =>
      http.post('/cobranza/gestiones', {
        prestamoId: Number(props.id),
        tipo: f.tipo,
        resultado: f.resultado,
        fechaCompromiso: f.fechaCompromiso || undefined,
        montoCompromiso: f.montoCompromiso ? Number(f.montoCompromiso) : undefined,
        observaciones: f.obsGestion || undefined,
      }),
    'Gestión registrada',
  )

async function registrarPago() {
  errorModal.value = ''
  procesando.value = true
  try {
    const r = await http.post('/pagos', {
      prestamoId: Number(props.id),
      monto: Number(f.monto),
      fecha: f.fechaPago,
      metodo: f.metodo,
      referencia: f.referencia || undefined,
      observaciones: f.obsPago || undefined,
    })
    avisos.exito(`Pago registrado — recibo ${r.data.numeroRecibo}`)
    modal.value = ''
    await cargar()
    abrirArchivo(`/reportes/pagos/${r.data.id}/recibo.pdf`)
  } catch (e) {
    errorModal.value = mensajeError(e)
  } finally {
    procesando.value = false
  }
}

function pedirAnulacion(x: Pago) {
  pagoAnular.value = x
  abrir('anularPago')
}

const anularPago = () =>
  ejecutar(
    () => http.post(`/pagos/${pagoAnular.value!.id}/anular`, { motivo: f.motivo }),
    'Pago anulado y saldos revertidos',
  )

const pdf = (ruta: string) => abrirArchivo(ruta).catch((e) => avisos.error(e))
</script>

<template>
  <div v-if="p" class="space-y-6">
    <!-- Encabezado -->
    <EncabezadoPagina :titulo="p.numero" :volver="{ a: { name: 'prestamos' }, texto: 'Préstamos' }">
      <template #insignia><InsigniaEstado :valor="p.estado" /></template>
      <template #descripcion>
        <RouterLink :to="{ name: 'cliente', params: { id: p.cliente.id } }" class="enlace">{{
          nombreCompleto(p.cliente)
        }}</RouterLink>
        · C.I. {{ p.cliente.ci }} · {{ p.cliente.celular ?? 'sin celular' }} ·
        {{ p.producto.nombre }}
      </template>
      <template v-if="p.cuotas.length">
        <button class="btn-secundario" @click="pdf(`/reportes/prestamos/${p.id}/plan-pagos.pdf`)">
          <Printer /> Plan de pagos
        </button>
        <button
          class="btn-secundario"
          @click="pdf(`/reportes/prestamos/${p.id}/estado-cuenta.pdf`)"
        >
          <FileDown /> Estado de cuenta
        </button>
      </template>
      <template v-if="p.estado === 'SOLICITADO' && sesion.tiene('prestamos.aprobar')">
        <button class="btn-secundario" @click="abrir('rechazar')"><CircleX /> Rechazar</button>
        <button class="btn-exito" @click="abrir('aprobar')"><CircleCheck /> Aprobar</button>
      </template>
      <button
        v-if="['SOLICITADO', 'APROBADO'].includes(p.estado) && sesion.tiene('prestamos.aprobar')"
        class="btn-fantasma"
        @click="abrir('anular')"
      >
        <Ban /> Anular
      </button>
      <button
        v-if="p.estado === 'APROBADO' && sesion.tiene('prestamos.desembolsar')"
        class="btn-primario"
        @click="abrir('desembolsar')"
      >
        <Send /> Registrar desembolso
      </button>
      <button
        v-if="activo && sesion.tiene('pagos.registrar')"
        class="btn-exito"
        @click="abrir('pago')"
      >
        <HandCoins /> Registrar pago
      </button>
    </EncabezadoPagina>

    <!-- Expediente documental (antes del desembolso) -->
    <div
      v-if="expediente"
      class="flex flex-col gap-4 rounded-2xl p-4 ring-1 sm:flex-row sm:items-center"
      :class="
        expediente.completo ? 'bg-emerald-50/70 ring-emerald-100' : 'bg-oro-50 ring-oro-200/70'
      "
    >
      <span
        class="grid size-11 shrink-0 place-items-center rounded-xl"
        :class="
          expediente.completo
            ? 'bg-emerald-100 text-emerald-700'
            : 'bg-gradient-to-br from-marca-800 to-marca-950 text-oro-300'
        "
      >
        <Expediente class="size-5.5" />
      </span>
      <div class="min-w-0 flex-1">
        <p
          class="font-semibold"
          :class="expediente.completo ? 'text-emerald-800' : 'text-marca-950'"
        >
          {{
            expediente.completo
              ? 'Expediente documental completo'
              : 'Expediente documental incompleto'
          }}
        </p>
        <p v-if="!expediente.completo" class="text-sm text-slate-600">
          Revise las fotocopias escaneadas antes de
          {{ p.estado === 'SOLICITADO' ? 'aprobar' : 'desembolsar' }}.
          <template v-if="expediente.cliente.faltantes.length">
            Cliente: falta {{ expediente.cliente.faltantes.join(', ').toLowerCase() }}.
          </template>
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <RouterLink
          :to="{ name: 'cliente', params: { id: p.cliente.id }, hash: '#expediente' }"
          class="flex items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200 transition hover:ring-oro-300"
        >
          <span class="text-slate-500">Cliente</span>
          <InsigniaExpediente :resumen="expediente.cliente" />
        </RouterLink>
        <RouterLink
          v-for="g in expediente.garantes"
          :key="g.id"
          :to="{ name: 'garantes' }"
          class="flex items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200 transition hover:ring-oro-300"
          :title="g.faltantes.length ? `Falta: ${g.faltantes.join(', ')}` : 'Completo'"
        >
          <span class="max-w-32 truncate text-slate-500">Garante {{ g.nombres }}</span>
          <InsigniaExpediente :resumen="g" />
        </RouterLink>
      </div>
    </div>

    <!-- Resumen -->
    <template v-if="p.resumen">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="tarjeta">
          <div class="flex items-center gap-2 text-[13px] font-medium text-slate-500">
            <Wallet class="size-4" /> Saldo total
          </div>
          <p
            class="mt-2 font-display text-[1.65rem] leading-tight font-semibold tracking-tight text-marca-950 tabular-nums"
          >
            {{ bsTxt(p.resumen.totalPendiente) }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            Capital {{ bsTxt(p.resumen.capitalPendiente) }} de {{ bsTxt(p.monto) }}
          </p>
        </div>
        <div class="tarjeta" :class="p.resumen.cuotasVencidas ? 'bg-rose-50/60 ring-rose-200' : ''">
          <div
            class="flex items-center gap-2 text-[13px] font-medium"
            :class="p.resumen.cuotasVencidas ? 'text-rose-700' : 'text-slate-500'"
          >
            <TriangleAlert class="size-4" /> Vencido hoy
          </div>
          <p
            class="mt-2 font-display text-[1.65rem] leading-tight font-semibold tracking-tight tabular-nums"
            :class="p.resumen.cuotasVencidas ? 'text-rose-600' : 'text-emerald-600'"
          >
            {{ bsTxt(p.resumen.totalVencido) }}
          </p>
          <p class="mt-1 flex items-center gap-2 text-xs text-slate-500">
            {{ p.resumen.cuotasVencidas }} cuota(s) · {{ p.resumen.diasAtrasoMaximo }} días
            <InsigniaEstado :valor="p.resumen.categoria" tipo="categoria" />
          </p>
        </div>
        <div class="tarjeta">
          <div class="flex items-center gap-2 text-[13px] font-medium text-slate-500">
            <CalendarClock class="size-4" /> Próxima cuota
          </div>
          <template v-if="p.resumen.proximaCuota">
            <p
              class="mt-2 font-display text-[1.65rem] leading-tight font-semibold tracking-tight text-marca-950 tabular-nums"
            >
              {{ bsTxt(p.resumen.proximaCuota.total) }}
            </p>
            <p class="mt-1 text-xs text-slate-500">
              N° {{ p.resumen.proximaCuota.numero }} · vence el
              {{ fecha(p.resumen.proximaCuota.fechaVencimiento) }}
            </p>
          </template>
          <p v-else class="mt-2 text-sm text-slate-500">Sin cuotas por vencer</p>
        </div>
        <div class="tarjeta">
          <div class="flex items-center justify-between text-[13px] font-medium text-slate-500">
            <span class="flex items-center gap-2"><ListChecks class="size-4" /> Avance</span>
            <span class="text-slate-900">{{ avance }}%</span>
          </div>
          <div class="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              class="h-full rounded-full bg-gradient-to-r from-marca-500 to-emerald-500"
              :style="{ width: `${avance}%` }"
            />
          </div>
          <p class="mt-2.5 text-xs text-slate-500">
            {{ p.resumen.cuotasPagadas }} pagada(s) · {{ p.resumen.cuotasPendientes }} pendiente(s)
            · mora {{ bsTxt(p.resumen.moraPendiente) }}
          </p>
        </div>
      </div>
      <div v-if="activo" class="flex flex-wrap gap-2">
        <button
          v-if="sesion.tiene('cobranza.gestionar')"
          class="btn-secundario btn-chico"
          @click="abrir('gestion')"
        >
          <MessageSquarePlus /> Registrar gestión de cobranza
        </button>
        <button
          v-if="sesion.tiene('prestamos.reprogramar')"
          class="btn-secundario btn-chico"
          @click="abrir('reprogramar')"
        >
          <RefreshCcw /> Reprogramar
        </button>
      </div>
    </template>
    <div v-else class="flex items-start gap-4 rounded-2xl bg-marca-50 p-5 ring-1 ring-marca-100">
      <div
        class="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-marca-600 ring-1 ring-marca-100"
      >
        <ClipboardList class="size-5" />
      </div>
      <div class="text-sm text-marca-900">
        <p class="font-semibold">
          Solicitud de {{ bsTxt(p.monto) }} a {{ p.numeroCuotas }}
          {{ FRECUENCIAS[p.frecuencia]?.plural }} · TEM {{ porcentaje(p.tasaMensual, 4) }}
        </p>
        <p class="mt-0.5 text-marca-800">
          Total estimado a pagar {{ bsTxt(p.totalPagar) }}. El plan de pagos definitivo se genera al
          registrar el desembolso.
        </p>
      </div>
    </div>

    <!-- Pestañas -->
    <div class="tarjeta">
      <div class="flex flex-wrap items-center justify-between gap-3 pb-4">
        <PestanasNav v-model="pestana" :pestanas="pestanas" />
        <label
          v-if="pestana === 'cuotas' && p.numeroReprogramaciones"
          class="flex items-center gap-2 text-sm text-slate-600"
        >
          <input
            v-model="verReprogramadas"
            type="checkbox"
            class="size-4 rounded accent-marca-600"
          />
          Mostrar cuotas reprogramadas
        </label>
      </div>

      <div class="contenedor-tabla -mb-5">
        <!-- Cuotas -->
        <template v-if="pestana === 'cuotas'">
          <table v-if="p.cuotas.length" class="tabla">
            <thead>
              <tr>
                <th>N°</th>
                <th>Vence</th>
                <th class="num">Amortiz.</th>
                <th class="num">Interés</th>
                <th class="num">Costos</th>
                <th class="num">Cuota</th>
                <th class="num">Pagado</th>
                <th class="num">Mora</th>
                <th class="num">Pendiente</th>
                <th class="num">Saldo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="c in cuotasVisibles"
                :key="c.id"
                :class="
                  c.diasAtraso > 0
                    ? 'bg-rose-50/50'
                    : c.estado === 'REPROGRAMADA'
                      ? 'opacity-50'
                      : ''
                "
              >
                <td class="text-slate-500">{{ c.numero }}</td>
                <td class="whitespace-nowrap tabular-nums">
                  {{ fecha(c.fechaVencimiento) }}
                  <span v-if="c.diasAtraso > 0" class="block text-xs font-medium text-rose-600"
                    >{{ c.diasAtraso }} días de atraso</span
                  >
                </td>
                <td class="num">{{ bs(c.capital) }}</td>
                <td class="num">{{ bs(c.interes) }}</td>
                <td class="num">{{ bs(c.costoAdicional) }}</td>
                <td class="num font-medium text-slate-900">{{ bs(c.total) }}</td>
                <td class="num text-emerald-700">{{ pagado(c) ? bs(pagado(c)) : '—' }}</td>
                <td
                  class="num"
                  :class="
                    Number(c.moraPendiente) > 0 ? 'font-medium text-rose-600' : 'text-slate-400'
                  "
                >
                  {{ Number(c.moraPendiente) > 0 ? bs(c.moraPendiente) : '—' }}
                </td>
                <td class="num font-semibold text-slate-900">{{ bs(c.totalPendiente) }}</td>
                <td class="num text-slate-500">{{ bs(c.saldoCapital) }}</td>
                <td><InsigniaEstado :valor="c.estado" tipo="cuota" /></td>
              </tr>
            </tbody>
          </table>
          <EstadoVacio
            v-else
            :icono="ListChecks"
            texto="Aún no hay plan de pagos"
            detalle="Se genera al registrar el desembolso."
          />
        </template>

        <!-- Pagos -->
        <template v-else-if="pestana === 'pagos'">
          <table v-if="p.pagos.length" class="tabla">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Recibo</th>
                <th class="num">Monto</th>
                <th class="num">Capital</th>
                <th class="num">Interés</th>
                <th class="num">Costos</th>
                <th class="num">Mora</th>
                <th>Forma</th>
                <th>Registró</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="x in p.pagos" :key="x.id" :class="x.anulado ? 'opacity-50' : ''">
                <td class="tabular-nums">{{ fecha(x.fecha) }}</td>
                <td class="whitespace-nowrap">
                  <span :class="x.anulado ? 'line-through' : ''">{{ x.numeroRecibo }}</span>
                  <span
                    v-if="x.anulado"
                    class="ml-1.5 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700"
                    :title="x.motivoAnulacion ?? ''"
                    >Anulado</span
                  >
                </td>
                <td class="num font-semibold text-slate-900">{{ bs(x.montoTotal) }}</td>
                <td class="num">{{ bs(x.aplicadoCapital) }}</td>
                <td class="num">{{ bs(x.aplicadoInteres) }}</td>
                <td class="num">{{ bs(x.aplicadoCosto) }}</td>
                <td class="num">{{ bs(x.aplicadoMora) }}</td>
                <td class="text-slate-500">
                  {{ METODOS_PAGO[x.metodo] }}{{ x.referencia ? ` · ${x.referencia}` : '' }}
                </td>
                <td class="whitespace-nowrap text-slate-500">{{ x.registradoPor.nombres }}</td>
                <td class="text-right whitespace-nowrap">
                  <button
                    class="btn-icono size-8"
                    title="Recibo"
                    aria-label="Recibo"
                    @click="pdf(`/reportes/pagos/${x.id}/recibo.pdf`)"
                  >
                    <Printer class="size-4" />
                  </button>
                  <button
                    v-if="!x.anulado && sesion.tiene('pagos.anular')"
                    class="btn-icono size-8 hover:text-rose-600"
                    title="Anular"
                    aria-label="Anular"
                    @click="pedirAnulacion(x)"
                  >
                    <Undo2 class="size-4" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
          <EstadoVacio v-else :icono="Receipt" texto="Sin pagos registrados" />
        </template>

        <!-- Gestiones -->
        <template v-else-if="pestana === 'gestiones'">
          <ul v-if="p.gestiones.length" class="divide-y divide-slate-100">
            <li v-for="g in p.gestiones" :key="g.id" class="flex gap-4 px-5 py-4">
              <span
                class="grid size-9 shrink-0 place-items-center rounded-full bg-marca-50 text-marca-600"
                ><Phone class="size-4"
              /></span>
              <div class="min-w-0 flex-1 text-sm">
                <p class="font-medium text-slate-900">
                  {{ TIPOS_GESTION[g.tipo] }} · {{ RESULTADOS_GESTION[g.resultado] }}
                </p>
                <p v-if="g.fechaCompromiso" class="text-amber-700">
                  Compromiso de pago: {{ fecha(g.fechaCompromiso)
                  }}<template v-if="g.montoCompromiso"> · {{ bsTxt(g.montoCompromiso) }}</template>
                </p>
                <p v-if="g.observaciones" class="mt-1 text-slate-600">{{ g.observaciones }}</p>
              </div>
              <p class="text-right text-xs whitespace-nowrap text-slate-400">
                {{ fechaHora(g.fecha) }}<br />{{ g.usuario.nombres }}
              </p>
            </li>
          </ul>
          <EstadoVacio v-else :icono="Phone" texto="Sin gestiones de cobranza" />
        </template>

        <!-- Datos -->
        <div v-else class="grid gap-8 p-5 lg:grid-cols-2">
          <dl class="datos">
            <dt>Monto</dt>
            <dd>{{ bsTxt(p.monto) }}</dd>
            <dt>TEM</dt>
            <dd>
              {{ porcentaje(p.tasaMensual, 4) }}
              <span class="font-normal text-slate-500"
                >(anual {{ porcentaje(Number(p.tasaMensual) * 12) }})</span
              >
            </dd>
            <dt>Plazo</dt>
            <dd>{{ p.numeroCuotas }} cuotas · {{ FRECUENCIAS[p.frecuencia]?.nombre }}</dd>
            <dt>Tipo de cuota</dt>
            <dd>{{ SISTEMAS[p.sistema] }}</dd>
            <dt>Costos y/o seguro</dt>
            <dd>fijo {{ bsTxt(p.costoFijoTotal) }} · tasa {{ porcentaje(p.tasaAdicional, 4) }}</dd>
            <dt>Total interés</dt>
            <dd>{{ bsTxt(p.totalInteres) }}</dd>
            <dt>Total costos</dt>
            <dd>{{ bsTxt(p.totalCostos) }}</dd>
            <dt>Total a pagar</dt>
            <dd class="text-marca-700">{{ bsTxt(p.totalPagar) }}</dd>
            <dt>Destino</dt>
            <dd>{{ p.destino ?? '—' }}</dd>
          </dl>
          <dl class="datos">
            <dt>Solicitud</dt>
            <dd>{{ fechaHora(p.fechaSolicitud) }}</dd>
            <dt>Aprobación</dt>
            <dd>
              {{ fechaHora(p.fechaAprobacion)
              }}<span v-if="p.aprobadoPor" class="block font-normal text-slate-500"
                >{{ p.aprobadoPor.nombres }} {{ p.aprobadoPor.apellidos }}</span
              >
            </dd>
            <dt>Desembolso</dt>
            <dd>{{ fecha(p.fechaDesembolso) }}</dd>
            <dt>Asesor(a)</dt>
            <dd>{{ p.asesor.nombres }} {{ p.asesor.apellidos }}</dd>
            <dt>Capacidad de pago</dt>
            <dd>
              {{
                p.evaluacion
                  ? `${bsTxt(p.evaluacion.capacidadPago)} (${fecha(p.evaluacion.fecha)})`
                  : 'Sin evaluación'
              }}
            </dd>
            <dt>Reprogramaciones</dt>
            <dd>{{ p.numeroReprogramaciones }}</dd>
            <dt>Garantes</dt>
            <dd>
              <span v-for="g in p.garantes" :key="g.garante.id" class="block">
                {{ nombreCompleto(g.garante) }}
                <span class="font-normal text-slate-500"
                  >· C.I. {{ g.garante.ci }}{{ g.relacion ? ` · ${g.relacion}` : ''
                  }}{{ g.garante.celular ? ` · ${g.garante.celular}` : '' }}</span
                >
              </span>
              <span v-if="!p.garantes.length">—</span>
            </dd>
          </dl>
          <p
            v-if="p.observaciones"
            class="rounded-xl bg-slate-50 p-4 text-sm whitespace-pre-line text-slate-600 ring-1 ring-slate-200/70 lg:col-span-2"
          >
            {{ p.observaciones }}
          </p>
        </div>
      </div>
    </div>

    <!-- ─── Modales ─── -->
    <VentanaModal
      v-if="modal === 'aprobar'"
      titulo="Revisar y aprobar préstamo"
      :descripcion="`${p.numero} · ${bsTxt(p.monto)} a ${nombreCompleto(p.cliente)}`"
      ancho="xl"
      @cerrar="modal = ''"
    >
      <div class="space-y-5">
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
            <p class="text-xs text-slate-500">Monto solicitado</p>
            <p class="font-display text-lg font-semibold text-marca-950 tabular-nums">
              {{ bsTxt(p.monto) }}
            </p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
            <p class="text-xs text-slate-500">Plazo</p>
            <p class="font-display text-lg font-semibold text-marca-950">
              {{ p.numeroCuotas }} {{ FRECUENCIAS[p.frecuencia]?.plural }}
            </p>
          </div>
          <div class="rounded-xl bg-marca-50 p-3 ring-1 ring-marca-100">
            <p class="text-xs text-marca-700">Capacidad de pago evaluada</p>
            <p class="font-display text-lg font-semibold text-marca-950 tabular-nums">
              {{ p.evaluacion ? bsTxt(p.evaluacion.capacidadPago) : 'Sin evaluación' }}
            </p>
          </div>
        </div>

        <div>
          <h3 class="titulo-seccion mb-3">Documentos del expediente</h3>
          <RevisionDocumentos :personas="personasRevision" />
        </div>

        <div
          v-if="bloqueadoPorDocumentos"
          class="flex gap-3 rounded-xl bg-rose-50 p-3.5 text-sm text-rose-800 ring-1 ring-rose-200"
          role="alert"
        >
          <TriangleAlert class="mt-0.5 size-5 shrink-0 text-rose-500" />
          <p>
            <strong>No se puede aprobar todavía.</strong> Faltan documentos obligatorios (marcados
            en rojo). Adjúntelos desde la ficha del cliente o la lista de garantes.
          </p>
        </div>
        <div
          v-else-if="expediente && !expediente.completo"
          class="flex gap-3 rounded-xl bg-oro-50 p-3.5 text-sm text-oro-800 ring-1 ring-oro-200/70"
        >
          <TriangleAlert class="mt-0.5 size-5 shrink-0" />
          <p>Faltan documentos obligatorios. Revise antes de aprobar.</p>
        </div>

        <label class="block"
          ><span class="etiqueta">Observaciones (opcional)</span
          ><textarea v-model="f.observaciones" rows="2" class="campo" />
        </label>
        <p v-if="errorModal" class="text-sm text-rose-600">{{ errorModal }}</p>
      </div>
      <template #pie
        ><button type="button" class="btn-secundario" @click="modal = ''">Cancelar</button
        ><button
          class="btn-exito"
          :disabled="procesando || bloqueadoPorDocumentos"
          :title="bloqueadoPorDocumentos ? 'Faltan documentos obligatorios' : undefined"
          @click="aprobar"
        >
          <CircleCheck /> Aprobar préstamo
        </button></template
      >
    </VentanaModal>

    <VentanaModal
      v-if="modal === 'rechazar' || modal === 'anular' || modal === 'anularPago'"
      :titulo="
        modal === 'rechazar'
          ? 'Rechazar solicitud'
          : modal === 'anular'
            ? 'Anular solicitud'
            : `Anular pago ${pagoAnular?.numeroRecibo}`
      "
      ancho="sm"
      :enviar="confirmarMotivo"
      @cerrar="modal = ''"
    >
      <div
        v-if="modal === 'anularPago'"
        class="mb-4 flex items-start gap-2.5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200"
      >
        <TriangleAlert class="mt-0.5 size-4 shrink-0" /> Se revertirá lo aplicado a cada cuota. Solo
        se puede anular el último pago del préstamo.
      </div>
      <label class="block"
        ><span class="etiqueta">Motivo *</span
        ><textarea v-model="f.motivo" rows="3" class="campo" minlength="5" required />
      </label>
      <p v-if="errorModal" class="mt-3 text-sm text-rose-600">{{ errorModal }}</p>
      <template #pie>
        <button type="button" class="btn-secundario" @click="modal = ''">Cancelar</button>
        <button class="btn-peligro" type="submit" :disabled="procesando">Confirmar</button>
      </template>
    </VentanaModal>

    <VentanaModal
      v-if="modal === 'desembolsar'"
      titulo="Registrar desembolso"
      :enviar="desembolsar"
      ancho="sm"
      @cerrar="modal = ''"
    >
      <p class="text-sm text-slate-600">
        Se entregará <strong class="text-slate-900">{{ bsTxt(p.monto) }}</strong> y se generará el
        plan de pagos de {{ p.numeroCuotas }} cuotas.
      </p>
      <div class="mt-4 space-y-4">
        <label class="block"
          ><span class="etiqueta">Fecha de desembolso *</span
          ><input v-model="f.fechaDesembolso" type="date" class="campo" :max="hoyISO()" required
        /></label>
        <label class="block">
          <span class="etiqueta"
            >Fecha de la primera cuota
            <span class="font-normal text-slate-400">(opcional)</span></span
          >
          <input v-model="f.fechaPrimeraCuota" type="date" class="campo" :min="f.fechaDesembolso" />
          <span class="mt-1.5 block text-xs text-slate-500"
            >Si se deja vacía, vence un periodo después del desembolso.</span
          >
        </label>
      </div>
      <p v-if="errorModal" class="mt-3 text-sm text-rose-600">{{ errorModal }}</p>
      <template #pie
        ><button type="button" class="btn-secundario" @click="modal = ''">Cancelar</button
        ><button type="submit" class="btn-primario" :disabled="procesando">
          <Send /> Registrar desembolso
        </button></template
      >
    </VentanaModal>

    <VentanaModal
      v-if="modal === 'pago'"
      :enviar="registrarPago"
      titulo="Registrar pago"
      :descripcion="`${p.numero} · ${nombreCompleto(p.cliente)}`"
      @cerrar="modal = ''"
    >
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="sm:col-span-2">
          <span class="etiqueta">Monto recibido *</span>
          <span class="relative block">
            <span
              class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-medium text-slate-400"
              >Bs</span
            >
            <input
              v-model="f.monto"
              type="number"
              min="0.01"
              step="0.01"
              class="campo h-14 pl-12 text-2xl font-semibold tabular-nums"
              required
            />
          </span>
        </label>
        <label
          ><span class="etiqueta">Fecha *</span
          ><input v-model="f.fechaPago" type="date" class="campo" :max="hoyISO()" required
        /></label>
        <label
          ><span class="etiqueta">Forma de pago</span
          ><select v-model="f.metodo" class="campo">
            <option v-for="(n, k) in METODOS_PAGO" :key="k" :value="k">{{ n }}</option>
          </select></label
        >
        <label
          ><span class="etiqueta">Referencia / N° de transacción</span
          ><input v-model="f.referencia" class="campo"
        /></label>
        <label
          ><span class="etiqueta">Observaciones</span><input v-model="f.obsPago" class="campo"
        /></label>
      </div>
      <div v-if="reparto" class="mt-5 overflow-hidden rounded-xl ring-1 ring-slate-200">
        <div
          class="flex flex-wrap justify-between gap-2 bg-slate-50 px-4 py-2.5 text-xs text-slate-600"
        >
          <span
            >Deuda total:
            <strong class="text-slate-900">{{ bsTxt(reparto.totalPendiente) }}</strong></span
          >
          <span
            >Vencido:
            <strong class="text-slate-900">{{ bsTxt(reparto.totalVencido) }}</strong></span
          >
        </div>
        <table class="tabla text-xs">
          <thead>
            <tr>
              <th>Cuota</th>
              <th class="num">Mora</th>
              <th class="num">Interés</th>
              <th class="num">Costos</th>
              <th class="num">Capital</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in reparto.detalle" :key="d.numero">
              <td class="font-medium">N° {{ d.numero }}</td>
              <td class="num">{{ bs(d.mora) }}</td>
              <td class="num">{{ bs(d.interes) }}</td>
              <td class="num">{{ bs(d.costo) }}</td>
              <td class="num">{{ bs(d.capital) }}</td>
              <td class="text-right">
                <span
                  v-if="d.cancelada"
                  class="inline-flex items-center gap-1 font-medium text-emerald-700"
                  ><CircleCheck class="size-3.5" /> Cancelada</span
                >
                <span v-else class="text-amber-700">Parcial</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="errorModal" class="mt-3 text-sm text-rose-600">{{ errorModal }}</p>
      <template #pie>
        <button type="button" class="btn-secundario" @click="modal = ''">Cancelar</button>
        <button type="submit" class="btn-exito" :disabled="procesando || !reparto">
          <Printer /> Registrar e imprimir recibo
        </button>
      </template>
    </VentanaModal>

    <VentanaModal
      v-if="modal === 'reprogramar'"
      titulo="Reprogramar préstamo"
      :enviar="reprogramar"
      @cerrar="modal = ''"
    >
      <p class="mb-4 text-sm text-slate-600">
        Las cuotas con saldo pasan a "reprogramadas" y se genera un nuevo plan sobre el capital
        pendiente (<strong class="text-slate-900">{{ bsTxt(p.resumen?.capitalPendiente) }}</strong
        >). Lo ya pagado se conserva.
      </p>
      <div class="grid gap-4 sm:grid-cols-2">
        <label
          ><span class="etiqueta">Nuevo número de cuotas *</span
          ><input v-model="f.numeroCuotas" type="number" min="1" class="campo" required
        /></label>
        <label
          ><span class="etiqueta">Frecuencia</span
          ><select v-model="f.frecuencia" class="campo">
            <option v-for="(x, k) in FRECUENCIAS" :key="k" :value="k">{{ x.nombre }}</option>
          </select></label
        >
        <label
          ><span class="etiqueta">Tipo de cuota</span
          ><select v-model="f.sistema" class="campo">
            <option v-for="(n, k) in SISTEMAS" :key="k" :value="k">{{ n }}</option>
          </select></label
        >
        <label
          ><span class="etiqueta">TEM (%)</span
          ><input v-model="f.tasaPct" type="number" min="0" step="0.0001" class="campo"
        /></label>
        <label class="sm:col-span-2"
          ><span class="etiqueta"
            >Primera cuota <span class="font-normal text-slate-400">(opcional)</span></span
          ><input v-model="f.primeraReprog" type="date" class="campo"
        /></label>
        <label
          class="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 text-sm ring-1 ring-slate-200/70 sm:col-span-2"
        >
          <input
            v-model="f.capitalizar"
            type="checkbox"
            class="mt-0.5 size-4 rounded accent-marca-600"
          />
          <span
            >Sumar al nuevo capital el interés, costos y mora vencidos
            <span class="text-slate-500"
              >({{ bsTxt(p.resumen?.totalVencido) }} vencido en total)</span
            ></span
          >
        </label>
        <label class="sm:col-span-2"
          ><span class="etiqueta">Motivo *</span
          ><textarea v-model="f.motivo" rows="2" class="campo" minlength="5" required />
        </label>
      </div>
      <p v-if="errorModal" class="mt-3 text-sm text-rose-600">{{ errorModal }}</p>
      <template #pie>
        <button type="button" class="btn-secundario" @click="modal = ''">Cancelar</button>
        <button class="btn-primario" type="submit" :disabled="procesando">
          <RefreshCcw /> Reprogramar
        </button>
      </template>
    </VentanaModal>

    <VentanaModal
      v-if="modal === 'gestion'"
      :enviar="gestion"
      titulo="Registrar gestión de cobranza"
      :descripcion="`Categoría ${CATEGORIAS[p.resumen?.categoria ?? 'VIGENTE']} · ${p.resumen?.diasAtrasoMaximo ?? 0} días de atraso`"
      @cerrar="modal = ''"
    >
      <div class="grid gap-4 sm:grid-cols-2">
        <label
          ><span class="etiqueta">Tipo *</span
          ><select v-model="f.tipo" class="campo">
            <option v-for="(n, k) in TIPOS_GESTION" :key="k" :value="k">{{ n }}</option>
          </select></label
        >
        <label
          ><span class="etiqueta">Resultado *</span
          ><select v-model="f.resultado" class="campo">
            <option v-for="(n, k) in RESULTADOS_GESTION" :key="k" :value="k">{{ n }}</option>
          </select></label
        >
        <template v-if="f.resultado === 'PROMESA_PAGO' || f.tipo === 'ACUERDO_PAGO'">
          <label
            ><span class="etiqueta">Fecha de compromiso *</span
            ><input v-model="f.fechaCompromiso" type="date" class="campo" :min="hoyISO()"
          /></label>
          <label
            ><span class="etiqueta">Monto comprometido (Bs)</span
            ><input v-model="f.montoCompromiso" type="number" min="0" step="0.01" class="campo"
          /></label>
        </template>
        <label class="sm:col-span-2"
          ><span class="etiqueta">Observaciones</span
          ><textarea v-model="f.obsGestion" rows="3" class="campo" />
        </label>
      </div>
      <p v-if="errorModal" class="mt-3 text-sm text-rose-600">{{ errorModal }}</p>
      <template #pie
        ><button type="button" class="btn-secundario" @click="modal = ''">Cancelar</button
        ><button type="submit" class="btn-primario" :disabled="procesando">
          Guardar gestión
        </button></template
      >
    </VentanaModal>
  </div>

  <div v-else class="space-y-6">
    <div class="h-10 w-72 animate-pulse rounded-lg bg-slate-200" />
    <div class="grid gap-4 sm:grid-cols-4">
      <div v-for="i in 4" :key="i" class="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
    </div>
    <div class="h-96 animate-pulse rounded-2xl bg-slate-200/70" />
  </div>
</template>

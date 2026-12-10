<script setup lang="ts">
import {
  Briefcase,
  Calculator,
  ClipboardCheck,
  Expediente,
  FilePlus2,
  FileText,
  MapPin,
  Pencil,
  Phone,
  Power,
  UserRound,
} from '@/iconos'
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { http, mensajeError } from '@/api/http'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import ExpedienteDocumentos from '@/components/ExpedienteDocumentos.vue'
import FormularioPersona from '@/components/FormularioPersona.vue'
import InsigniaEstado from '@/components/InsigniaEstado.vue'
import MapaUbicaciones from '@/components/MapaUbicaciones.vue'
import VentanaModal from '@/components/VentanaModal.vue'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'
import type { ResumenExpediente } from '@/util/documentos'
import { aPunto, type Lugar } from '@/util/mapa'
import { bs, bsTxt, fecha, fechaHora, FRECUENCIAS, nombreCompleto } from '@/util/formato'

const props = defineProps<{ id: string }>()
const sesion = useSesion()
const avisos = useAvisos()
const router = useRouter()
const route = useRoute()

interface Evaluacion {
  id: number
  fecha: string
  ventasMensuales: string
  costoVentas: string
  gastosOperativos: string
  gastosFamiliares: string
  otrosIngresos: string
  otrasDeudas: string
  saldoDisponible: string
  capacidadPago: string
  observaciones: string | null
  evaluadoPor: { nombres: string; apellidos: string }
}
interface Cliente extends Record<string, unknown> {
  id: number
  ci: string
  complemento: string
  expedido: string | null
  nombres: string
  apellidoPaterno: string | null
  apellidoMaterno: string | null
  fechaNacimiento: string
  celular: string | null
  telefono: string | null
  email: string | null
  direccion: string | null
  zona: string | null
  actividadEconomica: string | null
  direccionNegocio: string | null
  referencia: string | null
  observaciones: string | null
  latitud: string | null
  longitud: string | null
  latitudNegocio: string | null
  longitudNegocio: string | null
  activo: boolean
  creadoEn: string
  registradoPor: { nombres: string; apellidos: string } | null
  prestamos: {
    id: number
    numero: string
    monto: string
    estado: string
    saldoCapital: string
    frecuencia: string
    numeroCuotas: number
    fechaDesembolso: string | null
    producto: { nombre: string }
  }[]
  evaluaciones: Evaluacion[]
}

const c = ref<Cliente | null>(null)
const editar = ref(false)
const evaluar = ref(false)
const ev = reactive({
  ventasMensuales: '',
  costoVentas: '',
  gastosOperativos: '',
  gastosFamiliares: '',
  otrosIngresos: '',
  otrasDeudas: '',
  observaciones: '',
})
const errorEv = ref('')
const expediente = ref<ResumenExpediente | null>(null)

function irAlExpediente() {
  document.getElementById('expediente')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function cargar() {
  try {
    const primeraVez = !c.value
    c.value = (await http.get<Cliente>(`/clientes/${props.id}`)).data
    // Llegada desde un préstamo con el enlace al expediente
    if (primeraVez && route.hash === '#expediente') nextTick(irAlExpediente)
  } catch (e) {
    avisos.error(e)
  }
}
onMounted(cargar)

const iniciales = computed(() =>
  `${c.value?.nombres[0] ?? ''}${c.value?.apellidoPaterno?.[0] ?? ''}`.toUpperCase(),
)
/** Domicilio y negocio marcados en el mapa. */
const lugares = computed<Lugar[]>(() => {
  if (!c.value) return []
  const l: Lugar[] = []
  const casa = aPunto(c.value.latitud, c.value.longitud)
  const negocio = aPunto(c.value.latitudNegocio, c.value.longitudNegocio)
  if (casa)
    l.push({ clave: 'casa', nombre: 'Domicilio', direccion: c.value.direccion, punto: casa })
  if (negocio)
    l.push({
      clave: 'negocio',
      nombre: 'Negocio',
      direccion: c.value.direccionNegocio,
      punto: negocio,
    })
  return l
})
const ultimaCapacidad = computed(() => c.value?.evaluaciones[0]?.capacidadPago)
const saldoTotal = computed(
  () =>
    c.value?.prestamos
      .filter((p) => ['VIGENTE', 'REPROGRAMADO'].includes(p.estado))
      .reduce((a, p) => a + Number(p.saldoCapital), 0) ?? 0,
)

const previa = computed(() => {
  const n = (k: keyof typeof ev) => Number(ev[k] || 0)
  const saldo =
    n('ventasMensuales') -
    n('costoVentas') -
    n('gastosOperativos') -
    n('gastosFamiliares') +
    n('otrosIngresos') -
    n('otrasDeudas')
  return { saldo, capacidad: Math.max(0, saldo * 0.8) }
})

async function guardarEvaluacion() {
  errorEv.value = ''
  try {
    const cuerpo = Object.fromEntries(
      Object.entries(ev)
        .filter(([, v]) => v !== '')
        .map(([k, v]) => [k, k === 'observaciones' ? v : Number(v)]),
    )
    await http.post(`/clientes/${props.id}/evaluaciones`, cuerpo)
    evaluar.value = false
    Object.keys(ev).forEach((k) => (ev[k as keyof typeof ev] = ''))
    avisos.exito('Evaluación registrada')
    cargar()
  } catch (e) {
    errorEv.value = mensajeError(e)
  }
}

function alEditar() {
  editar.value = false
  avisos.exito('Datos actualizados')
  cargar()
}

async function cambiarActivo() {
  if (!c.value) return
  try {
    await http.patch(`/clientes/${c.value.id}`, { activo: !c.value.activo })
    avisos.exito(c.value.activo ? 'Cliente desactivado' : 'Cliente activado')
    cargar()
  } catch (e) {
    avisos.error(e)
  }
}
</script>

<template>
  <div v-if="c" class="space-y-6">
    <EncabezadoPagina
      :titulo="nombreCompleto(c)"
      :volver="{ a: { name: 'clientes' }, texto: 'Clientes' }"
    >
      <template #insignia>
        <span
          v-if="!c.activo"
          class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200"
          >Inactivo</span
        >
      </template>
      <template #descripcion
        >C.I. {{ c.ci }}{{ c.complemento ? `-${c.complemento}` : '' }} {{ c.expedido }} · cliente
        desde {{ fecha(c.creadoEn) }}</template
      >
      <template v-if="sesion.tiene('clientes.gestionar')">
        <button class="btn-secundario" @click="editar = true"><Pencil /> Editar</button>
        <button
          class="btn-fantasma"
          :title="c.activo ? 'Desactivar' : 'Activar'"
          @click="cambiarActivo"
        >
          <Power /> {{ c.activo ? 'Desactivar' : 'Activar' }}
        </button>
      </template>
      <button
        v-if="sesion.tiene('evaluaciones.gestionar')"
        class="btn-secundario"
        @click="evaluar = true"
      >
        <Calculator /> Evaluar capacidad
      </button>
      <RouterLink
        v-if="sesion.tiene('prestamos.crear') && c.activo"
        :to="{ name: 'prestamo-nuevo', query: { cliente: c.id } }"
        class="btn-primario"
        ><FilePlus2 /> Nuevo préstamo</RouterLink
      >
    </EncabezadoPagina>

    <div class="grid gap-6 lg:grid-cols-3">
      <!-- Ficha -->
      <div class="tarjeta space-y-5 self-start">
        <div class="flex items-center gap-4">
          <span
            class="grid size-14 place-items-center rounded-2xl bg-marca-800 text-lg font-semibold text-oro-200 ring-4 ring-oro-100 font-display"
            >{{ iniciales }}</span
          >
          <div>
            <p class="text-sm text-slate-500">Saldo en préstamos activos</p>
            <p class="text-xl font-semibold tabular-nums">{{ bsTxt(saldoTotal) }}</p>
          </div>
        </div>
        <div v-if="ultimaCapacidad" class="rounded-xl bg-marca-50 p-3.5 ring-1 ring-marca-100">
          <p class="text-xs font-medium text-marca-700">Capacidad de pago (última evaluación)</p>
          <p class="text-lg font-semibold text-marca-900 tabular-nums">
            {{ bsTxt(ultimaCapacidad) }}
          </p>
        </div>
        <button
          v-if="expediente"
          class="flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 transition"
          :class="
            expediente.completo
              ? 'bg-emerald-50 ring-emerald-100 hover:bg-emerald-100/60'
              : 'bg-oro-50 ring-oro-100 hover:bg-oro-100/60'
          "
          @click="irAlExpediente"
        >
          <Expediente
            class="size-5 shrink-0"
            :class="expediente.completo ? 'text-emerald-600' : 'text-oro-600'"
          />
          <span class="min-w-0 flex-1">
            <span class="block text-xs font-medium text-slate-600">Expediente documental</span>
            <span
              class="block text-sm font-semibold"
              :class="expediente.completo ? 'text-emerald-800' : 'text-oro-700'"
              >{{
                expediente.completo
                  ? 'Completo'
                  : `${expediente.cumplidos} de ${expediente.obligatorios} requisitos`
              }}</span
            >
          </span>
        </button>
        <ul class="space-y-3.5 text-sm">
          <li class="flex gap-3">
            <UserRound class="mt-0.5 size-4 shrink-0 text-slate-400" /><span
              >Nació el {{ fecha(c.fechaNacimiento) }}</span
            >
          </li>
          <li class="flex gap-3">
            <Phone class="mt-0.5 size-4 shrink-0 text-slate-400" /><span
              >{{ c.celular ?? 'Sin celular'
              }}<template v-if="c.telefono"> · {{ c.telefono }}</template
              ><span v-if="c.email" class="block text-slate-500">{{ c.email }}</span></span
            >
          </li>
          <li class="flex gap-3">
            <MapPin class="mt-0.5 size-4 shrink-0 text-slate-400" /><span
              >{{ c.direccion ?? 'Sin dirección'
              }}<span v-if="c.zona" class="text-slate-500"> · {{ c.zona }}</span></span
            >
          </li>
          <li class="flex gap-3">
            <Briefcase class="mt-0.5 size-4 shrink-0 text-slate-400" /><span
              >{{ c.actividadEconomica ?? 'Actividad no registrada'
              }}<span v-if="c.direccionNegocio" class="block text-slate-500">{{
                c.direccionNegocio
              }}</span></span
            >
          </li>
        </ul>
        <MapaUbicaciones v-if="lugares.length" :lugares="lugares" />
        <button
          v-else-if="sesion.tiene('clientes.gestionar')"
          class="flex w-full items-center gap-3 rounded-xl border border-dashed border-slate-300 p-3 text-left text-sm text-slate-500 transition hover:border-oro-400 hover:bg-oro-50/60 hover:text-marca-800"
          @click="editar = true"
        >
          <MapPin class="size-5 shrink-0 text-oro-500" />
          Marque el domicilio y el negocio en el mapa satelital
        </button>
        <div
          v-if="c.referencia || c.observaciones"
          class="space-y-2 border-t border-slate-100 pt-4 text-sm"
        >
          <p v-if="c.referencia">
            <span class="text-slate-500">Referencia:</span> {{ c.referencia }}
          </p>
          <p v-if="c.observaciones" class="text-slate-600">{{ c.observaciones }}</p>
        </div>
        <p class="border-t border-slate-100 pt-4 text-xs text-slate-400">
          Registrado el {{ fechaHora(c.creadoEn)
          }}<template v-if="c.registradoPor">
            por {{ c.registradoPor.nombres }} {{ c.registradoPor.apellidos }}</template
          >
        </p>
      </div>

      <div class="space-y-6 lg:col-span-2">
        <div class="tarjeta">
          <h2 class="titulo-seccion pb-4">Préstamos</h2>
          <div class="contenedor-tabla -mb-5">
            <table v-if="c.prestamos.length" class="tabla">
              <thead>
                <tr>
                  <th>N° Crédito</th>
                  <th>Producto</th>
                  <th class="num">Monto</th>
                  <th>Plazo</th>
                  <th class="num">Saldo</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="p in c.prestamos"
                  :key="p.id"
                  class="cursor-pointer"
                  @click="router.push({ name: 'prestamo', params: { id: p.id } })"
                >
                  <td>
                    <RouterLink
                      :to="{ name: 'prestamo', params: { id: p.id } }"
                      class="enlace"
                      @click.stop
                      >{{ p.numero }}</RouterLink
                    >
                  </td>
                  <td class="text-slate-500">{{ p.producto.nombre }}</td>
                  <td class="num">{{ bs(p.monto) }}</td>
                  <td class="whitespace-nowrap text-slate-500">
                    {{ p.numeroCuotas }} {{ FRECUENCIAS[p.frecuencia]?.plural }}
                  </td>
                  <td class="num font-semibold">{{ bs(p.saldoCapital) }}</td>
                  <td><InsigniaEstado :valor="p.estado" /></td>
                </tr>
              </tbody>
            </table>
            <EstadoVacio v-else :icono="FileText" texto="Este cliente todavía no tiene préstamos" />
          </div>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion pb-4">Evaluaciones de capacidad de pago</h2>
          <div class="contenedor-tabla -mb-5">
            <table v-if="c.evaluaciones.length" class="tabla">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th class="num">Ventas</th>
                  <th class="num">Costos y gastos</th>
                  <th class="num">Saldo disponible</th>
                  <th class="num">Capacidad</th>
                  <th>Evaluó</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="e in c.evaluaciones" :key="e.id">
                  <td class="whitespace-nowrap text-slate-500">{{ fechaHora(e.fecha) }}</td>
                  <td class="num">{{ bs(e.ventasMensuales) }}</td>
                  <td class="num">
                    {{
                      bs(
                        Number(e.costoVentas) +
                          Number(e.gastosOperativos) +
                          Number(e.gastosFamiliares) +
                          Number(e.otrasDeudas),
                      )
                    }}
                  </td>
                  <td class="num">{{ bs(e.saldoDisponible) }}</td>
                  <td class="num font-semibold text-marca-700">{{ bs(e.capacidadPago) }}</td>
                  <td class="whitespace-nowrap text-slate-500">{{ e.evaluadoPor.nombres }}</td>
                </tr>
              </tbody>
            </table>
            <EstadoVacio
              v-else
              :icono="ClipboardCheck"
              texto="Sin evaluaciones"
              detalle="Evalúe la capacidad de pago antes de otorgar un préstamo."
            />
          </div>
        </div>
      </div>
    </div>

    <ExpedienteDocumentos
      id="expediente"
      class="scroll-mt-24"
      persona="clientes"
      :id-persona="c.id"
      @actualizado="expediente = $event"
    />

    <VentanaModal v-if="editar" titulo="Editar cliente" ancho="lg" @cerrar="editar = false">
      <FormularioPersona
        tipo="cliente"
        :inicial="c"
        @guardado="alEditar"
        @cancelar="editar = false"
      />
    </VentanaModal>

    <VentanaModal
      v-if="evaluar"
      titulo="Evaluación socioeconómica"
      descripcion="Montos mensuales del negocio y del hogar."
      @cerrar="evaluar = false"
    >
      <form v-validar id="form-evaluacion" @submit.prevent="guardarEvaluacion">
        <p
          v-if="errorEv"
          class="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200"
        >
          {{ errorEv }}
        </p>
        <div class="grid gap-4 sm:grid-cols-2">
          <label
            ><span class="etiqueta">Ventas mensuales (Bs) *</span
            ><input
              v-model="ev.ventasMensuales"
              type="number"
              min="0"
              step="0.01"
              class="campo"
              required
          /></label>
          <label
            ><span class="etiqueta">Costo de ventas (Bs) *</span
            ><input
              v-model="ev.costoVentas"
              type="number"
              min="0"
              step="0.01"
              class="campo"
              required
          /></label>
          <label
            ><span class="etiqueta">Gastos operativos (Bs) *</span
            ><input
              v-model="ev.gastosOperativos"
              type="number"
              min="0"
              step="0.01"
              class="campo"
              required
          /></label>
          <label
            ><span class="etiqueta">Gastos familiares (Bs) *</span
            ><input
              v-model="ev.gastosFamiliares"
              type="number"
              min="0"
              step="0.01"
              class="campo"
              required
          /></label>
          <label
            ><span class="etiqueta">Otros ingresos (Bs)</span
            ><input v-model="ev.otrosIngresos" type="number" min="0" step="0.01" class="campo"
          /></label>
          <label
            ><span class="etiqueta">Cuotas de otras deudas (Bs)</span
            ><input v-model="ev.otrasDeudas" type="number" min="0" step="0.01" class="campo"
          /></label>
          <label class="sm:col-span-2"
            ><span class="etiqueta">Observaciones</span
            ><textarea v-model="ev.observaciones" rows="2" class="campo" />
          </label>
        </div>
        <div class="mt-5 grid grid-cols-2 gap-3">
          <div class="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <p class="text-xs text-slate-500">Saldo disponible</p>
            <p class="text-lg font-semibold tabular-nums">{{ bsTxt(previa.saldo) }}</p>
          </div>
          <div class="rounded-xl bg-marca-50 p-3.5 ring-1 ring-marca-100">
            <p class="text-xs text-marca-700">Capacidad de pago (−20 %)</p>
            <p class="text-lg font-semibold text-marca-900 tabular-nums">
              {{ bsTxt(previa.capacidad) }}
            </p>
          </div>
        </div>
      </form>
      <template #pie>
        <button type="button" class="btn-secundario" @click="evaluar = false">Cancelar</button>
        <button class="btn-primario" form="form-evaluacion">Guardar evaluación</button>
      </template>
    </VentanaModal>
  </div>
</template>

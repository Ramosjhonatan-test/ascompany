<script setup lang="ts">
import {
  ArrowRight,
  Calculator,
  CircleAlert,
  LoaderCircle,
  Plus,
  Send,
  TriangleAlert,
  UserRound,
  X,
} from '@/iconos'
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { http, mensajeError } from '@/api/http'
import BuscadorPersona from '@/components/BuscadorPersona.vue'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import FormularioCondiciones from '@/components/FormularioCondiciones.vue'
import FormularioPersona from '@/components/FormularioPersona.vue'
import TablaPlanPagos from '@/components/TablaPlanPagos.vue'
import VentanaModal from '@/components/VentanaModal.vue'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'
import { aCuerpo, condicionesVacias, type Persona, type Simulacion } from '@/util/condiciones'
import { bs, bsTxt, fechaHora, nombreCompleto, porcentaje } from '@/util/formato'

interface Producto {
  id: number
  codigo: string
  nombre: string
  activo: boolean
  montoMinimo: string | null
  montoMaximo: string | null
  plazoMinimo: number | null
  plazoMaximo: number | null
  tasaMensualDefecto: string | null
  sistemaDefecto: string
}
interface Evaluacion {
  id: number
  fecha: string
  capacidadPago: string
  saldoDisponible: string
}

const ruta = useRoute()
const router = useRouter()
const avisos = useAvisos()
const sesion = useSesion()

const cliente = ref<Persona | null>(null)
const evaluaciones = ref<Evaluacion[]>([])
const evaluacionId = ref<number | ''>('')
const productos = ref<Producto[]>([])
const productoId = ref<number | ''>('')
const asesores = ref<{ id: number; nombres: string; apellidos: string }[]>([])
const asesorId = ref<number | ''>('')
const garantes = ref<(Persona & { relacion: string })[]>([])
const condiciones = ref(condicionesVacias())
const destino = ref('')
const observaciones = ref('')
const plan = ref<Simulacion | null>(null)
const error = ref('')
const guardando = ref(false)
const calculando = ref(false)
const nuevoGarante = ref(false)

const producto = computed(() => productos.value.find((p) => p.id === productoId.value))
const evaluacion = computed(() => evaluaciones.value.find((e) => e.id === evaluacionId.value))

onMounted(async () => {
  const [p, a] = await Promise.all([
    http.get<Producto[]>('/configuracion/productos'),
    http.get('/usuarios/asesores'),
  ])
  productos.value = p.data.filter((x) => x.activo)
  asesores.value = a.data
  if (ruta.query.cliente) {
    const c = await http.get(`/clientes/${ruta.query.cliente}`)
    elegirCliente(c.data)
  }
})

async function elegirCliente(c: Persona) {
  cliente.value = c
  const d = await http.get<{ evaluaciones: Evaluacion[] }>(`/clientes/${c.id}`)
  evaluaciones.value = d.data.evaluaciones
  evaluacionId.value = d.data.evaluaciones[0]?.id ?? ''
}

function quitarCliente() {
  cliente.value = null
  evaluaciones.value = []
  evaluacionId.value = ''
}

// Al elegir un producto se proponen su tasa y tipo de cuota
watch(producto, (p) => {
  if (!p) return
  if (p.tasaMensualDefecto)
    condiciones.value.tasaMensualPct = String(Number(p.tasaMensualDefecto) * 100)
  condiciones.value.sistema = p.sistemaDefecto
})

watch(condiciones, () => (plan.value = null), { deep: true })

function agregarGarante(g: Persona) {
  if (g.ci === cliente.value?.ci) return avisos.error('El cliente no puede ser su propio garante')
  if (garantes.value.some((x) => x.id === g.id)) return
  garantes.value.push({ ...g, relacion: '' })
}

function garanteCreado(g: { id: number } & Record<string, unknown>) {
  agregarGarante(g as unknown as Persona)
  nuevoGarante.value = false
}

async function calcular() {
  error.value = ''
  calculando.value = true
  try {
    plan.value = (
      await http.post<Simulacion>('/prestamos/simular', {
        ...aCuerpo(condiciones.value),
        evaluacionId: evaluacionId.value || undefined,
      })
    ).data
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    calculando.value = false
  }
}

async function registrar() {
  error.value = ''
  if (!cliente.value) return (error.value = 'Elija un cliente')
  if (!productoId.value) return (error.value = 'Elija un producto')
  guardando.value = true
  try {
    const r = await http.post('/prestamos', {
      ...aCuerpo(condiciones.value),
      clienteId: cliente.value.id,
      productoId: productoId.value,
      evaluacionId: evaluacionId.value || undefined,
      asesorId: asesorId.value || undefined,
      garantes: garantes.value.map((g) => ({ garanteId: g.id, relacion: g.relacion || undefined })),
      destino: destino.value || undefined,
      observaciones: observaciones.value || undefined,
    })
    for (const a of r.data.advertencias ?? []) avisos.info(a)
    avisos.exito(`Solicitud ${r.data.numero} registrada`)
    router.push({ name: 'prestamo', params: { id: r.data.id } })
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <form v-validar class="space-y-6" @submit.prevent="registrar">
    <EncabezadoPagina
      titulo="Nueva solicitud de préstamo"
      descripcion="Complete los datos y calcule el plan de pagos antes de registrar."
      :volver="{ a: { name: 'prestamos' }, texto: 'Préstamos' }"
    />

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Cliente -->
      <section class="tarjeta space-y-4">
        <div class="flex items-center gap-3">
          <span
            class="grid size-7 place-items-center rounded-full bg-marca-600 text-xs font-semibold text-white"
            >1</span
          >
          <h2 class="titulo-seccion">Cliente</h2>
        </div>
        <div
          v-if="cliente"
          class="flex items-center gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70"
        >
          <span class="grid size-10 place-items-center rounded-full bg-marca-100 text-marca-700"
            ><UserRound class="size-5"
          /></span>
          <div class="flex-1">
            <p class="font-medium text-slate-900">{{ nombreCompleto(cliente) }}</p>
            <p class="text-xs text-slate-500">C.I. {{ cliente.ci }}</p>
          </div>
          <button type="button" class="btn-fantasma btn-chico" @click="quitarCliente">
            Cambiar
          </button>
        </div>
        <BuscadorPersona
          v-else
          tipo="clientes"
          placeholder="Buscar cliente por C.I. o nombre…"
          @elegir="elegirCliente"
        />
        <label v-if="cliente" class="block">
          <span class="etiqueta">Evaluación de capacidad de pago</span>
          <select v-model="evaluacionId" class="campo">
            <option value="">Sin evaluación</option>
            <option v-for="e in evaluaciones" :key="e.id" :value="e.id">
              {{ fechaHora(e.fecha) }} — capacidad Bs {{ bs(e.capacidadPago) }}
            </option>
          </select>
          <RouterLink
            v-if="!evaluaciones.length"
            :to="{ name: 'cliente', params: { id: cliente.id } }"
            class="enlace mt-2 inline-flex items-center gap-1 text-xs"
          >
            Registrar una evaluación en la ficha del cliente <ArrowRight class="size-3.5" />
          </RouterLink>
        </label>
      </section>

      <!-- Producto y garantes -->
      <section class="tarjeta space-y-4">
        <div class="flex items-center gap-3">
          <span
            class="grid size-7 place-items-center rounded-full bg-marca-600 text-xs font-semibold text-white"
            >2</span
          >
          <h2 class="titulo-seccion">Producto y garantes</h2>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <label>
            <span class="etiqueta">Producto *</span>
            <select v-model="productoId" class="campo" required>
              <option value="" disabled>Elegir…</option>
              <option v-for="p in productos" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
            <span
              v-if="producto && (producto.montoMinimo || producto.montoMaximo)"
              class="mt-1.5 block text-xs text-slate-500"
            >
              Monto: {{ bs(producto.montoMinimo ?? 0) }} a
              {{ producto.montoMaximo ? bs(producto.montoMaximo) : 'sin límite' }}
            </span>
          </label>
          <label>
            <span class="etiqueta">Asesor(a)</span>
            <select v-model="asesorId" class="campo">
              <option value="">Yo ({{ sesion.usuario?.nombreCompleto }})</option>
              <option v-for="a in asesores" :key="a.id" :value="a.id">
                {{ a.nombres }} {{ a.apellidos }}
              </option>
            </select>
          </label>
        </div>
        <div>
          <span class="etiqueta">Garantes</span>
          <div class="flex gap-2">
            <BuscadorPersona
              class="flex-1"
              tipo="garantes"
              placeholder="Buscar garante por C.I. o nombre…"
              @elegir="agregarGarante"
            />
            <button
              v-if="sesion.tiene('clientes.gestionar')"
              type="button"
              class="btn-secundario"
              @click="nuevoGarante = true"
            >
              <Plus /> Nuevo
            </button>
          </div>
          <ul v-if="garantes.length" class="mt-3 space-y-2">
            <li
              v-for="(g, i) in garantes"
              :key="g.id"
              class="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5 pl-3.5 text-sm ring-1 ring-slate-200/70"
            >
              <span class="flex-1"
                ><span class="font-medium">{{ nombreCompleto(g) }}</span>
                <span class="text-slate-500">· C.I. {{ g.ci }}</span></span
              >
              <input
                v-model="g.relacion"
                class="campo h-8 max-w-40 text-xs"
                placeholder="Relación (ej. hermano)"
              />
              <button
                type="button"
                class="btn-icono size-8"
                aria-label="Quitar"
                @click="garantes.splice(i, 1)"
              >
                <X class="size-4" />
              </button>
            </li>
          </ul>
        </div>
      </section>
    </div>

    <!-- Condiciones -->
    <section class="tarjeta space-y-5">
      <div class="flex items-center gap-3">
        <span
          class="grid size-7 place-items-center rounded-full bg-marca-600 text-xs font-semibold text-white"
          >3</span
        >
        <h2 class="titulo-seccion">Condiciones del crédito</h2>
      </div>
      <FormularioCondiciones v-model="condiciones" />
      <div class="grid gap-4 sm:grid-cols-2">
        <label
          ><span class="etiqueta">Destino del crédito</span
          ><input v-model="destino" class="campo" placeholder="Ej.: compra de mercadería"
        /></label>
        <label
          ><span class="etiqueta">Observaciones</span><input v-model="observaciones" class="campo"
        /></label>
      </div>
      <div class="flex justify-end">
        <button type="button" class="btn-secundario" :disabled="calculando" @click="calcular">
          <LoaderCircle v-if="calculando" class="animate-spin" /><Calculator v-else /> Calcular plan
          de pagos
        </button>
      </div>

      <div v-if="plan" class="space-y-4 border-t border-slate-100 pt-5">
        <div
          v-for="a in plan.advertencias"
          :key="a"
          class="flex items-start gap-2.5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200"
        >
          <TriangleAlert class="mt-0.5 size-4 shrink-0" /> {{ a }}
        </div>
        <div class="grid gap-3 sm:grid-cols-5">
          <div class="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <p class="text-xs text-slate-500">Primera cuota</p>
            <p class="text-lg font-semibold tabular-nums">{{ bsTxt(plan.cuotas[0]?.total) }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <p class="text-xs text-slate-500">Tasa por periodo</p>
            <p class="text-lg font-semibold tabular-nums">{{ porcentaje(plan.tasaPeriodo, 4) }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <p class="text-xs text-slate-500">Total interés</p>
            <p class="text-lg font-semibold tabular-nums">{{ bsTxt(plan.totalInteres) }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <p class="text-xs text-slate-500">Total costos</p>
            <p class="text-lg font-semibold tabular-nums">{{ bsTxt(plan.totalCostos) }}</p>
          </div>
          <div class="rounded-xl bg-marca-600 p-3.5 text-white shadow-sm shadow-marca-600/25">
            <p class="text-xs text-marca-100">Total a pagar</p>
            <p class="text-lg font-semibold tabular-nums">{{ bsTxt(plan.totalPagar) }}</p>
          </div>
        </div>
        <p class="text-xs text-slate-500">
          <template v-if="evaluacion"
            >Capacidad de pago del cliente: <strong>{{ bsTxt(evaluacion.capacidadPago) }}</strong
            >.
          </template>
          Plan provisional: las fechas definitivas se calculan al registrar el desembolso.
        </p>
        <TablaPlanPagos :cuotas="plan.cuotas" />
      </div>
    </section>

    <div
      v-if="error"
      class="flex items-start gap-2.5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200"
      role="alert"
    >
      <CircleAlert class="mt-0.5 size-4 shrink-0" /> {{ error }}
    </div>
    <div class="flex justify-end gap-2">
      <RouterLink :to="{ name: 'prestamos' }" class="btn-secundario">Cancelar</RouterLink>
      <button class="btn-primario" :disabled="guardando">
        <LoaderCircle v-if="guardando" class="animate-spin" /><Send v-else /> Registrar solicitud
      </button>
    </div>

    <VentanaModal
      v-if="nuevoGarante"
      titulo="Nuevo garante"
      ancho="lg"
      @cerrar="nuevoGarante = false"
    >
      <FormularioPersona
        tipo="garante"
        @guardado="garanteCreado"
        @cancelar="nuevoGarante = false"
      />
    </VentanaModal>
  </form>
</template>

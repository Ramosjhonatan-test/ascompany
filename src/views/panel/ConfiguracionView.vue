<script setup lang="ts">
import {
  CalendarDays,
  Package,
  Pencil,
  Percent,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
} from '@/iconos'
import { onMounted, reactive, ref } from 'vue'
import { http, mensajeError } from '@/api/http'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import PestanasNav from '@/components/PestanasNav.vue'
import VentanaModal from '@/components/VentanaModal.vue'
import { useAvisos } from '@/stores/avisos'
import { bs, fecha, porcentaje, SISTEMAS } from '@/util/formato'

interface Producto {
  id: number
  codigo: string
  nombre: string
  descripcion: string | null
  montoMinimo: string | null
  montoMaximo: string | null
  plazoMinimo: number | null
  plazoMaximo: number | null
  tasaMensualDefecto: string | null
  sistemaDefecto: string
  activo: boolean
}
interface Tramo {
  diasDesde: number
  diasHasta: number | null
  tasaAnual: string
}
interface Feriado {
  id: number
  fecha: string
  descripcion: string
}
interface Parametro {
  clave: string
  valor: string
  descripcion: string | null
}

const avisos = useAvisos()
const pestana = ref<'productos' | 'mora' | 'feriados' | 'parametros'>('productos')
const pestanas = [
  { valor: 'productos' as const, texto: 'Productos', icono: Package },
  { valor: 'mora' as const, texto: 'Mora y cartera', icono: Percent },
  { valor: 'feriados' as const, texto: 'Feriados', icono: CalendarDays },
  { valor: 'parametros' as const, texto: 'Parámetros', icono: SlidersHorizontal },
]
const productos = ref<Producto[]>([])
const tramos = ref<{ diasDesde: string; diasHasta: string; tasaPct: string }[]>([])
const categorias = ref<
  { codigo: string; nombre: string; diasDesde: number; diasHasta: number | null }[]
>([])
const feriados = ref<Feriado[]>([])
const anio = ref(new Date().getFullYear())
const parametros = ref<Parametro[]>([])

const NOMBRES_PARAMETRO: Record<string, string> = {
  margen_seguridad: 'Margen de seguridad',
  mora_base_dias: 'Días del año para la mora',
  mora_cargo_fijo_cuota: 'Cargo fijo por cuota en mora (Bs)',
  dias_no_habiles: 'Días sin vencimientos',
  exigir_expediente_completo: 'Exigir expediente completo para aprobar (SI / NO)',
  empresa_nombre: 'Razón social',
  empresa_nit: 'NIT',
  empresa_direccion: 'Dirección',
  empresa_telefono: 'Teléfono',
}

/** Formato esperado de cada parámetro (se valida antes de guardar). */
const REGLAS_PARAMETRO: Record<
  string,
  { patron?: string; mensaje?: string; obligatorio?: boolean }
> = {
  margen_seguridad: {
    patron: String.raw`0(\.\d{1,4})?|1(\.0+)?`,
    mensaje: 'Fracción entre 0 y 1 (ej.: 0.20 = 20 %)',
    obligatorio: true,
  },
  mora_base_dias: { patron: '360|365', mensaje: 'Use 360 o 365', obligatorio: true },
  mora_cargo_fijo_cuota: {
    patron: String.raw`\d{1,6}(\.\d{1,2})?`,
    mensaje: 'Monto en Bs con hasta 2 decimales (ej.: 5.00)',
    obligatorio: true,
  },
  dias_no_habiles: {
    patron: '[0-6](,[0-6])*',
    mensaje: 'Números del 0 (domingo) al 6 (sábado) separados por comas',
  },
  empresa_nombre: { obligatorio: true },
  empresa_nit: { patron: String.raw`\d{5,15}`, mensaje: 'Solo números (5 a 15 dígitos)' },
  empresa_telefono: {
    patron: String.raw`[\d +\-]{7,20}`,
    mensaje: 'Solo números, espacios o guiones',
  },
}

async function cargar() {
  try {
    const [p, t, c, par] = await Promise.all([
      http.get<Producto[]>('/configuracion/productos'),
      http.get<Tramo[]>('/configuracion/tramos-mora'),
      http.get('/configuracion/categorias-cartera'),
      http.get<Parametro[]>('/configuracion/parametros'),
    ])
    productos.value = p.data
    tramos.value = t.data.map((x) => ({
      diasDesde: String(x.diasDesde),
      diasHasta: x.diasHasta == null ? '' : String(x.diasHasta),
      tasaPct: String(Number(x.tasaAnual) * 100),
    }))
    categorias.value = c.data
    parametros.value = par.data
    await cargarFeriados()
  } catch (e) {
    avisos.error(e)
  }
}
const cargarFeriados = async () =>
  (feriados.value = (
    await http.get<Feriado[]>('/configuracion/feriados', { params: { anio: anio.value } })
  ).data)
onMounted(cargar)

// ─── Productos ───
const producto = ref<Producto | 'nuevo' | null>(null)
const fp = reactive({
  codigo: '',
  nombre: '',
  descripcion: '',
  montoMinimo: '',
  montoMaximo: '',
  plazoMinimo: '',
  plazoMaximo: '',
  tasaPct: '',
  sistemaDefecto: 'FRANCES',
  activo: true,
})
const errorProducto = ref('')
function abrirProducto(p: Producto | 'nuevo') {
  errorProducto.value = ''
  producto.value = p
  Object.assign(
    fp,
    p === 'nuevo'
      ? {
          codigo: '',
          nombre: '',
          descripcion: '',
          montoMinimo: '',
          montoMaximo: '',
          plazoMinimo: '',
          plazoMaximo: '',
          tasaPct: '',
          sistemaDefecto: 'FRANCES',
          activo: true,
        }
      : {
          codigo: p.codigo,
          nombre: p.nombre,
          descripcion: p.descripcion ?? '',
          montoMinimo: p.montoMinimo ?? '',
          montoMaximo: p.montoMaximo ?? '',
          plazoMinimo: p.plazoMinimo ?? '',
          plazoMaximo: p.plazoMaximo ?? '',
          tasaPct: p.tasaMensualDefecto ? String(Number(p.tasaMensualDefecto) * 100) : '',
          sistemaDefecto: p.sistemaDefecto,
          activo: p.activo,
        },
  )
}
async function guardarProducto() {
  errorProducto.value = ''
  const n = (v: string | number) => (v === '' ? undefined : Number(v))
  const cuerpo = {
    nombre: fp.nombre,
    descripcion: fp.descripcion || undefined,
    montoMinimo: n(fp.montoMinimo),
    montoMaximo: n(fp.montoMaximo),
    plazoMinimo: n(fp.plazoMinimo),
    plazoMaximo: n(fp.plazoMaximo),
    tasaMensualDefecto:
      fp.tasaPct === '' ? undefined : Number((Number(fp.tasaPct) / 100).toFixed(6)),
    sistemaDefecto: fp.sistemaDefecto,
  }
  try {
    if (producto.value === 'nuevo')
      await http.post('/configuracion/productos', { ...cuerpo, codigo: fp.codigo.toUpperCase() })
    else
      await http.patch(`/configuracion/productos/${(producto.value as Producto).id}`, {
        ...cuerpo,
        activo: fp.activo,
      })
    avisos.exito('Producto guardado')
    producto.value = null
    cargar()
  } catch (e) {
    errorProducto.value = mensajeError(e)
  }
}

// ─── Tramos de mora ───
function agregarTramo() {
  const ultimo = tramos.value.at(-1)
  if (ultimo && !ultimo.diasHasta) ultimo.diasHasta = String(Number(ultimo.diasDesde) + 29)
  const desde = ultimo ? Number(ultimo.diasHasta) + 1 : 1
  tramos.value.push({ diasDesde: String(desde), diasHasta: '', tasaPct: '' })
}
async function guardarTramos() {
  try {
    await http.put('/configuracion/tramos-mora', {
      tramos: tramos.value.map((t) => ({
        diasDesde: Number(t.diasDesde),
        diasHasta: t.diasHasta === '' ? null : Number(t.diasHasta),
        tasaAnual: Number((Number(t.tasaPct) / 100).toFixed(6)),
      })),
    })
    avisos.exito('Tramos de mora actualizados')
    cargar()
  } catch (e) {
    avisos.error(e)
  }
}

// ─── Feriados ───
const nf = reactive({ fecha: '', descripcion: '' })
async function agregarFeriado() {
  try {
    await http.post('/configuracion/feriados', nf)
    Object.assign(nf, { fecha: '', descripcion: '' })
    avisos.exito('Feriado agregado')
    cargarFeriados()
  } catch (e) {
    avisos.error(e)
  }
}
async function quitarFeriado(f: Feriado) {
  if (!confirm(`¿Quitar el feriado del ${fecha(f.fecha)}?`)) return
  try {
    await http.delete(`/configuracion/feriados/${f.id}`)
    cargarFeriados()
  } catch (e) {
    avisos.error(e)
  }
}

// ─── Parámetros ───
async function guardarParametros() {
  try {
    await http.put('/configuracion/parametros', {
      parametros: parametros.value.map((p) => ({ clave: p.clave, valor: p.valor })),
    })
    avisos.exito('Parámetros guardados')
  } catch (e) {
    avisos.error(e)
  }
}
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Configuración"
      descripcion="Reglas del negocio que el sistema usa en sus cálculos."
    />
    <PestanasNav v-model="pestana" :pestanas="pestanas" />

    <!-- Productos -->
    <div v-if="pestana === 'productos'" class="tarjeta">
      <div class="flex items-center justify-between pb-4">
        <p class="text-sm text-slate-500">
          El código va al final del N° de crédito (ej. 20261013-04-<strong class="text-slate-700"
            >CO</strong
          >).
        </p>
        <button class="btn-primario btn-chico" @click="abrirProducto('nuevo')">
          <Plus /> Nuevo producto
        </button>
      </div>
      <div class="contenedor-tabla -mb-5">
        <table class="tabla">
          <thead>
            <tr>
              <th>Producto</th>
              <th class="num">Monto mín.</th>
              <th class="num">Monto máx.</th>
              <th>Plazo (cuotas)</th>
              <th>TEM sugerida</th>
              <th>Cuota</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in productos" :key="p.id" :class="!p.activo ? 'opacity-50' : ''">
              <td>
                <div class="flex items-center gap-3">
                  <span
                    class="rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-700"
                    >{{ p.codigo }}</span
                  >
                  <span
                    ><span class="block font-medium text-slate-900">{{ p.nombre }}</span
                    ><span class="text-xs text-slate-500">{{ p.descripcion }}</span></span
                  >
                </div>
              </td>
              <td class="num">{{ bs(p.montoMinimo) }}</td>
              <td class="num">{{ bs(p.montoMaximo) }}</td>
              <td class="text-slate-600">
                {{ p.plazoMinimo ?? '—' }} a {{ p.plazoMaximo ?? '—' }}
              </td>
              <td class="tabular-nums">{{ porcentaje(p.tasaMensualDefecto, 4) }}</td>
              <td class="text-xs text-slate-500">{{ SISTEMAS[p.sistemaDefecto] }}</td>
              <td class="w-10">
                <button class="btn-icono size-8" aria-label="Editar" @click="abrirProducto(p)">
                  <Pencil class="size-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Mora -->
    <div v-else-if="pestana === 'mora'" class="grid gap-6 lg:grid-cols-5">
      <div class="tarjeta lg:col-span-3">
        <h2 class="titulo-seccion">Interés penal por mora</h2>
        <p class="mt-1 text-sm text-slate-500">
          Mora de una cuota = capital vencido × tasa anual del tramo × días de atraso / 360.
        </p>
        <form v-validar class="mt-4 space-y-2" @submit.prevent="guardarTramos">
          <div
            class="grid grid-cols-[1fr_1fr_1fr_2.25rem] gap-2 px-1 text-xs font-medium text-slate-500"
          >
            <span>Desde (días)</span><span>Hasta (días)</span><span>Tasa anual</span><span></span>
          </div>
          <div
            v-for="(t, i) in tramos"
            :key="i"
            class="grid grid-cols-[1fr_1fr_1fr_2.25rem] items-center gap-2"
          >
            <input
              v-model="t.diasDesde"
              type="number"
              min="1"
              step="1"
              required
              class="campo"
              :disabled="i === 0"
              :aria-label="`Tramo ${i + 1}: desde (días)`"
            />
            <input
              v-model="t.diasHasta"
              type="number"
              :min="t.diasDesde || 1"
              step="1"
              :required="i < tramos.length - 1"
              class="campo"
              :placeholder="i === tramos.length - 1 ? 'sin límite' : ''"
              :aria-label="`Tramo ${i + 1}: hasta (días)`"
            />
            <span class="relative block">
              <input
                v-model="t.tasaPct"
                type="number"
                min="0"
                max="100"
                step="0.01"
                required
                class="campo pr-8"
                :aria-label="`Tramo ${i + 1}: tasa anual`"
              />
              <span
                class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-slate-400"
                >%</span
              >
            </span>
            <button
              v-if="tramos.length > 1"
              type="button"
              class="btn-icono hover:text-rose-600"
              aria-label="Quitar tramo"
              @click="tramos.splice(i, 1)"
            >
              <Trash2 class="size-4" />
            </button>
          </div>
          <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <button type="button" class="btn-fantasma btn-chico" @click="agregarTramo">
              <Plus /> Agregar tramo
            </button>
            <button type="submit" class="btn-primario"><Save /> Guardar tramos</button>
          </div>
        </form>
        <p class="mt-3 text-xs text-slate-500">
          Los tramos deben ser continuos desde el día 1 y el último no lleva límite.
        </p>
      </div>
      <div class="tarjeta lg:col-span-2">
        <h2 class="titulo-seccion">Clasificación de cartera</h2>
        <p class="mt-1 text-sm text-slate-500">Según los días de atraso de la cuota más antigua.</p>
        <ul class="mt-4 space-y-2.5">
          <li
            v-for="(c, i) in categorias"
            :key="c.codigo"
            class="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/70"
          >
            <span class="flex items-center gap-2.5 text-sm font-medium">
              <span
                class="size-2.5 rounded-full"
                :class="['bg-emerald-500', 'bg-amber-500', 'bg-orange-500', 'bg-rose-500'][i]"
              />{{ c.nombre }}
            </span>
            <span class="text-sm text-slate-500 tabular-nums"
              >{{ c.diasDesde }}
              {{ c.diasHasta == null ? 'días o más' : `a ${c.diasHasta} días` }}</span
            >
          </li>
        </ul>
        <p class="mt-4 text-xs text-slate-500">
          El índice de mora considera la cartera vencida, en ejecución y en castigo (más de 30
          días).
        </p>
      </div>
    </div>

    <!-- Feriados -->
    <div v-else-if="pestana === 'feriados'" class="tarjeta">
      <div class="flex flex-wrap items-end justify-between gap-4 pb-4">
        <label
          ><span class="etiqueta">Año</span
          ><input v-model.number="anio" type="number" class="campo w-28" @change="cargarFeriados"
        /></label>
        <form v-validar class="flex flex-wrap items-end gap-2" @submit.prevent="agregarFeriado">
          <label
            ><span class="etiqueta">Fecha</span
            ><input v-model="nf.fecha" type="date" class="campo" required
          /></label>
          <label
            ><span class="etiqueta">Motivo</span
            ><input v-model="nf.descripcion" class="campo w-56" required minlength="3"
          /></label>
          <button class="btn-primario"><Plus /> Agregar</button>
        </form>
      </div>
      <div class="contenedor-tabla -mb-5">
        <table v-if="feriados.length" class="tabla">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Motivo</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in feriados" :key="f.id">
              <td class="w-40 font-medium tabular-nums">{{ fecha(f.fecha) }}</td>
              <td>{{ f.descripcion }}</td>
              <td class="w-10">
                <button
                  class="btn-icono size-8 hover:text-rose-600"
                  aria-label="Quitar"
                  @click="quitarFeriado(f)"
                >
                  <Trash2 class="size-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <EstadoVacio
          v-else
          :icono="CalendarDays"
          :texto="`Sin feriados registrados para ${anio}`"
        />
      </div>
    </div>

    <!-- Parámetros -->
    <form v-else v-validar class="tarjeta" @submit.prevent="guardarParametros">
      <div class="divide-y divide-slate-100">
        <label
          v-for="p in parametros"
          :key="p.clave"
          class="grid gap-2 py-4 first:pt-0 sm:grid-cols-5 sm:items-center sm:gap-6"
        >
          <span class="sm:col-span-2">
            <span class="block text-sm font-medium text-slate-900">{{
              NOMBRES_PARAMETRO[p.clave] ?? p.clave
            }}</span>
            <span class="text-xs text-slate-500">{{ p.descripcion }}</span>
          </span>
          <select
            v-if="p.clave === 'exigir_expediente_completo'"
            v-model="p.valor"
            class="campo sm:col-span-3"
          >
            <option value="SI">SI — bloquear la aprobación si faltan documentos</option>
            <option value="NO">NO — solo avisar</option>
          </select>
          <input
            v-else
            v-model="p.valor"
            class="campo sm:col-span-3"
            :required="REGLAS_PARAMETRO[p.clave]?.obligatorio"
            :pattern="REGLAS_PARAMETRO[p.clave]?.patron"
            :data-mensaje="REGLAS_PARAMETRO[p.clave]?.mensaje"
          />
        </label>
      </div>
      <div
        class="-mx-5 -mb-5 flex justify-end border-t border-slate-100 bg-slate-50/60 px-5 py-3.5"
      >
        <button type="submit" class="btn-primario"><Save /> Guardar parámetros</button>
      </div>
    </form>

    <VentanaModal
      v-if="producto"
      :titulo="producto === 'nuevo' ? 'Nuevo producto' : 'Editar producto'"
      @cerrar="producto = null"
    >
      <form
        v-validar
        id="form-producto"
        class="grid gap-4 sm:grid-cols-2"
        @submit.prevent="guardarProducto"
      >
        <p
          v-if="errorProducto"
          class="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200 sm:col-span-2"
        >
          {{ errorProducto }}
        </p>
        <label
          ><span class="etiqueta">Código *</span
          ><input
            v-model="fp.codigo"
            class="campo uppercase"
            required
            pattern="[A-Za-z]{2,10}"
            :disabled="producto !== 'nuevo'"
        /></label>
        <label
          ><span class="etiqueta">Nombre *</span><input v-model="fp.nombre" class="campo" required
        /></label>
        <label class="sm:col-span-2"
          ><span class="etiqueta">Descripción</span><input v-model="fp.descripcion" class="campo"
        /></label>
        <label
          ><span class="etiqueta">Monto mínimo (Bs)</span
          ><input v-model="fp.montoMinimo" type="number" min="0" step="0.01" class="campo"
        /></label>
        <label
          ><span class="etiqueta">Monto máximo (Bs)</span
          ><input v-model="fp.montoMaximo" type="number" min="0" step="0.01" class="campo"
        /></label>
        <label
          ><span class="etiqueta">Plazo mínimo (cuotas)</span
          ><input v-model="fp.plazoMinimo" type="number" min="1" class="campo"
        /></label>
        <label
          ><span class="etiqueta">Plazo máximo (cuotas)</span
          ><input v-model="fp.plazoMaximo" type="number" min="1" class="campo"
        /></label>
        <label
          ><span class="etiqueta">TEM sugerida (%)</span
          ><input v-model="fp.tasaPct" type="number" min="0" step="0.0001" class="campo"
        /></label>
        <label
          ><span class="etiqueta">Tipo de cuota sugerido</span
          ><select v-model="fp.sistemaDefecto" class="campo">
            <option v-for="(n, k) in SISTEMAS" :key="k" :value="k">{{ n }}</option>
          </select></label
        >
        <label v-if="producto !== 'nuevo'" class="flex items-center gap-2.5 text-sm sm:col-span-2"
          ><input v-model="fp.activo" type="checkbox" class="size-4 rounded accent-marca-600" />
          Producto activo</label
        >
      </form>
      <template #pie>
        <button type="button" class="btn-secundario" @click="producto = null">Cancelar</button>
        <button class="btn-primario" form="form-producto">Guardar</button>
      </template>
    </VentanaModal>
  </div>
</template>

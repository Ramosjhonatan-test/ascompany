<script setup lang="ts">
import {
  ArchivoPdf,
  CircleCheck,
  Expediente,
  Imagen,
  LoaderCircle,
  SelloOk,
  SubirNube,
  Trash2,
  Upload,
} from '@/iconos'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { http, mensajeError } from '@/api/http'
import VentanaModal from '@/components/VentanaModal.vue'
import VisorDocumento from '@/components/VisorDocumento.vue'
import { useVistasPrevias } from '@/composables/useVistasPrevias'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'
import {
  ACEPTA,
  ICONO_DOCUMENTO,
  prepararArchivo,
  TAMANO_MAXIMO,
  tamanoLegible,
  type DocumentoSubido,
  type Expediente as DatosExpediente,
  type Requisito,
  type ResumenExpediente,
  type TipoDocumento,
} from '@/util/documentos'

const props = defineProps<{
  persona: 'clientes' | 'garantes'
  idPersona: number
  /** Sin encabezado propio (cuando ya va dentro de una ventana con título). */
  compacto?: boolean
}>()
const emit = defineEmits<{ actualizado: [ResumenExpediente] }>()

const sesion = useSesion()
const avisos = useAvisos()
const puedeGestionar = computed(() => sesion.tiene('clientes.gestionar'))

const datos = ref<DatosExpediente | null>(null)
const cargando = ref(true)
/** Avance de la subida por requisito (0–100). */
const subiendo = reactive<Partial<Record<TipoDocumento, number>>>({})
const arrastrando = ref<TipoDocumento | null>(null)
const entradas = reactive<Partial<Record<TipoDocumento, HTMLInputElement | null>>>({})
const visor = ref<{ documentos: DocumentoSubido[]; inicial: number; titulo: string } | null>(null)
const porEliminar = ref<DocumentoSubido | null>(null)
const eliminando = ref(false)
/** Miniaturas de imágenes y de la primera página de los PDF. */
const miniaturas = useVistasPrevias()

const resumen = computed(() => datos.value?.resumen)
const avance = computed(() =>
  resumen.value?.obligatorios ? resumen.value.cumplidos / resumen.value.obligatorios : 0,
)
const ARCO = 2 * Math.PI * 26

async function cargar() {
  try {
    datos.value = (
      await http.get<DatosExpediente>(`/${props.persona}/${props.idPersona}/documentos`)
    ).data
    emit('actualizado', datos.value.resumen)
    miniaturas.cargar(datos.value.requisitos.flatMap((r) => r.documentos))
  } catch (e) {
    avisos.error(e)
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
watch(() => [props.persona, props.idPersona], cargar)

function elegir(tipo: TipoDocumento) {
  entradas[tipo]?.click()
}

function alElegir(tipo: TipoDocumento, e: Event) {
  const input = e.target as HTMLInputElement
  const archivos = [...(input.files ?? [])]
  input.value = ''
  subir(tipo, archivos)
}

function alSoltar(tipo: TipoDocumento, e: DragEvent) {
  arrastrando.value = null
  if (!puedeGestionar.value) return
  subir(tipo, [...(e.dataTransfer?.files ?? [])])
}

/** Solo se quita el resaltado al salir del requisito, no al pasar sobre sus elementos internos. */
function alSalir(e: DragEvent) {
  const actual = e.currentTarget as HTMLElement
  if (!actual.contains(e.relatedTarget as Node | null)) arrastrando.value = null
}

function alArrastrar(tipo: TipoDocumento, e: DragEvent) {
  if (!puedeGestionar.value || !e.dataTransfer?.types.includes('Files')) return
  e.preventDefault()
  arrastrando.value = tipo
}

async function subir(tipo: TipoDocumento, archivos: File[]) {
  if (!archivos.length || subiendo[tipo] !== undefined) return
  let subidos = 0
  for (const original of archivos) {
    if (!ACEPTA.split(',').includes(original.type)) {
      avisos.error(`"${original.name}": solo se aceptan PDF, JPG, PNG o WEBP`)
      continue
    }
    subiendo[tipo] = 0
    const archivo = await prepararArchivo(original)
    if (archivo.size > TAMANO_MAXIMO) {
      avisos.error(`"${original.name}" pesa ${tamanoLegible(archivo.size)}; el máximo es 10 MB`)
      continue
    }
    const datosForm = new FormData()
    datosForm.append('tipo', tipo)
    datosForm.append('archivo', archivo)
    try {
      await http.post(`/${props.persona}/${props.idPersona}/documentos`, datosForm, {
        timeout: 120_000,
        onUploadProgress: (p) => (subiendo[tipo] = p.total ? (p.loaded / p.total) * 100 : 50),
      })
      subidos++
    } catch (e) {
      avisos.error(`"${original.name}": ${mensajeError(e)}`)
    }
  }
  delete subiendo[tipo]
  if (subidos) {
    avisos.exito(subidos === 1 ? 'Documento adjuntado' : `${subidos} documentos adjuntados`)
    await cargar()
  }
}

function ver(r: Requisito, d: DocumentoSubido) {
  const todos = (datos.value?.requisitos ?? []).flatMap((q) => q.documentos)
  visor.value = { documentos: todos, inicial: todos.indexOf(d), titulo: r.nombre }
}

async function eliminar() {
  const d = porEliminar.value
  if (!d) return
  eliminando.value = true
  try {
    await http.delete(`/documentos/${d.id}`)
    miniaturas.olvidar(d.id)
    porEliminar.value = null
    avisos.exito('Documento eliminado')
    await cargar()
  } catch (e) {
    avisos.error(e)
  } finally {
    eliminando.value = false
  }
}

function guardarEntrada(tipo: TipoDocumento, el: unknown) {
  entradas[tipo] = el as HTMLInputElement | null
}
</script>

<template>
  <section :class="compacto ? '' : 'tarjeta'">
    <!-- Encabezado con el avance del expediente -->
    <header
      v-if="resumen"
      class="flex flex-wrap items-center gap-4 pb-5"
      :class="compacto ? '' : 'border-b border-slate-100'"
    >
      <div class="relative grid size-16 shrink-0 place-items-center">
        <svg viewBox="0 0 60 60" class="absolute inset-0 -rotate-90">
          <circle cx="30" cy="30" r="26" fill="none" stroke-width="5" class="stroke-slate-100" />
          <circle
            cx="30"
            cy="30"
            r="26"
            fill="none"
            stroke-width="5"
            stroke-linecap="round"
            class="transition-all duration-700"
            :class="resumen.completo ? 'stroke-emerald-500' : 'stroke-oro-400'"
            :stroke-dasharray="ARCO"
            :stroke-dashoffset="ARCO * (1 - avance)"
          />
        </svg>
        <SelloOk v-if="resumen.completo" class="size-7 text-emerald-600" />
        <span v-else class="text-sm font-semibold text-marca-900 tabular-nums"
          >{{ resumen.cumplidos }}/{{ resumen.obligatorios }}</span
        >
      </div>
      <div class="min-w-0 flex-1">
        <h2 v-if="!compacto" class="titulo-seccion flex items-center gap-2">
          <Expediente class="size-5 text-oro-500" /> Expediente documental
        </h2>
        <p v-if="resumen.completo" class="text-sm font-medium text-emerald-700">
          Todos los requisitos obligatorios están adjuntos.
        </p>
        <p v-else class="text-sm text-slate-600">
          Faltan
          <strong class="text-marca-900">{{ resumen.faltantes.length }}</strong>
          {{
            resumen.faltantes.length === 1 ? 'requisito obligatorio' : 'requisitos obligatorios'
          }}:
          <span class="text-slate-500">{{ resumen.faltantes.join(', ') }}.</span>
        </p>
        <p class="mt-0.5 text-xs text-slate-400">
          Fotocopias escaneadas en PDF o imagen (JPG, PNG, WEBP), hasta 10 MB cada una.
          <template v-if="puedeGestionar"
            >Puede arrastrar los archivos sobre cada requisito.</template
          >
        </p>
      </div>
    </header>

    <div v-if="cargando" class="grid place-items-center py-12">
      <LoaderCircle class="size-7 animate-spin text-marca-400" />
    </div>

    <!-- Requisitos -->
    <ul v-else-if="datos" class="grid gap-3 pt-5 md:grid-cols-2 2xl:grid-cols-3">
      <li
        v-for="r in datos.requisitos"
        :key="r.tipo"
        class="group/req relative flex flex-col gap-3 rounded-2xl p-3.5 ring-1 transition"
        :class="[
          arrastrando === r.tipo
            ? 'bg-oro-50 ring-2 ring-oro-400'
            : r.documentos.length
              ? 'bg-white ring-slate-200/80'
              : r.obligatorio
                ? 'bg-slate-50/70 ring-slate-200/70'
                : 'bg-white ring-slate-100',
        ]"
        @dragover="alArrastrar(r.tipo, $event)"
        @dragleave="alSalir"
        @drop.prevent="alSoltar(r.tipo, $event)"
      >
        <div class="flex items-start gap-3">
          <span
            class="grid size-10 shrink-0 place-items-center rounded-xl transition"
            :class="
              r.documentos.length
                ? 'bg-gradient-to-br from-marca-800 to-marca-950 text-oro-300 shadow-sm'
                : 'bg-white text-slate-400 ring-1 ring-slate-200'
            "
          >
            <component :is="ICONO_DOCUMENTO[r.tipo]" class="size-5" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span class="font-medium text-slate-900">{{ r.nombre }}</span>
              <CircleCheck
                v-if="r.documentos.length"
                class="size-4 text-emerald-600"
                weight="fill"
                aria-label="Adjuntado"
              />
              <span
                v-else-if="r.obligatorio"
                class="rounded-full bg-oro-100 px-2 py-px text-[11px] font-semibold text-oro-700"
                >Obligatorio</span
              >
              <span
                v-else
                class="rounded-full bg-slate-100 px-2 py-px text-[11px] font-medium text-slate-500"
                >Si corresponde</span
              >
            </p>
            <p class="text-xs text-slate-500">{{ r.ayuda }}</p>
          </div>
          <template v-if="puedeGestionar">
            <input
              :ref="(el) => guardarEntrada(r.tipo, el)"
              type="file"
              :accept="ACEPTA"
              multiple
              class="hidden"
              :aria-label="`Adjuntar ${r.nombre}`"
              @change="alElegir(r.tipo, $event)"
            />
            <button
              class="btn-secundario btn-chico shrink-0"
              :disabled="subiendo[r.tipo] !== undefined"
              :aria-label="`Subir ${r.nombre}`"
              @click="elegir(r.tipo)"
            >
              <LoaderCircle v-if="subiendo[r.tipo] !== undefined" class="animate-spin" />
              <Upload v-else />
              <span class="hidden sm:inline">Subir</span>
            </button>
          </template>
        </div>

        <!-- Barra de subida -->
        <div
          v-if="subiendo[r.tipo] !== undefined"
          class="h-1.5 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            class="h-full rounded-full bg-gradient-to-r from-oro-300 to-oro-500 transition-all"
            :style="{ width: `${Math.max(6, subiendo[r.tipo] ?? 0)}%` }"
          />
        </div>

        <!-- Archivos adjuntos -->
        <ul v-if="r.documentos.length" class="flex flex-wrap gap-2">
          <li
            v-for="d in r.documentos"
            :key="d.id"
            class="group/doc relative flex max-w-full items-center gap-2 rounded-xl bg-slate-50 py-1.5 pr-2 pl-1.5 ring-1 ring-slate-200/70 transition hover:bg-oro-50 hover:ring-oro-200"
          >
            <button
              class="flex min-w-0 items-center gap-2 text-left"
              :title="d.observacion ?? d.nombreOriginal"
              @click="ver(r, d)"
            >
              <img
                v-if="miniaturas.url(d.id)"
                :src="miniaturas.url(d.id) ?? undefined"
                alt=""
                class="size-8 shrink-0 rounded-lg object-cover object-top ring-1 ring-slate-200"
              />
              <span
                v-else
                class="grid size-8 shrink-0 place-items-center rounded-lg"
                :class="
                  d.mimeType === 'application/pdf'
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-marca-50 text-marca-600'
                "
              >
                <ArchivoPdf v-if="d.mimeType === 'application/pdf'" class="size-4.5" />
                <Imagen v-else class="size-4.5" />
              </span>
              <span class="min-w-0">
                <span class="block max-w-40 truncate text-xs font-medium text-slate-800">{{
                  d.nombreOriginal
                }}</span>
                <span class="block text-[11px] text-slate-400">{{ tamanoLegible(d.tamano) }}</span>
              </span>
            </button>
            <button
              v-if="puedeGestionar"
              class="grid size-6 place-items-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:group-hover/doc:opacity-100 sm:focus-visible:opacity-100"
              :aria-label="`Eliminar ${d.nombreOriginal}`"
              @click="porEliminar = d"
            >
              <Trash2 class="size-3.5" />
            </button>
          </li>
        </ul>
        <button
          v-else-if="puedeGestionar && subiendo[r.tipo] === undefined"
          class="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-2.5 text-xs text-slate-500 transition hover:border-oro-400 hover:bg-oro-50/60 hover:text-marca-800"
          @click="elegir(r.tipo)"
        >
          <SubirNube class="size-4" />
          <span class="sm:hidden">Toque para adjuntar una foto o archivo</span>
          <span class="hidden sm:inline">Arrastre aquí o haga clic para adjuntar</span>
        </button>
        <p v-else-if="!r.documentos.length" class="text-xs text-slate-400">Sin documentos.</p>

        <div
          v-if="arrastrando === r.tipo"
          class="pointer-events-none absolute inset-0 grid place-items-center rounded-2xl bg-oro-50/90 text-sm font-semibold text-marca-900"
        >
          <span class="flex items-center gap-2"
            ><SubirNube class="size-5 text-oro-500" /> Suelte para adjuntar</span
          >
        </div>
      </li>
    </ul>

    <VisorDocumento
      v-if="visor"
      :documentos="visor.documentos"
      :inicial="visor.inicial"
      :titulo="visor.titulo"
      @cerrar="visor = null"
    />

    <VentanaModal
      v-if="porEliminar"
      titulo="Eliminar documento"
      ancho="sm"
      @cerrar="porEliminar = null"
    >
      <p class="text-sm text-slate-600">
        ¿Eliminar <strong class="text-slate-900">{{ porEliminar.nombreOriginal }}</strong> del
        expediente? La acción queda registrada en la bitácora.
      </p>
      <template #pie>
        <button class="btn-secundario" @click="porEliminar = null">Cancelar</button>
        <button class="btn-peligro" :disabled="eliminando" @click="eliminar">
          <Trash2 /> Eliminar
        </button>
      </template>
    </VentanaModal>
  </section>
</template>

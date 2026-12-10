<script setup lang="ts">
import {
  AbrirFuera,
  ChevronLeft,
  ChevronRight,
  Download,
  LoaderCircle,
  TriangleAlert,
  X,
} from '@/iconos'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { http, mensajeError } from '@/api/http'
import { fechaHora } from '@/util/formato'
import { abrirModal } from '@/util/pilaModales'
import { tamanoLegible, type DocumentoSubido } from '@/util/documentos'

const props = defineProps<{ documentos: DocumentoSubido[]; inicial: number; titulo?: string }>()
const emit = defineEmits<{ cerrar: [] }>()

const indice = ref(props.inicial)
const url = ref('')
const cargando = ref(false)
const error = ref('')
const actual = computed(() => props.documentos[indice.value])
const esPdf = computed(() => actual.value?.mimeType === 'application/pdf')

async function cargar() {
  const d = actual.value
  if (!d) return
  liberar()
  cargando.value = true
  error.value = ''
  try {
    const r = await http.get<Blob>(`/documentos/${d.id}/archivo`, { responseType: 'blob' })
    if (actual.value?.id === d.id) url.value = URL.createObjectURL(r.data)
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    cargando.value = false
  }
}

function liberar() {
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
}

function mover(paso: number) {
  const n = props.documentos.length
  indice.value = (indice.value + paso + n) % n
}

function descargar() {
  if (!url.value || !actual.value) return
  const a = document.createElement('a')
  a.href = url.value
  a.download = actual.value.nombreOriginal
  a.click()
}

function abrirAparte() {
  if (url.value) window.open(url.value, '_blank', 'noopener')
}

function flechas(e: KeyboardEvent) {
  if (props.documentos.length < 2) return
  if (e.key === 'ArrowRight') mover(1)
  else if (e.key === 'ArrowLeft') mover(-1)
}

watch(indice, cargar)
let soltarModal = () => {}
onMounted(() => {
  soltarModal = abrirModal(() => emit('cerrar'), flechas)
  cargar()
})
onBeforeUnmount(() => {
  soltarModal()
  liberar()
})
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 flex flex-col bg-marca-950/95 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      :aria-label="`Documento ${actual?.nombreOriginal ?? ''}`"
    >
      <header class="flex items-center gap-3 border-b border-white/10 px-4 py-3 text-white sm:px-6">
        <div class="min-w-0 flex-1">
          <p v-if="titulo" class="text-xs font-medium tracking-wide text-oro-300 uppercase">
            {{ titulo }}
          </p>
          <p class="truncate font-medium">{{ actual?.nombreOriginal }}</p>
          <p v-if="actual" class="truncate text-xs text-marca-200">
            {{ tamanoLegible(actual.tamano) }} · subido el {{ fechaHora(actual.creadoEn) }}
            <template v-if="actual.subidoPor"> por {{ actual.subidoPor.nombres }}</template>
            <template v-if="actual.observacion"> · {{ actual.observacion }}</template>
          </p>
        </div>
        <span
          v-if="documentos.length > 1"
          class="hidden text-sm text-marca-200 tabular-nums sm:block"
          >{{ indice + 1 }} / {{ documentos.length }}</span
        >
        <button
          class="btn-icono size-10 text-white hover:bg-white/10"
          :disabled="!url"
          aria-label="Abrir en otra pestaña"
          title="Abrir en otra pestaña"
          @click="abrirAparte"
        >
          <AbrirFuera class="size-5" />
        </button>
        <button
          class="btn-icono size-10 text-white hover:bg-white/10"
          :disabled="!url"
          aria-label="Descargar"
          title="Descargar"
          @click="descargar"
        >
          <Download class="size-5" />
        </button>
        <button
          class="btn-icono size-10 text-white hover:bg-white/10"
          aria-label="Cerrar visor"
          title="Cerrar (Esc)"
          @click="emit('cerrar')"
        >
          <X class="size-5" />
        </button>
      </header>

      <div class="relative flex min-h-0 flex-1 items-center justify-center p-3 sm:p-6">
        <LoaderCircle v-if="cargando" class="size-9 animate-spin text-oro-300" />
        <div v-else-if="error" class="flex flex-col items-center gap-2 text-center text-marca-100">
          <TriangleAlert class="size-9 text-oro-300" />
          <p>{{ error }}</p>
        </div>
        <iframe
          v-else-if="url && esPdf"
          :src="url"
          class="size-full rounded-xl bg-white shadow-2xl"
          :title="actual?.nombreOriginal"
        />
        <img
          v-else-if="url"
          :src="url"
          :alt="actual?.nombreOriginal"
          class="max-h-full max-w-full rounded-lg object-contain shadow-2xl ring-1 ring-white/10"
        />

        <template v-if="documentos.length > 1">
          <button
            class="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-oro-400 hover:text-marca-950 sm:left-5"
            aria-label="Documento anterior"
            @click="mover(-1)"
          >
            <ChevronLeft class="size-5" />
          </button>
          <button
            class="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-oro-400 hover:text-marca-950 sm:right-5"
            aria-label="Documento siguiente"
            @click="mover(1)"
          >
            <ChevronRight class="size-5" />
          </button>
        </template>
      </div>
    </div>
  </Teleport>
</template>

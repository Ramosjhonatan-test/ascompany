<script setup lang="ts">
import { CircleCheck, CircleX, ImageBroken, LoaderCircle } from '@/iconos'
import { computed, onMounted, ref } from 'vue'
import { http, mensajeError } from '@/api/http'
import InsigniaExpediente from '@/components/InsigniaExpediente.vue'
import VisorDocumento from '@/components/VisorDocumento.vue'
import { useVistasPrevias } from '@/composables/useVistasPrevias'
import {
  ICONO_DOCUMENTO,
  type DocumentoSubido,
  type Expediente,
  type PersonaRevision,
  type Requisito,
} from '@/util/documentos'

/** Vista previa de todos los documentos del cliente y sus garantes, para revisarlos al aprobar. */
const props = defineProps<{ personas: PersonaRevision[] }>()
const emit = defineEmits<{ cargado: [completo: boolean] }>()

const expedientes = ref<Record<string, Expediente>>({})
const cargando = ref(true)
const error = ref('')
const vistas = useVistasPrevias()
const visor = ref<{ documentos: DocumentoSubido[]; inicial: number; titulo: string } | null>(null)

onMounted(async () => {
  try {
    const r = await Promise.all(
      props.personas.map((p) => http.get<Expediente>(`${p.ruta}/documentos`)),
    )
    expedientes.value = Object.fromEntries(props.personas.map((p, i) => [p.clave, r[i]!.data]))
    emit(
      'cargado',
      r.every((x) => x.data.resumen.completo),
    )
    // Primero la primera hoja de cada requisito, que es la que se ve en la vista previa
    const portadas = r.flatMap((x) =>
      x.data.requisitos.map((q) => q.documentos[0]).filter((d) => d),
    )
    await vistas.cargar(portadas as DocumentoSubido[])
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    cargando.value = false
  }
})

/** Los opcionales sin documento no se muestran: no hay nada que revisar. */
const visibles = (e: Expediente) => e.requisitos.filter((r) => r.obligatorio || r.documentos.length)

const totalDocumentos = computed(() =>
  Object.values(expedientes.value).reduce(
    (a, e) => a + e.requisitos.reduce((b, r) => b + r.documentos.length, 0),
    0,
  ),
)

function ver(p: PersonaRevision, r: Requisito) {
  const todos = expedientes.value[p.clave]!.requisitos.flatMap((q) => q.documentos)
  visor.value = {
    documentos: todos,
    inicial: todos.indexOf(r.documentos[0]!),
    titulo: `${p.rol} · ${p.nombre}`,
  }
}
</script>

<template>
  <div>
    <div v-if="cargando" class="grid place-items-center py-14">
      <LoaderCircle class="size-7 animate-spin text-marca-400" />
    </div>
    <p v-else-if="error" class="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{{ error }}</p>

    <div v-else class="space-y-6">
      <p class="text-xs text-slate-500">
        {{ totalDocumentos }}
        {{ totalDocumentos === 1 ? 'documento adjunto' : 'documentos adjuntos' }}. Haga clic en una
        vista previa para verla completa.
      </p>
      <section v-for="p in personas" :key="p.clave">
        <header class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span
            class="rounded-md bg-marca-900 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-oro-200 uppercase"
            >{{ p.rol }}</span
          >
          <h3 class="font-display text-base font-semibold text-marca-950">{{ p.nombre }}</h3>
          <InsigniaExpediente :resumen="expedientes[p.clave]?.resumen" />
        </header>

        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <li v-for="r in visibles(expedientes[p.clave]!)" :key="r.tipo">
            <!-- Con documento: vista previa -->
            <button
              v-if="r.documentos.length"
              class="group block w-full overflow-hidden rounded-xl bg-white text-left ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-oro-300"
              :aria-label="`Ver ${r.nombre}`"
              @click="ver(p, r)"
            >
              <span class="relative block aspect-[4/3] overflow-hidden bg-slate-100">
                <img
                  v-if="vistas.url(r.documentos[0]!.id)"
                  :src="vistas.url(r.documentos[0]!.id) ?? undefined"
                  :alt="r.nombre"
                  class="size-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                />
                <span
                  v-else-if="vistas.vistas.get(r.documentos[0]!.id) === 'error'"
                  class="grid size-full place-items-center text-slate-400"
                  ><ImageBroken class="size-7"
                /></span>
                <span v-else class="grid size-full place-items-center">
                  <LoaderCircle class="size-5 animate-spin text-slate-300" />
                </span>
                <span
                  class="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2 py-0.5 text-[11px] font-semibold text-white shadow"
                  ><CircleCheck class="size-3.5" weight="fill" /> Adjunto</span
                >
                <span
                  v-if="r.documentos.length > 1"
                  class="absolute top-2 right-2 rounded-full bg-marca-950/80 px-2 py-0.5 text-[11px] font-semibold text-white"
                  >{{ r.documentos.length }} archivos</span
                >
              </span>
              <span class="flex items-center gap-2 p-2.5">
                <component :is="ICONO_DOCUMENTO[r.tipo]" class="size-4 shrink-0 text-oro-500" />
                <span class="min-w-0">
                  <span class="block truncate text-xs font-semibold text-slate-800">{{
                    r.nombre
                  }}</span>
                  <span class="block truncate text-[11px] text-slate-400">{{
                    r.documentos[0]!.nombreOriginal
                  }}</span>
                </span>
              </span>
            </button>

            <!-- Obligatorio sin documento -->
            <div
              v-else
              class="flex h-full flex-col overflow-hidden rounded-xl border border-dashed border-rose-300 bg-rose-50/50"
            >
              <span class="grid aspect-[4/3] place-items-center text-rose-300">
                <component :is="ICONO_DOCUMENTO[r.tipo]" class="size-9" />
              </span>
              <span class="flex items-center gap-2 p-2.5">
                <CircleX class="size-4 shrink-0 text-rose-500" weight="fill" />
                <span class="min-w-0">
                  <span class="block truncate text-xs font-semibold text-rose-800">{{
                    r.nombre
                  }}</span>
                  <span class="block text-[11px] text-rose-500">No adjuntado</span>
                </span>
              </span>
            </div>
          </li>
        </ul>
      </section>
    </div>

    <VisorDocumento
      v-if="visor"
      :documentos="visor.documentos"
      :inicial="visor.inicial"
      :titulo="visor.titulo"
      @cerrar="visor = null"
    />
  </div>
</template>

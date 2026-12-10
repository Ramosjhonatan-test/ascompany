<script setup lang="ts">
import {
  CircleCheck,
  Globo,
  LoaderCircle,
  Mapa,
  MapPin,
  MiUbicacion,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from '@/iconos'
import L from 'leaflet'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { http, mensajeError } from '@/api/http'
import { abrirModal } from '@/util/pilaModales'
import {
  capaCalles,
  capaSatelital,
  CENTRO_EL_ALTO,
  iconoPin,
  textoCoordenadas,
  type DireccionSugerida,
  type LugarEncontrado,
  type Punto,
} from '@/util/mapa'

/**
 * Ventana para marcar una ubicación sobre el mapa satelital.
 * Al marcar, se obtiene la calle, la zona y la ciudad para llenar el campo de dirección.
 */
const props = defineProps<{ titulo: string; inicial: Punto | null; detalle?: string }>()
const emit = defineEmits<{
  cerrar: []
  /** El punto elegido y, si se pidió, la dirección para llenar el campo */
  elegir: [punto: Punto | null, direccion: DireccionSugerida | null]
}>()

const contenedor = ref<HTMLDivElement>()
const mapa = shallowRef<L.Map>()
const marcador = shallowRef<L.Marker>()
const punto = ref<Punto | null>(props.inicial)
const vista = ref<'satelite' | 'calles'>('satelite')
const buscandoGps = ref(false)
const errorGps = ref('')
const capas = { satelite: capaSatelital(), calles: capaCalles() }
const coordenadas = computed(() => (punto.value ? textoCoordenadas(punto.value) : ''))

// ─── Dirección del punto marcado ───
const sugerencia = ref<DireccionSugerida | null>(null)
const buscandoDireccion = ref(false)
const errorDireccion = ref('')
/** Si el campo ya tenía una dirección escrita, no se reemplaza salvo que se pida. */
const usarDireccion = ref(!props.detalle)
let consulta = 0
let temporizador: ReturnType<typeof setTimeout> | undefined
let saltarSiguiente = false

async function buscarDireccion(p: Punto) {
  const n = ++consulta
  buscandoDireccion.value = true
  errorDireccion.value = ''
  try {
    const r = await http.get<DireccionSugerida | null>('/geocodificacion/inversa', {
      params: { lat: p.lat, lng: p.lng },
    })
    if (n !== consulta) return // llegó tarde: el pin ya se movió
    sugerencia.value = r.data?.texto ? r.data : null
    if (!sugerencia.value) errorDireccion.value = 'No hay datos de calle para este punto.'
  } catch (e) {
    if (n === consulta) {
      sugerencia.value = null
      errorDireccion.value = mensajeError(e)
    }
  } finally {
    if (n === consulta) buscandoDireccion.value = false
  }
}

// Se espera a que el pin quede quieto antes de consultar (al arrastrar o hacer varios clics)
watch(punto, (p) => {
  clearTimeout(temporizador)
  if (!p) return
  if (saltarSiguiente) {
    saltarSiguiente = false
    return
  }
  temporizador = setTimeout(() => buscarDireccion(p), 450)
})

function marcar(p: Punto, centrar = false) {
  punto.value = { lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) }
  if (!mapa.value) return
  if (marcador.value) marcador.value.setLatLng(p)
  else {
    marcador.value = L.marker(p, { draggable: true, icon: iconoPin(), autoPan: true })
      .addTo(mapa.value)
      .on('dragend', () => marcar(marcador.value!.getLatLng()))
  }
  if (centrar) mapa.value.flyTo(p, Math.max(mapa.value.getZoom(), 18), { duration: 0.8 })
}

// ─── Buscador (al presionar Buscar: el servicio no permite consultar por cada letra) ───
const texto = ref('')
const resultados = ref<LugarEncontrado[] | null>(null)
const buscando = ref(false)
const errorBusqueda = ref('')

async function buscar() {
  const q = texto.value.trim()
  if (q.length < 3) {
    errorBusqueda.value = 'Escriba al menos 3 letras.'
    return
  }
  buscando.value = true
  errorBusqueda.value = ''
  try {
    resultados.value = (
      await http.get<LugarEncontrado[]>('/geocodificacion/buscar', { params: { q } })
    ).data
  } catch (e) {
    resultados.value = null
    errorBusqueda.value = mensajeError(e)
  } finally {
    buscando.value = false
  }
}

function irA(l: LugarEncontrado) {
  resultados.value = null
  saltarSiguiente = true // la dirección ya vino con el resultado
  consulta++
  sugerencia.value = l
  errorDireccion.value = ''
  buscandoDireccion.value = false
  marcar({ lat: l.lat, lng: l.lng }, true)
}

function cambiarVista(v: 'satelite' | 'calles') {
  if (!mapa.value || v === vista.value) return
  mapa.value.removeLayer(capas[vista.value])
  capas[v].addTo(mapa.value)
  vista.value = v
}

/** Útil cuando la asesora está en el domicilio o negocio del cliente. */
function miUbicacion() {
  errorGps.value = ''
  if (!navigator.geolocation) {
    errorGps.value = 'Este navegador no permite obtener la ubicación.'
    return
  }
  buscandoGps.value = true
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      buscandoGps.value = false
      marcar({ lat: pos.coords.latitude, lng: pos.coords.longitude }, true)
    },
    (e) => {
      buscandoGps.value = false
      errorGps.value =
        e.code === e.PERMISSION_DENIED
          ? 'Permita el acceso a la ubicación en el navegador.'
          : 'No se pudo obtener la ubicación. Intente de nuevo.'
    },
    { enableHighAccuracy: true, timeout: 15_000 },
  )
}

function confirmar() {
  emit('elegir', punto.value, usarDireccion.value ? sugerencia.value : null)
}

let soltarModal = () => {}
onMounted(async () => {
  soltarModal = abrirModal(() => {
    if (resultados.value) resultados.value = null
    else emit('cerrar')
  })
  await nextTick()
  if (!contenedor.value) return
  const m = L.map(contenedor.value, { zoomControl: false, attributionControl: true })
  m.attributionControl.setPrefix(false)
  L.control.zoom({ position: 'bottomright' }).addTo(m)
  capas.satelite.addTo(m)
  m.setView(props.inicial ?? CENTRO_EL_ALTO, props.inicial ? 18 : 14)
  m.on('click', (e: L.LeafletMouseEvent) => {
    resultados.value = null
    marcar(e.latlng)
  })
  mapa.value = m
  if (props.inicial) {
    // Con una dirección ya escrita no hace falta consultarla de nuevo al abrir
    if (props.detalle) saltarSiguiente = true
    marcar(props.inicial)
  }
  // La ventana aparece con animación: se recalcula el tamaño al terminar
  setTimeout(() => m.invalidateSize(), 250)
})
onBeforeUnmount(() => {
  clearTimeout(temporizador)
  soltarModal()
  mapa.value?.remove()
})
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 flex items-stretch justify-center bg-tinta/60 backdrop-blur-sm sm:items-center sm:p-6"
      @mousedown.self="emit('cerrar')"
    >
      <div
        class="flex h-full w-full max-w-5xl animate-entrar flex-col overflow-hidden bg-white shadow-flotante sm:h-[88vh] sm:rounded-2xl sm:ring-1 sm:ring-slate-900/5"
        role="dialog"
        aria-modal="true"
        :aria-label="titulo"
      >
        <div class="h-1 shrink-0 bg-gradient-to-r from-marca-800 via-oro-400 to-marca-800" />
        <header class="flex shrink-0 items-start gap-4 px-5 pt-4 pb-3">
          <span
            class="grid size-10 shrink-0 place-items-center rounded-xl bg-marca-800 text-oro-300"
            ><MapPin class="size-5"
          /></span>
          <div class="min-w-0 flex-1">
            <h2 class="font-display text-lg font-semibold text-marca-950">{{ titulo }}</h2>
            <p class="text-sm text-slate-500">
              Busque la dirección o toque el mapa; puede arrastrar el pin para ajustarlo.
            </p>
          </div>
          <button class="btn-icono size-9" aria-label="Cerrar mapa" @click="emit('cerrar')">
            <X class="size-5" />
          </button>
        </header>

        <!-- Buscador de direcciones -->
        <form class="relative shrink-0 px-5 pb-3" role="search" @submit.prevent="buscar">
          <div class="flex gap-2">
            <label class="relative min-w-0 flex-1">
              <span class="sr-only">Buscar dirección o lugar</span>
              <Search
                class="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-slate-400"
              />
              <input
                v-model="texto"
                class="campo pl-11"
                placeholder="Calle, zona o lugar conocido (ej.: Av. Juan Pablo II, 16 de Julio)"
                autocomplete="off"
                maxlength="120"
              />
            </label>
            <button type="submit" class="btn-primario" :disabled="buscando">
              <LoaderCircle v-if="buscando" class="animate-spin" />
              <Search v-else />
              <span class="max-sm:sr-only">Buscar</span>
            </button>
          </div>
          <p v-if="errorBusqueda" class="error-campo">{{ errorBusqueda }}</p>

          <!-- Resultados -->
          <div
            v-if="resultados"
            class="absolute inset-x-5 top-full z-[600] -mt-1 max-h-72 overflow-y-auto rounded-xl bg-white shadow-flotante ring-1 ring-slate-900/10"
          >
            <p v-if="!resultados.length" class="px-4 py-3 text-sm text-slate-500">
              No se encontró esa dirección. Pruebe con otra forma de escribirla o marque el punto en
              el mapa.
            </p>
            <button
              v-for="(l, i) in resultados"
              :key="i"
              type="button"
              class="flex w-full items-start gap-3 px-4 py-2.5 text-left transition hover:bg-oro-50"
              @click="irA(l)"
            >
              <MapPin class="mt-0.5 size-4 shrink-0 text-oro-600" />
              <span class="min-w-0">
                <span class="block truncate text-sm font-semibold text-slate-800">{{
                  l.calle ?? l.zona ?? l.texto
                }}</span>
                <span class="block truncate text-xs text-slate-500">{{ l.texto }}</span>
              </span>
            </button>
          </div>
        </form>

        <div class="relative min-h-0 flex-1">
          <div ref="contenedor" class="mapa-ascompany size-full" />

          <!-- Controles flotantes -->
          <div class="absolute top-3 left-3 z-[500] flex flex-col gap-2">
            <div
              class="flex rounded-xl bg-white/95 p-1 shadow-lg ring-1 ring-slate-900/10 backdrop-blur"
              role="group"
              aria-label="Tipo de mapa"
            >
              <button
                class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
                :class="
                  vista === 'satelite'
                    ? 'bg-marca-900 text-oro-200'
                    : 'text-slate-600 hover:bg-slate-100'
                "
                :aria-pressed="vista === 'satelite'"
                @click="cambiarVista('satelite')"
              >
                <Globo class="size-4" /> Satélite
              </button>
              <button
                class="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
                :class="
                  vista === 'calles'
                    ? 'bg-marca-900 text-oro-200'
                    : 'text-slate-600 hover:bg-slate-100'
                "
                :aria-pressed="vista === 'calles'"
                @click="cambiarVista('calles')"
              >
                <Mapa class="size-4" /> Calles
              </button>
            </div>
            <button
              class="flex items-center gap-2 self-start rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-marca-900 shadow-lg ring-1 ring-slate-900/10 backdrop-blur transition hover:bg-oro-50"
              :disabled="buscandoGps"
              @click="miUbicacion"
            >
              <LoaderCircle v-if="buscandoGps" class="size-4 animate-spin" />
              <MiUbicacion v-else class="size-4 text-oro-600" />
              Usar mi ubicación actual
            </button>
            <p
              v-if="errorGps"
              class="max-w-60 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 shadow ring-1 ring-rose-200"
            >
              {{ errorGps }}
            </p>
          </div>
        </div>

        <footer class="shrink-0 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          <!-- Dirección del punto marcado -->
          <div v-if="punto" class="mb-3 flex items-start gap-3">
            <span
              class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-oro-100 text-oro-700"
            >
              <LoaderCircle v-if="buscandoDireccion" class="size-4 animate-spin" />
              <TriangleAlert v-else-if="errorDireccion" class="size-4" />
              <MapPin v-else class="size-4" />
            </span>
            <div class="min-w-0 flex-1">
              <p v-if="buscandoDireccion" class="text-sm text-slate-500">Buscando la dirección…</p>
              <template v-else-if="sugerencia">
                <p class="truncate text-sm font-semibold text-marca-950" :title="sugerencia.texto">
                  {{ sugerencia.texto }}
                </p>
                <label
                  class="mt-1 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600"
                >
                  <input
                    v-model="usarDireccion"
                    type="checkbox"
                    class="size-4 rounded border-slate-300 accent-marca-800"
                  />
                  {{
                    detalle
                      ? 'Reemplazar la dirección escrita por esta'
                      : 'Llenar el campo de dirección con esta'
                  }}
                </label>
              </template>
              <p v-else-if="errorDireccion" class="text-sm text-slate-500">
                {{ errorDireccion }} Puede escribir la dirección a mano.
              </p>
              <p class="text-xs text-slate-400 tabular-nums">{{ coordenadas }}</p>
            </div>
          </div>
          <p v-else class="mb-3 text-sm text-slate-400">Todavía no marcó ningún lugar.</p>

          <div class="flex flex-wrap justify-end gap-2">
            <button
              v-if="inicial"
              class="btn-fantasma text-rose-600 hover:bg-rose-50 max-sm:w-full"
              @click="emit('elegir', null, null)"
            >
              <Trash2 /> Quitar ubicación
            </button>
            <button class="btn-secundario max-sm:flex-1" @click="emit('cerrar')">Cancelar</button>
            <button
              class="btn-primario max-sm:flex-1"
              :disabled="!punto || buscandoDireccion"
              @click="confirmar"
            >
              <CircleCheck /> Usar esta ubicación
            </button>
          </div>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

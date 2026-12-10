<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { http, type Paginado } from '@/api/http'
import { ArrowRight, FileText, LoaderCircle, Search, UserRound } from '@/iconos'
import { MENU } from '@/router/menu'
import { useInterfaz } from '@/stores/interfaz'
import { useSesion } from '@/stores/sesion'
import { nombreCompleto } from '@/util/formato'

interface Opcion {
  clave: string
  grupo: string
  titulo: string
  detalle?: string
  icono: Component
  destino: RouteLocationRaw
}
interface Persona {
  id: number
  ci: string
  nombres: string
  apellidoPaterno: string | null
  apellidoMaterno: string | null
}
interface PrestamoCorto {
  id: number
  numero: string
  estado: string
  cliente: Persona
}

const interfaz = useInterfaz()
const sesion = useSesion()
const router = useRouter()

const texto = ref('')
const activa = ref(0)
const entrada = ref<HTMLInputElement | null>(null)
const buscando = ref(false)
const clientes = ref<Persona[]>([])
const prestamos = ref<PrestamoCorto[]>([])

const normal = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const paginas = computed<Opcion[]>(() =>
  MENU.flatMap((s) => s.items)
    .filter((i) => !i.permisos || sesion.tiene(...i.permisos))
    .filter((i) => !texto.value || normal(i.titulo).includes(normal(texto.value)))
    .map((i) => ({
      clave: `p-${i.ruta}`,
      grupo: 'Ir a',
      titulo: i.titulo,
      icono: i.icono,
      destino: { name: i.ruta },
    })),
)

const opciones = computed<Opcion[]>(() => [
  ...paginas.value,
  ...clientes.value.map((c) => ({
    clave: `c-${c.id}`,
    grupo: 'Clientes',
    titulo: nombreCompleto(c),
    detalle: `C.I. ${c.ci}`,
    icono: UserRound,
    destino: { name: 'cliente', params: { id: c.id } },
  })),
  ...prestamos.value.map((p) => ({
    clave: `pr-${p.id}`,
    grupo: 'Préstamos',
    titulo: p.numero,
    detalle: nombreCompleto(p.cliente),
    icono: FileText,
    destino: { name: 'prestamo', params: { id: p.id } },
  })),
])

const grupos = computed(() => {
  const mapa = new Map<string, (Opcion & { indice: number })[]>()
  opciones.value.forEach((o, indice) =>
    mapa.set(o.grupo, [...(mapa.get(o.grupo) ?? []), { ...o, indice }]),
  )
  return [...mapa.entries()]
})

let espera: ReturnType<typeof setTimeout> | undefined
watch(texto, (t) => {
  activa.value = 0
  clearTimeout(espera)
  if (t.trim().length < 2) {
    clientes.value = []
    prestamos.value = []
    return
  }
  espera = setTimeout(async () => {
    buscando.value = true
    try {
      const [c, p] = await Promise.all([
        sesion.tiene('clientes.ver')
          ? http.get<Paginado<Persona>>('/clientes', { params: { buscar: t, porPagina: 5 } })
          : null,
        sesion.tiene('prestamos.ver')
          ? http.get<Paginado<PrestamoCorto>>('/prestamos', { params: { buscar: t, porPagina: 5 } })
          : null,
      ])
      clientes.value = c?.data.datos ?? []
      prestamos.value = p?.data.datos ?? []
    } finally {
      buscando.value = false
    }
  }, 250)
})

watch(
  () => interfaz.paleta,
  async (abierta) => {
    if (!abierta) return
    texto.value = ''
    activa.value = 0
    await nextTick()
    entrada.value?.focus()
  },
)

function ir(o?: Opcion) {
  if (!o) return
  interfaz.paleta = false
  router.push(o.destino)
}

function teclas(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    activa.value = Math.min(activa.value + 1, opciones.value.length - 1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    activa.value = Math.max(activa.value - 1, 0)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    ir(opciones.value[activa.value])
  } else if (e.key === 'Escape') {
    interfaz.paleta = false
  }
}

/** Ctrl+K (o ⌘K) abre el buscador desde cualquier pantalla del panel. */
function atajo(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    interfaz.paleta = !interfaz.paleta
  }
}
onMounted(() => window.addEventListener('keydown', atajo))
onBeforeUnmount(() => window.removeEventListener('keydown', atajo))
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-from-class="opacity-0"
      enter-active-class="transition duration-150"
      leave-active-class="transition duration-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="interfaz.paleta"
        class="fixed inset-0 z-50 flex items-start justify-center bg-tinta/50 p-4 pt-[12vh] backdrop-blur-sm"
        @mousedown.self="interfaz.paleta = false"
      >
        <div
          class="w-full max-w-xl animate-entrar overflow-hidden rounded-2xl bg-white shadow-flotante ring-1 ring-tinta/10"
          role="dialog"
          aria-label="Buscador rápido"
        >
          <div class="flex items-center gap-3 border-b border-slate-100 px-4">
            <Search class="size-5 text-marca-600" />
            <input
              ref="entrada"
              v-model="texto"
              class="h-14 flex-1 bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-400"
              placeholder="Buscar pantallas, clientes o N° de crédito…"
              @keydown="teclas"
            />
            <LoaderCircle v-if="buscando" class="size-5 animate-spin text-slate-400" />
            <kbd
              class="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-500"
              >Esc</kbd
            >
          </div>

          <div class="scroll-fino max-h-[55vh] overflow-y-auto p-2">
            <template v-for="[grupo, items] in grupos" :key="grupo">
              <p
                class="px-3 pt-3 pb-1.5 text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase"
              >
                {{ grupo }}
              </p>
              <button
                v-for="o in items"
                :key="o.clave"
                class="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left"
                :class="
                  o.indice === activa
                    ? 'bg-marca-900 text-white'
                    : 'text-slate-700 hover:bg-slate-50'
                "
                @mouseenter="activa = o.indice"
                @click="ir(o)"
              >
                <span
                  class="grid size-8 place-items-center rounded-lg"
                  :class="
                    o.indice === activa ? 'bg-white/10 text-oro-300' : 'bg-marca-50 text-marca-700'
                  "
                >
                  <component :is="o.icono" class="size-[18px]" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-medium">{{ o.titulo }}</span>
                  <span
                    v-if="o.detalle"
                    class="block truncate text-xs"
                    :class="o.indice === activa ? 'text-marca-200' : 'text-slate-500'"
                    >{{ o.detalle }}</span
                  >
                </span>
                <ArrowRight v-if="o.indice === activa" class="size-4 text-oro-300" />
              </button>
            </template>
            <p
              v-if="!opciones.length && !buscando"
              class="px-3 py-10 text-center text-sm text-slate-500"
            >
              Sin resultados para "{{ texto }}"
            </p>
          </div>

          <div
            class="flex items-center gap-4 border-t border-slate-100 bg-marfil/60 px-4 py-2.5 text-[11px] text-slate-500"
          >
            <span><kbd class="font-sans font-semibold">↑ ↓</kbd> moverse</span>
            <span><kbd class="font-sans font-semibold">Enter</kbd> abrir</span>
            <span class="ml-auto"
              ><kbd class="font-sans font-semibold">Ctrl K</kbd> abrir o cerrar</span
            >
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

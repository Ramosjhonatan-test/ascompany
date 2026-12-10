<script setup lang="ts">
import { Search, UserRound } from '@/iconos'
import { ref, watch } from 'vue'
import { http, type Paginado } from '@/api/http'
import type { Persona } from '@/util/condiciones'
import { nombreCompleto } from '@/util/formato'

/** Busca un cliente o garante por C.I. o nombre y emite el elegido. */
const props = defineProps<{ tipo: 'clientes' | 'garantes'; placeholder?: string }>()
const emit = defineEmits<{ elegir: [p: Persona] }>()

const texto = ref('')
const resultados = ref<Persona[]>([])
const abierto = ref(false)
let espera: ReturnType<typeof setTimeout> | undefined

watch(texto, (t) => {
  clearTimeout(espera)
  if (t.trim().length < 2) return (resultados.value = [])
  espera = setTimeout(async () => {
    const r = await http.get<Paginado<Persona>>(`/${props.tipo}`, {
      params: { buscar: t, activo: true, porPagina: 8 },
    })
    resultados.value = r.data.datos
    abierto.value = true
  }, 300)
})

/** Espera un momento para que el clic en un resultado se registre antes de cerrar. */
const cerrarLuego = () => setTimeout(() => (abierto.value = false), 150)

function elegir(p: Persona) {
  emit('elegir', p)
  texto.value = ''
  resultados.value = []
  abierto.value = false
}
</script>

<template>
  <div class="relative">
    <Search
      class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
    />
    <input
      v-model="texto"
      class="campo pl-10"
      :placeholder="placeholder ?? 'Buscar por C.I. o nombre…'"
      @focus="abierto = true"
      @blur="cerrarLuego"
    />
    <ul
      v-if="abierto && resultados.length"
      class="absolute z-20 mt-1.5 max-h-64 w-full overflow-auto rounded-xl bg-white p-1 shadow-flotante ring-1 ring-slate-900/5"
    >
      <li v-for="p in resultados" :key="p.id">
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50"
          @mousedown.prevent="elegir(p)"
        >
          <span class="grid size-8 place-items-center rounded-full bg-marca-50 text-marca-600"
            ><UserRound class="size-4"
          /></span>
          <span>
            <span class="block font-medium text-slate-800">{{ nombreCompleto(p) }}</span>
            <span class="text-xs text-slate-500">C.I. {{ p.ci }}</span>
          </span>
        </button>
      </li>
    </ul>
    <p
      v-else-if="abierto && texto.trim().length >= 2"
      class="absolute z-20 mt-1.5 w-full rounded-xl bg-white px-4 py-3 text-sm text-slate-500 shadow-flotante ring-1 ring-slate-900/5"
    >
      Sin resultados para "{{ texto }}"
    </p>
  </div>
</template>

<script setup lang="ts">
import { Search, X } from '@/iconos'
import { computed } from 'vue'

defineProps<{ placeholder?: string }>()
const modelo = defineModel<unknown>()

/** Los filtros de las listas son genéricos; aquí siempre se trabaja con texto. */
const texto = computed({
  get: () => (typeof modelo.value === 'string' ? modelo.value : ''),
  set: (v: string) => (modelo.value = v),
})
</script>

<template>
  <div class="relative">
    <Search
      class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
    />
    <input
      v-model="texto"
      class="campo pr-9 pl-10"
      :placeholder="placeholder ?? 'Buscar…'"
      type="search"
    />
    <button
      v-if="texto"
      type="button"
      class="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
      aria-label="Limpiar"
      @click="texto = ''"
    >
      <X class="size-4" />
    </button>
  </div>
</template>

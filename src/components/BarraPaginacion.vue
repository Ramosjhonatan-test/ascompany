<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@/iconos'

defineProps<{ pagina: number; paginas: number; total: number }>()
const emit = defineEmits<{ cambiar: [pagina: number] }>()
</script>

<template>
  <div
    class="-mx-5 -mb-5 flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-sm text-slate-500"
  >
    <span
      ><strong class="font-semibold text-slate-700">{{ total }}</strong> registro(s)</span
    >
    <div v-if="paginas > 1" class="flex items-center gap-1">
      <span class="mr-2">Página {{ pagina }} de {{ paginas }}</span>
      <button
        class="btn-secundario btn-chico px-2"
        :disabled="pagina <= 1"
        aria-label="Anterior"
        @click="emit('cambiar', pagina - 1)"
      >
        <ChevronLeft />
      </button>
      <button
        class="btn-secundario btn-chico px-2"
        :disabled="pagina >= paginas"
        aria-label="Siguiente"
        @click="emit('cambiar', pagina + 1)"
      >
        <ChevronRight />
      </button>
    </div>
  </div>
</template>

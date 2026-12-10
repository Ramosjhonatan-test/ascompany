<script setup lang="ts">
import { X } from '@/iconos'
import { onBeforeUnmount, onMounted } from 'vue'
import { abrirModal } from '@/util/pilaModales'

const props = withDefaults(
  defineProps<{
    titulo: string
    descripcion?: string
    ancho?: 'sm' | 'md' | 'lg' | 'xl'
    /**
     * Si se indica, el contenido es un formulario validado (v-validar): el botón
     * type="submit" del pie lo envía y solo se llama a esta función si todo es válido.
     */
    enviar?: () => unknown
  }>(),
  { ancho: 'md', enviar: undefined },
)
const emit = defineEmits<{ cerrar: [] }>()

let liberar = () => {}
onMounted(() => (liberar = abrirModal(() => emit('cerrar'))))
onBeforeUnmount(() => liberar())

const anchos = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-tinta/50 p-4 backdrop-blur-sm sm:p-8 sm:pt-[8vh]"
      @mousedown.self="emit('cerrar')"
    >
      <div
        class="w-full animate-entrar rounded-2xl bg-white shadow-flotante ring-1 ring-slate-900/5"
        :class="anchos[ancho]"
        role="dialog"
        aria-modal="true"
      >
        <div class="h-1 rounded-t-2xl bg-gradient-to-r from-marca-800 via-oro-400 to-marca-800" />
        <header class="flex items-start justify-between gap-4 px-6 pt-5 pb-1">
          <div>
            <h2 class="font-display text-xl font-semibold text-marca-950">{{ titulo }}</h2>
            <p v-if="descripcion" class="mt-0.5 text-sm text-slate-500">{{ descripcion }}</p>
          </div>
          <button class="btn-icono -mt-1 -mr-2" aria-label="Cerrar" @click="emit('cerrar')">
            <X class="size-5" />
          </button>
        </header>
        <component :is="props.enviar ? 'form' : 'div'" v-validar @submit.prevent="props.enviar?.()">
          <div class="px-6 py-4">
            <slot />
          </div>
          <footer
            v-if="$slots.pie"
            class="flex flex-wrap justify-end gap-2 rounded-b-2xl border-t border-slate-100 bg-slate-50/80 px-6 py-3.5"
          >
            <slot name="pie" />
          </footer>
        </component>
      </div>
    </div>
  </Teleport>
</template>

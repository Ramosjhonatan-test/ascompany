<script setup lang="ts">
import { CircleAlert, CircleCheck, Info, X } from '@/iconos'
import { useAvisos } from '@/stores/avisos'

const avisos = useAvisos()
const ESTILO = {
  exito: { icono: CircleCheck, color: 'text-emerald-500' },
  error: { icono: CircleAlert, color: 'text-rose-500' },
  info: { icono: Info, color: 'text-oro-500' },
}
</script>

<template>
  <div
    class="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
    aria-live="polite"
  >
    <TransitionGroup
      enter-from-class="translate-y-2 opacity-0"
      enter-active-class="transition duration-200"
      leave-active-class="transition duration-150"
      leave-to-class="translate-x-4 opacity-0"
    >
      <div
        v-for="a in avisos.lista"
        :key="a.id"
        class="pointer-events-auto flex items-start gap-3 rounded-xl bg-white p-3.5 text-sm text-slate-700 shadow-flotante ring-1 ring-slate-900/5"
        role="status"
      >
        <component
          :is="ESTILO[a.tipo].icono"
          class="mt-0.5 size-5 shrink-0"
          :class="ESTILO[a.tipo].color"
        />
        <span class="flex-1 pt-0.5">{{ a.texto }}</span>
        <button
          class="rounded p-0.5 text-slate-400 hover:text-slate-700"
          aria-label="Cerrar"
          @click="avisos.cerrar(a.id)"
        >
          <X class="size-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

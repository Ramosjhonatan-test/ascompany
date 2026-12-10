<script setup lang="ts" generic="T extends string">
import type { Component } from 'vue'

export interface Pestana<V extends string = string> {
  valor: V
  texto: string
  icono?: Component
  contador?: number
}

defineProps<{ pestanas: Pestana<T>[] }>()
const activa = defineModel<T>({ required: true })
</script>

<template>
  <div
    class="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-900/[0.05] p-1"
    role="tablist"
  >
    <button
      v-for="p in pestanas"
      :key="p.valor"
      type="button"
      role="tab"
      :aria-selected="activa === p.valor"
      class="inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition"
      :class="
        activa === p.valor
          ? 'bg-white text-marca-950 shadow-suave ring-1 ring-slate-200/60 [&_svg]:text-oro-500'
          : 'text-slate-500 hover:text-slate-800'
      "
      @click="activa = p.valor"
    >
      <component :is="p.icono" v-if="p.icono" class="size-4" />
      {{ p.texto }}
      <span
        v-if="p.contador !== undefined"
        class="rounded-full px-1.5 text-[11px] font-semibold tabular-nums"
        :class="activa === p.valor ? 'bg-marca-900 text-oro-200' : 'bg-slate-200/70 text-slate-600'"
        >{{ p.contador }}</span
      >
    </button>
  </div>
</template>

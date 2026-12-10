<script setup lang="ts">
import { Inbox } from '@/iconos'
import type { Component } from 'vue'

defineProps<{ texto: string; detalle?: string; icono?: Component }>()
</script>

<template>
  <div class="flex flex-col items-center justify-center px-6 py-12 text-center">
    <div
      class="mb-4 grid size-14 rotate-45 place-items-center rounded-2xl bg-gradient-to-br from-marca-50 to-oro-50 text-marca-400 ring-1 ring-oro-200/70"
    >
      <component :is="icono ?? Inbox" class="size-6 -rotate-45" />
    </div>
    <p class="text-sm font-medium text-slate-700">{{ texto }}</p>
    <p v-if="detalle" class="mt-1 max-w-sm text-sm text-slate-500">{{ detalle }}</p>
    <div v-if="$slots.default" class="mt-4"><slot /></div>
  </div>
</template>

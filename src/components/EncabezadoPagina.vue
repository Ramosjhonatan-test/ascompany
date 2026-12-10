<script setup lang="ts">
import { ArrowLeft } from '@/iconos'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

defineProps<{
  titulo: string
  descripcion?: string
  /** Rótulo dorado sobre el título (sección del sistema) */
  rotulo?: string
  volver?: { a: RouteLocationRaw; texto: string }
}>()
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-4">
    <div class="min-w-0">
      <RouterLink
        v-if="volver"
        :to="volver.a"
        class="group mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-marca-900"
      >
        <ArrowLeft class="size-4 transition group-hover:-translate-x-0.5" /> {{ volver.texto }}
      </RouterLink>
      <p v-else-if="rotulo" class="rotulo mb-1.5 flex items-center gap-2">
        <span class="h-px w-6 bg-gradient-to-r from-oro-500 to-transparent" />{{ rotulo }}
      </p>
      <div class="flex flex-wrap items-center gap-3">
        <!-- Rombo del emblema como marca del título -->
        <span
          class="size-2.5 shrink-0 rotate-45 rounded-[2px] bg-gradient-to-br from-oro-300 to-oro-600 shadow-[0_0_0_3px_rgb(220_173_71/0.18)]"
          aria-hidden="true"
        />
        <h1 class="titulo-pagina">{{ titulo }}</h1>
        <slot name="insignia" />
      </div>
      <p v-if="descripcion || $slots.descripcion" class="mt-1.5 text-sm text-slate-500">
        <slot name="descripcion">{{ descripcion }}</slot>
      </p>
    </div>
    <div v-if="$slots.default" class="flex flex-wrap items-center gap-2">
      <slot />
    </div>
  </div>
</template>

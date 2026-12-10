<script setup lang="ts">
import { ArrowLeft, Compass } from '@/iconos'
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="grid min-h-screen place-items-center bg-slate-50 px-6">
    <div class="text-center">
      <div
        class="mx-auto grid size-14 place-items-center rounded-2xl bg-marca-50 text-marca-600 ring-1 ring-marca-100"
      >
        <Compass class="size-7" />
      </div>
      <p class="mt-6 text-sm font-semibold text-marca-600">Error 404</p>
      <h1 class="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        Página no encontrada
      </h1>
      <p class="mt-2 text-slate-500">La dirección que buscó no existe o fue movida.</p>
      <RouterLink to="/" class="btn-primario mt-8"><ArrowLeft /> Volver al inicio</RouterLink>
    </div>
  </main>
</template>

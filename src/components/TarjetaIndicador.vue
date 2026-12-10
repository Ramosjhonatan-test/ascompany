<script setup lang="ts">
import type { Component } from 'vue'
import CifraMonto from '@/components/CifraMonto.vue'
import RosetaGuilloche from '@/components/RosetaGuilloche.vue'

withDefaults(
  defineProps<{
    titulo: string
    valor: string
    detalle?: string
    icono?: Component
    tono?: 'marca' | 'exito' | 'alerta' | 'peligro' | 'neutro'
    alerta?: boolean
  }>(),
  { tono: 'marca' },
)

const TONOS = {
  marca: 'bg-marca-800 text-oro-300 shadow-[0_8px_16px_-8px_rgb(8_28_65/0.7)]',
  exito: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100',
  alerta: 'bg-oro-50 text-oro-600 ring-1 ring-oro-200',
  peligro: 'bg-rose-50 text-rose-600 ring-1 ring-rose-100',
  neutro: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
}
</script>

<template>
  <div
    class="tarjeta group relative overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-realce"
  >
    <!-- Papel de seguridad: roseta grabada muy tenue -->
    <RosetaGuilloche
      class="pointer-events-none absolute -right-12 -bottom-14 size-44 text-slate-200/70 transition duration-700 group-hover:rotate-12 group-hover:text-oro-200/80"
      :lineas="12"
    />
    <div class="relative flex items-start justify-between gap-3">
      <p class="pt-1 text-[13px] font-semibold text-slate-500">{{ titulo }}</p>
      <div
        v-if="icono"
        class="grid size-10 shrink-0 place-items-center rounded-xl"
        :class="TONOS[alerta ? 'peligro' : tono]"
      >
        <component :is="icono" class="size-5" />
      </div>
    </div>
    <p
      class="relative mt-2 text-[1.7rem] leading-tight"
      :class="alerta ? 'text-rose-600' : 'text-marca-950'"
    >
      <CifraMonto :valor="valor" />
    </p>
    <p v-if="detalle" class="relative mt-1 text-xs text-slate-500">{{ detalle }}</p>
  </div>
</template>

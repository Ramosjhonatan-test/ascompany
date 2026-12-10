<script setup lang="ts">
import emblema from '@/assets/marca/logo-160.webp'

withDefaults(defineProps<{ claro?: boolean; compacto?: boolean; tamano?: 'sm' | 'md' | 'lg' }>(), {
  claro: false,
  compacto: false,
  tamano: 'md',
})

const TAMANOS = { sm: 'size-9', md: 'size-11', lg: 'size-14' }
</script>

<template>
  <div class="flex items-center gap-3">
    <img
      :src="emblema"
      alt="ASCOMPANY S.R.L."
      class="shrink-0 object-contain drop-shadow-[0_4px_10px_rgb(198_144_43/0.35)]"
      :class="TAMANOS[tamano]"
      width="44"
      height="44"
    />
    <div v-if="!compacto" class="min-w-0 leading-none">
      <p
        class="font-display text-[17px] font-semibold tracking-wide"
        :class="claro ? 'text-white' : 'text-marca-950'"
      >
        ASCOMPANY
      </p>
      <p
        class="mt-1 text-[10px] font-semibold tracking-[0.28em] uppercase"
        :class="claro ? 'text-oro-300' : 'text-oro-600'"
      >
        S.R.L. · El Alto
      </p>
    </div>
  </div>
</template>

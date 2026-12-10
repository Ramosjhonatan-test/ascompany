<script setup lang="ts">
import emblema from '@/assets/marca/logo-480.webp'

withDefaults(defineProps<{ clase?: string }>(), { clase: 'w-56' })

/** El destello solo se pinta sobre la forma del emblema. */
const mascara = {
  maskImage: `url(${emblema})`,
  WebkitMaskImage: `url(${emblema})`,
  maskSize: 'contain',
  WebkitMaskSize: 'contain',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
}
</script>

<template>
  <!-- Emblema de la empresa con halo y un destello dorado que lo recorre -->
  <div class="relative isolate" :class="clase">
    <div class="absolute inset-[12%] -z-10 rounded-full bg-oro-400/25 blur-3xl" />
    <div class="absolute inset-[18%] -z-10 rotate-45 rounded-[2.5rem] border border-oro-300/20" />
    <div class="absolute inset-[6%] -z-10 rotate-45 rounded-[3rem] border border-oro-300/10" />
    <img
      :src="emblema"
      alt="Emblema ASCOMPANY S.R.L."
      class="w-full drop-shadow-[0_24px_40px_rgb(0_0_0/0.45)]"
      width="480"
      height="470"
    />
    <div class="pointer-events-none absolute inset-0 overflow-hidden" :style="mascara">
      <div
        class="absolute inset-y-0 -left-1/3 w-1/3 animate-brillo bg-gradient-to-r from-transparent via-white/70 to-transparent"
      />
    </div>
  </div>
</template>

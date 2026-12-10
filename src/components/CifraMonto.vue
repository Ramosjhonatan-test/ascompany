<script setup lang="ts">
import { computed } from 'vue'

/**
 * Monto "estilo billete": la moneda pequeña en dorado, los enteros destacados
 * y los centavos más tenues. Acepta el texto ya formateado ("Bs 27.603,96", "0,00 %", "3").
 */
const props = withDefaults(defineProps<{ valor: string; claro?: boolean }>(), { claro: false })

const partes = computed(() => {
  const m = props.valor.trim().match(/^(Bs\.?)?\s*(-?[\d.]+)(,\d+)?\s*(%)?$/)
  if (!m) return null
  return { moneda: m[1] ?? '', entero: m[2]!, decimales: m[3] ?? '', sufijo: m[4] ?? '' }
})
</script>

<template>
  <span
    v-if="partes"
    class="inline-flex items-baseline font-display font-semibold whitespace-nowrap tabular-nums"
  >
    <span
      v-if="partes.moneda"
      class="mr-1 self-start pt-[0.18em] text-[0.48em] font-bold tracking-wide"
      :class="claro ? 'text-oro-300' : 'text-oro-600'"
      >{{ partes.moneda }}</span
    >
    <span>{{ partes.entero }}</span>
    <span
      v-if="partes.decimales"
      class="text-[0.62em]"
      :class="claro ? 'opacity-60' : 'opacity-45'"
      >{{ partes.decimales }}</span
    >
    <span
      v-if="partes.sufijo"
      class="ml-0.5 text-[0.55em]"
      :class="claro ? 'text-oro-300' : 'text-oro-600'"
      >{{ partes.sufijo }}</span
    >
  </span>
  <span v-else class="font-display font-semibold tabular-nums">{{ valor }}</span>
</template>

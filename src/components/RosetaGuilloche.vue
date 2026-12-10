<script setup lang="ts">
/**
 * Roseta guilloché: el grabado de líneas entrelazadas de billetes y títulos valores.
 * Se dibuja con curvas polares desfasadas; el color se hereda (currentColor).
 */
const props = withDefaults(defineProps<{ lineas?: number; petalos?: number; grosor?: number }>(), {
  lineas: 18,
  petalos: 12,
  grosor: 0.35,
})

function curva(fase: number, radio: number, amplitud: number) {
  const pasos = 360
  let d = ''
  for (let i = 0; i <= pasos; i++) {
    const t = (i / pasos) * Math.PI * 2
    const r =
      radio +
      amplitud * Math.sin(props.petalos * t + fase) * Math.cos((props.petalos / 2) * t - fase / 3)
    d += `${i ? 'L' : 'M'}${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`
  }
  return d + 'Z'
}

// Tres bandas concéntricas, cada una con líneas desfasadas que se entretejen
const trazos = [
  ...Array.from({ length: props.lineas }, (_, k) =>
    curva((k / props.lineas) * Math.PI * 2, 78, 16),
  ),
  ...Array.from({ length: props.lineas }, (_, k) =>
    curva((k / props.lineas) * Math.PI * 2 + 0.4, 48, 11),
  ),
  ...Array.from({ length: Math.round(props.lineas / 2) }, (_, k) =>
    curva((k / props.lineas) * Math.PI * 4, 22, 7),
  ),
]
</script>

<template>
  <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" aria-hidden="true">
    <circle r="97" :stroke-width="grosor * 1.6" />
    <circle r="94" :stroke-width="grosor" />
    <path v-for="(d, i) in trazos" :key="i" :d="d" :stroke-width="grosor" />
  </svg>
</template>

<script setup lang="ts">
import { Expediente, SelloOk } from '@/iconos'
import type { ResumenExpediente } from '@/util/documentos'

defineProps<{ resumen?: ResumenExpediente | null }>()
</script>

<template>
  <span
    v-if="resumen"
    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums ring-1"
    :class="
      resumen.completo
        ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
        : resumen.cumplidos
          ? 'bg-oro-50 text-oro-700 ring-oro-200/70'
          : 'bg-slate-50 text-slate-500 ring-slate-200'
    "
    :title="resumen.completo ? 'Expediente completo' : `Falta: ${resumen.faltantes.join(', ')}`"
  >
    <SelloOk v-if="resumen.completo" class="size-3.5" />
    <Expediente v-else class="size-3.5" />
    {{ resumen.completo ? 'Completo' : `${resumen.cumplidos}/${resumen.obligatorios}` }}
  </span>
</template>

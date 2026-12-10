<script setup lang="ts">
import type { Condiciones } from '@/util/condiciones'
import { FRECUENCIAS, SISTEMAS } from '@/util/formato'

const modelo = defineModel<Condiciones>({ required: true })
defineProps<{ conFechas?: boolean }>()
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-6">
    <label class="sm:col-span-2">
      <span class="etiqueta">Monto *</span>
      <span class="relative block">
        <span
          class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-slate-400"
          >Bs</span
        >
        <input
          v-model="modelo.monto"
          type="number"
          min="1"
          step="0.01"
          class="campo pl-10 tabular-nums"
          required
        />
      </span>
    </label>
    <label class="sm:col-span-2">
      <span class="etiqueta">Tasa efectiva mensual *</span>
      <span class="relative block">
        <input
          v-model="modelo.tasaMensualPct"
          type="number"
          min="0"
          max="100"
          step="0.0001"
          class="campo pr-9 tabular-nums"
          required
        />
        <span
          class="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-slate-400"
          >%</span
        >
      </span>
    </label>
    <label class="sm:col-span-2">
      <span class="etiqueta">Tipo de cuota *</span>
      <select v-model="modelo.sistema" class="campo">
        <option v-for="(n, k) in SISTEMAS" :key="k" :value="k">{{ n }}</option>
      </select>
    </label>
    <label class="sm:col-span-3">
      <span class="etiqueta">Frecuencia de pago *</span>
      <select v-model="modelo.frecuencia" class="campo">
        <option v-for="(f, k) in FRECUENCIAS" :key="k" :value="k">{{ f.nombre }}</option>
      </select>
    </label>
    <label class="sm:col-span-3">
      <span class="etiqueta">Número de cuotas *</span>
      <input
        v-model="modelo.numeroCuotas"
        type="number"
        min="1"
        max="520"
        step="1"
        class="campo tabular-nums"
        required
      />
    </label>

    <div class="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70 sm:col-span-6">
      <p class="text-[13px] font-medium text-slate-700">Costos y/o seguro de desgravamen</p>
      <p class="text-xs text-slate-500">Se reparten en partes iguales entre las cuotas.</p>
      <div class="mt-3 grid gap-4 sm:grid-cols-2">
        <label>
          <span class="etiqueta">Monto fijo total</span>
          <span class="relative block">
            <span
              class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-slate-400"
              >Bs</span
            >
            <input
              v-model="modelo.costoFijoTotal"
              type="number"
              min="0"
              step="0.01"
              class="campo pl-10"
              placeholder="0,00"
            />
          </span>
        </label>
        <label>
          <span class="etiqueta">Tasa adicional por periodo</span>
          <span class="relative block">
            <input
              v-model="modelo.tasaAdicionalPct"
              type="number"
              min="0"
              max="100"
              step="0.0001"
              class="campo pr-9"
              placeholder="0"
            />
            <span
              class="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-slate-400"
              >%</span
            >
          </span>
        </label>
      </div>
    </div>

    <template v-if="conFechas">
      <label class="sm:col-span-3">
        <span class="etiqueta">Fecha de desembolso</span>
        <input v-model="modelo.fechaDesembolso" type="date" class="campo" />
      </label>
      <label class="sm:col-span-3">
        <span class="etiqueta"
          >Fecha de la primera cuota
          <span class="font-normal text-slate-400">(opcional)</span></span
        >
        <input
          v-model="modelo.fechaPrimeraCuota"
          type="date"
          class="campo"
          :min="modelo.fechaDesembolso || undefined"
        />
      </label>
    </template>
  </div>
</template>

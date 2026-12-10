<script setup lang="ts">
import { MapPin, X } from '@/iconos'
import { computed, ref } from 'vue'
import MapaSelector from '@/components/MapaSelector.vue'
import { aPunto, textoCoordenadas, type DireccionSugerida, type Punto } from '@/util/mapa'

/** Dirección escrita + ubicación exacta elegida en el mapa satelital. */
const props = defineProps<{
  etiqueta: string
  tituloMapa: string
  /** El formulario tiene un campo Zona aparte: la zona va ahí y no en la dirección */
  conZona?: boolean
}>()
const direccion = defineModel<string>({ default: '' })
const latitud = defineModel<string>('latitud', { default: '' })
const longitud = defineModel<string>('longitud', { default: '' })
const zona = defineModel<string>('zona', { default: '' })

const abierto = ref(false)
const punto = computed(() => aPunto(latitud.value, longitud.value))
const idCampo = `dir-${Math.random().toString(36).slice(2, 8)}`

const autocompletado = ref(false)

function elegir(p: Punto | null, d: DireccionSugerida | null) {
  latitud.value = p ? String(p.lat) : ''
  longitud.value = p ? String(p.lng) : ''
  if (p && d) {
    if (props.conZona) {
      // Calle y ciudad en la dirección; la zona en su propio campo (si estaba vacío)
      direccion.value = [d.calle, d.ciudad].filter(Boolean).join(', ') || d.texto
      if (d.zona && !zona.value.trim()) zona.value = d.zona
    } else direccion.value = d.texto
    autocompletado.value = true
  }
  abierto.value = false
}
</script>

<template>
  <div>
    <label :for="idCampo" class="etiqueta">{{ props.etiqueta }}</label>
    <div class="relative">
      <input
        :id="idCampo"
        v-model="direccion"
        class="campo pr-12"
        maxlength="255"
        :class="autocompletado ? 'animate-[brillo-campo_1.6s_ease-out]' : ''"
        @animationend="autocompletado = false"
      />
      <button
        type="button"
        class="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg transition"
        :class="
          punto
            ? 'bg-marca-900 text-oro-300 hover:bg-marca-800'
            : 'text-slate-400 hover:bg-oro-50 hover:text-oro-600'
        "
        :aria-label="punto ? 'Cambiar ubicación en el mapa' : 'Elegir ubicación en el mapa'"
        :title="punto ? 'Cambiar ubicación en el mapa' : 'Elegir en el mapa satelital'"
        @click="abierto = true"
      >
        <MapPin class="size-4.5" />
      </button>
    </div>
    <p v-if="punto" class="mt-1.5 flex items-center gap-1.5 text-xs">
      <span
        class="inline-flex items-center gap-1 rounded-full bg-oro-50 px-2 py-0.5 font-medium text-oro-700 ring-1 ring-oro-200/70"
      >
        <MapPin class="size-3.5" weight="fill" /> Ubicación marcada
      </span>
      <button
        type="button"
        class="text-slate-400 tabular-nums underline-offset-2 hover:text-marca-800 hover:underline"
        @click="abierto = true"
      >
        {{ textoCoordenadas(punto) }}
      </button>
      <button
        type="button"
        class="grid size-5 place-items-center rounded text-slate-400 hover:bg-rose-50 hover:text-rose-600"
        aria-label="Quitar ubicación"
        @click="elegir(null, null)"
      >
        <X class="size-3.5" />
      </button>
    </p>
    <button
      v-else
      type="button"
      class="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-marca-600 hover:text-marca-900"
      @click="abierto = true"
    >
      <MapPin class="size-3.5" /> Marcar en el mapa satelital
    </button>

    <MapaSelector
      v-if="abierto"
      :titulo="tituloMapa"
      :inicial="punto"
      :detalle="direccion || undefined"
      @elegir="elegir"
      @cerrar="abierto = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ComoLlegar } from '@/iconos'
import L from 'leaflet'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { capaSatelital, enlaceComoLlegar, iconoPin, type Lugar } from '@/util/mapa'

/** Mapa satelital pequeño con el domicilio y el negocio del cliente. */
const props = defineProps<{ lugares: Lugar[] }>()

const contenedor = ref<HTMLDivElement>()
let mapa: L.Map | null = null
let grupo: L.LayerGroup | null = null

function dibujar() {
  if (!mapa || !grupo) return
  grupo.clearLayers()
  const puntos = props.lugares.map((l, i) => {
    L.marker(l.punto, { icon: iconoPin(i === 0 ? 'marino' : 'oro', l.nombre) })
      // Texto, no HTML: la dirección la escribe el usuario
      .bindTooltip(
        Object.assign(document.createElement('span'), { textContent: l.direccion ?? l.nombre }),
      )
      .addTo(grupo!)
    return L.latLng(l.punto)
  })
  if (puntos.length === 1) mapa.setView(puntos[0]!, 17)
  else if (puntos.length > 1)
    // Más margen arriba: la etiqueta va encima del pin
    mapa.fitBounds(L.latLngBounds(puntos), {
      paddingTopLeft: [40, 70],
      paddingBottomRight: [40, 30],
      maxZoom: 18,
    })
}

onMounted(() => {
  if (!contenedor.value) return
  mapa = L.map(contenedor.value, { scrollWheelZoom: false, zoomControl: true })
  mapa.attributionControl.setPrefix(false)
  capaSatelital().addTo(mapa)
  grupo = L.layerGroup().addTo(mapa)
  dibujar()
})
watch(() => props.lugares, dibujar, { deep: true })
onBeforeUnmount(() => mapa?.remove())
</script>

<template>
  <div class="overflow-hidden rounded-xl ring-1 ring-slate-200">
    <div ref="contenedor" class="mapa-ascompany h-52 w-full" />
    <ul class="divide-y divide-slate-100 bg-white">
      <li v-for="(l, i) in lugares" :key="l.clave" class="flex items-center gap-3 px-3 py-2">
        <span
          class="size-2.5 shrink-0 rounded-full ring-2 ring-white"
          :class="i === 0 ? 'bg-marca-800' : 'bg-oro-500'"
        />
        <span class="min-w-0 flex-1 text-xs">
          <span class="block font-medium text-slate-800">{{ l.nombre }}</span>
          <span v-if="l.direccion" class="block truncate text-slate-500">{{ l.direccion }}</span>
        </span>
        <a
          :href="enlaceComoLlegar(l.punto)"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-marca-700 transition hover:bg-oro-50 hover:text-marca-900"
          ><ComoLlegar class="size-3.5" /> Cómo llegar</a
        >
      </li>
    </ul>
  </div>
</template>

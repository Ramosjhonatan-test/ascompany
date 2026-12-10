<script setup lang="ts">
import { Download, FileSpreadsheet, FileText, LoaderCircle, TriangleAlert, Wallet } from '@/iconos'
import { reactive, ref } from 'vue'
import { abrirArchivo } from '@/api/http'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import { useAvisos } from '@/stores/avisos'
import { hoyISO } from '@/util/formato'

const avisos = useAvisos()
const rango = reactive({ desde: `${hoyISO().slice(0, 8)}01`, hasta: hoyISO() })
const generando = ref('')

async function descargar(
  clave: string,
  ruta: string,
  nombre?: string,
  params?: Record<string, unknown>,
) {
  generando.value = clave
  try {
    await abrirArchivo(ruta, nombre, params)
  } catch (e) {
    avisos.error(e)
  } finally {
    generando.value = ''
  }
}

const reportes = [
  {
    clave: 'cartera',
    titulo: 'Cartera de créditos',
    icono: Wallet,
    tono: 'bg-marca-50 text-marca-600 ring-marca-100',
    detalle: 'Todos los préstamos activos con su saldo, atraso y categoría.',
    pdf: '/reportes/cartera.pdf',
    excel: '/reportes/cartera.xlsx',
    nombre: 'cartera.xlsx',
  },
  {
    clave: 'mora',
    titulo: 'Cartera en mora',
    icono: TriangleAlert,
    tono: 'bg-rose-50 text-rose-600 ring-rose-100',
    detalle: 'Préstamos con cuotas vencidas, del más atrasado al menos atrasado.',
    pdf: '/reportes/mora.pdf',
    excel: '/reportes/mora.xlsx',
    nombre: 'cartera-mora.xlsx',
  },
]
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Reportes"
      descripcion="Descargue la información para la gerencia en PDF o Excel."
    />

    <div class="grid gap-5 md:grid-cols-2">
      <div v-for="r in reportes" :key="r.clave" class="tarjeta flex flex-col">
        <div class="flex items-start gap-4">
          <div class="grid size-11 shrink-0 place-items-center rounded-xl ring-1" :class="r.tono">
            <component :is="r.icono" class="size-5" />
          </div>
          <div>
            <h2 class="titulo-seccion">{{ r.titulo }}</h2>
            <p class="mt-1 text-sm text-slate-500">{{ r.detalle }}</p>
          </div>
        </div>
        <div class="mt-5 flex gap-2 border-t border-slate-100 pt-4">
          <button
            class="btn-secundario flex-1"
            :disabled="generando === `${r.clave}-pdf`"
            @click="descargar(`${r.clave}-pdf`, r.pdf)"
          >
            <LoaderCircle v-if="generando === `${r.clave}-pdf`" class="animate-spin" /><FileText
              v-else
              class="text-rose-500"
            />
            PDF
          </button>
          <button
            class="btn-secundario flex-1"
            :disabled="generando === `${r.clave}-xlsx`"
            @click="descargar(`${r.clave}-xlsx`, r.excel, r.nombre)"
          >
            <LoaderCircle
              v-if="generando === `${r.clave}-xlsx`"
              class="animate-spin"
            /><FileSpreadsheet v-else class="text-emerald-600" /> Excel
          </button>
        </div>
      </div>
    </div>

    <div class="tarjeta">
      <div class="flex items-start gap-4">
        <div
          class="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100"
        >
          <FileSpreadsheet class="size-5" />
        </div>
        <div>
          <h2 class="titulo-seccion">Reportes por periodo</h2>
          <p class="mt-1 text-sm text-slate-500">
            Pagos recibidos y préstamos solicitados entre dos fechas, en Excel.
          </p>
        </div>
      </div>
      <div class="mt-5 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
        <label
          ><span class="etiqueta">Desde</span
          ><input v-model="rango.desde" type="date" class="campo"
        /></label>
        <label
          ><span class="etiqueta">Hasta</span
          ><input v-model="rango.hasta" type="date" class="campo"
        /></label>
        <button
          class="btn-primario"
          :disabled="generando === 'pagos'"
          @click="
            descargar(
              'pagos',
              '/reportes/pagos.xlsx',
              `pagos-${rango.desde}-a-${rango.hasta}.xlsx`,
              rango,
            )
          "
        >
          <LoaderCircle v-if="generando === 'pagos'" class="animate-spin" /><Download v-else />
          Pagos recibidos
        </button>
        <button
          class="btn-secundario"
          :disabled="generando === 'prestamos'"
          @click="
            descargar(
              'prestamos',
              '/reportes/prestamos.xlsx',
              `prestamos-${rango.desde}-a-${rango.hasta}.xlsx`,
              rango,
            )
          "
        >
          <LoaderCircle v-if="generando === 'prestamos'" class="animate-spin" /><Download v-else />
          Préstamos solicitados
        </button>
      </div>
    </div>
    <p class="text-sm text-slate-500">
      El plan de pagos, el estado de cuenta y los recibos se imprimen desde la ficha de cada
      préstamo.
    </p>
  </div>
</template>

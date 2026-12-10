<script setup lang="ts">
import { ChevronDown, ScrollText } from '@/iconos'
import { onMounted, ref } from 'vue'
import BarraPaginacion from '@/components/BarraPaginacion.vue'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import { useLista } from '@/composables/useLista'
import { fechaHora } from '@/util/formato'

interface Registro {
  id: string
  fecha: string
  accion: string
  entidad: string
  entidadId: string | null
  detalle: Record<string, unknown> | null
  ip: string | null
  usuario: { username: string; nombres: string; apellidos: string } | null
}

const ACCIONES = [
  'CREAR',
  'ACTUALIZAR',
  'ELIMINAR',
  'LOGIN',
  'LOGIN_FALLIDO',
  'CAMBIAR_PASSWORD',
  'APROBAR',
  'RECHAZAR',
  'DESEMBOLSAR',
  'REPROGRAMAR',
  'ANULAR',
  'REGISTRAR_PAGO',
  'ANULAR_PAGO',
  'CONSULTA_CLIENTE',
  'CONSULTA_CLIENTE_FALLIDA',
]
const ENTIDADES = [
  'Usuario',
  'Rol',
  'Cliente',
  'Garante',
  'EvaluacionCrediticia',
  'Prestamo',
  'Pago',
  'GestionCobranza',
  'Producto',
  'TramoMora',
  'Feriado',
  'Parametro',
]

const { datos, total, paginas, cargando, filtros, cargar } = useLista<Registro>(
  '/bitacora',
  { accion: '', entidad: '', desde: '', hasta: '' },
  50,
)
const abierto = ref<string | null>(null)
onMounted(cargar)

const tono = (a: string) =>
  a.includes('FALLID')
    ? 'bg-rose-50 text-rose-700 ring-rose-200'
    : a.startsWith('ANULAR') || a === 'ELIMINAR' || a === 'RECHAZAR'
      ? 'bg-orange-50 text-orange-700 ring-orange-200'
      : a === 'REGISTRAR_PAGO' || a === 'APROBAR' || a === 'DESEMBOLSAR'
        ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
        : a === 'LOGIN' || a.startsWith('CONSULTA')
          ? 'bg-sky-50 text-sky-700 ring-sky-200'
          : 'bg-slate-50 text-slate-700 ring-slate-200'
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Bitácora de operaciones"
      descripcion="Quién hizo qué, cuándo y desde qué dirección IP."
    />
    <div class="tarjeta">
      <div class="grid gap-3 pb-4 sm:grid-cols-4">
        <select v-model="filtros.accion" class="campo">
          <option value="">Todas las acciones</option>
          <option v-for="a in ACCIONES" :key="a">{{ a }}</option>
        </select>
        <select v-model="filtros.entidad" class="campo">
          <option value="">Todos los registros</option>
          <option v-for="e in ENTIDADES" :key="e">{{ e }}</option>
        </select>
        <input v-model="filtros.desde" type="date" class="campo" aria-label="Desde" />
        <input v-model="filtros.hasta" type="date" class="campo" aria-label="Hasta" />
      </div>
      <div class="contenedor-tabla">
        <table v-if="datos.length" class="tabla">
          <thead>
            <tr>
              <th>Fecha y hora</th>
              <th>Usuario</th>
              <th>Acción</th>
              <th>Registro</th>
              <th>IP</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <template v-for="b in datos" :key="b.id">
              <tr>
                <td class="whitespace-nowrap text-slate-500 tabular-nums">
                  {{ fechaHora(b.fecha) }}
                </td>
                <td>{{ b.usuario ? b.usuario.username : 'Público' }}</td>
                <td>
                  <span
                    class="rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-inset"
                    :class="tono(b.accion)"
                    >{{ b.accion }}</span
                  >
                </td>
                <td class="text-slate-600">
                  {{ b.entidad
                  }}<span v-if="b.entidadId" class="text-slate-400"> #{{ b.entidadId }}</span>
                </td>
                <td class="font-mono text-xs text-slate-500">{{ b.ip ?? '' }}</td>
                <td class="w-10">
                  <button
                    v-if="b.detalle"
                    class="btn-icono size-8"
                    :aria-label="abierto === b.id ? 'Ocultar detalle' : 'Ver detalle'"
                    @click="abierto = abierto === b.id ? null : b.id"
                  >
                    <ChevronDown
                      class="size-4 transition"
                      :class="abierto === b.id ? 'rotate-180' : ''"
                    />
                  </button>
                </td>
              </tr>
              <tr v-if="abierto === b.id">
                <td colspan="6" class="bg-slate-50">
                  <pre
                    class="overflow-x-auto rounded-lg bg-tinta p-3 font-mono text-xs whitespace-pre-wrap text-slate-200"
                    >{{ JSON.stringify(b.detalle, null, 2) }}</pre>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
        <EstadoVacio v-else-if="!cargando" :icono="ScrollText" texto="Sin registros" />
      </div>
      <BarraPaginacion
        :pagina="Number(filtros.pagina)"
        :paginas="paginas"
        :total="total"
        @cambiar="filtros.pagina = $event"
      />
    </div>
  </div>
</template>

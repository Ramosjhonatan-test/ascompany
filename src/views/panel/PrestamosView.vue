<script setup lang="ts">
import { FilePlus2, FileText } from '@/iconos'
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { http } from '@/api/http'
import BarraPaginacion from '@/components/BarraPaginacion.vue'
import CampoBusqueda from '@/components/CampoBusqueda.vue'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import InsigniaEstado from '@/components/InsigniaEstado.vue'
import { useLista } from '@/composables/useLista'
import { useSesion } from '@/stores/sesion'
import { bs, fecha, FRECUENCIAS, nombreCompleto } from '@/util/formato'

interface Prestamo {
  id: number
  numero: string
  monto: string
  saldoCapital: string
  estado: string
  frecuencia: string
  numeroCuotas: number
  fechaSolicitud: string
  fechaDesembolso: string | null
  cliente: {
    id: number
    ci: string
    nombres: string
    apellidoPaterno: string | null
    apellidoMaterno: string | null
  }
  producto: { codigo: string; nombre: string }
  asesor: { nombres: string; apellidos: string }
}

const sesion = useSesion()
const router = useRouter()
const ruta = useRoute()
const { datos, total, paginas, cargando, filtros, cargar } = useLista<Prestamo>('/prestamos', {
  estado: typeof ruta.query.estado === 'string' ? ruta.query.estado : '',
  productoId: '',
  asesorId: '',
})
const productos = ref<{ id: number; nombre: string }[]>([])
const asesores = ref<{ id: number; nombres: string; apellidos: string }[]>([])

const RAPIDOS = [
  { valor: '', texto: 'Todos' },
  { valor: 'SOLICITADO,APROBADO', texto: 'Por atender' },
  { valor: 'VIGENTE,REPROGRAMADO', texto: 'Activos' },
  { valor: 'CANCELADO', texto: 'Cancelados' },
]

onMounted(async () => {
  cargar()
  const [p, a] = await Promise.all([
    http.get('/configuracion/productos'),
    http.get('/usuarios/asesores'),
  ])
  productos.value = p.data
  asesores.value = a.data
})
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Préstamos"
      descripcion="Solicitudes, créditos vigentes y su historial."
    >
      <RouterLink
        v-if="sesion.tiene('prestamos.crear')"
        :to="{ name: 'prestamo-nuevo' }"
        class="btn-primario"
        ><FilePlus2 /> Nuevo préstamo</RouterLink
      >
    </EncabezadoPagina>

    <div class="flex flex-wrap gap-2">
      <button
        v-for="r in RAPIDOS"
        :key="r.valor"
        class="rounded-full px-3.5 py-1.5 text-sm font-medium transition"
        :class="
          filtros.estado === r.valor
            ? 'bg-slate-900 text-white'
            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
        "
        @click="filtros.estado = r.valor"
      >
        {{ r.texto }}
      </button>
    </div>

    <div class="tarjeta">
      <div class="grid gap-3 pb-4 sm:grid-cols-4">
        <CampoBusqueda
          v-model="filtros.buscar"
          class="sm:col-span-2"
          placeholder="N° de crédito, C.I. o nombre"
        />
        <select v-model="filtros.productoId" class="campo">
          <option value="">Todos los productos</option>
          <option v-for="p in productos" :key="p.id" :value="p.id">{{ p.nombre }}</option>
        </select>
        <select v-model="filtros.asesorId" class="campo">
          <option value="">Todos los asesores</option>
          <option v-for="a in asesores" :key="a.id" :value="a.id">
            {{ a.nombres }} {{ a.apellidos }}
          </option>
        </select>
      </div>
      <div class="contenedor-tabla">
        <table v-if="datos.length" class="tabla">
          <thead>
            <tr>
              <th>N° Crédito</th>
              <th>Cliente</th>
              <th>Producto</th>
              <th class="num">Monto</th>
              <th>Plazo</th>
              <th>Desembolso</th>
              <th class="num">Saldo capital</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="p in datos"
              :key="p.id"
              class="cursor-pointer"
              @click="router.push({ name: 'prestamo', params: { id: p.id } })"
            >
              <td class="whitespace-nowrap">
                <RouterLink
                  :to="{ name: 'prestamo', params: { id: p.id } }"
                  class="enlace tabular-nums"
                  @click.stop
                  >{{ p.numero }}</RouterLink
                >
              </td>
              <td>
                <span class="block font-medium text-slate-900">{{
                  nombreCompleto(p.cliente)
                }}</span>
                <span class="text-xs text-slate-400"
                  >C.I. {{ p.cliente.ci }} · {{ p.asesor.nombres }}</span
                >
              </td>
              <td class="text-slate-500">{{ p.producto.nombre }}</td>
              <td class="num font-medium">{{ bs(p.monto) }}</td>
              <td class="whitespace-nowrap text-slate-500">
                {{ p.numeroCuotas }} {{ FRECUENCIAS[p.frecuencia]?.plural }}
              </td>
              <td class="tabular-nums text-slate-500">{{ fecha(p.fechaDesembolso) }}</td>
              <td class="num font-semibold text-slate-900">{{ bs(p.saldoCapital) }}</td>
              <td><InsigniaEstado :valor="p.estado" /></td>
            </tr>
          </tbody>
        </table>
        <EstadoVacio v-else-if="!cargando" :icono="FileText" texto="No se encontraron préstamos" />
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

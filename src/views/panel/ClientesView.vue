<script setup lang="ts">
import { ChevronRight, UserPlus, Users } from '@/iconos'
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import BarraPaginacion from '@/components/BarraPaginacion.vue'
import CampoBusqueda from '@/components/CampoBusqueda.vue'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import FormularioPersona from '@/components/FormularioPersona.vue'
import InsigniaExpediente from '@/components/InsigniaExpediente.vue'
import VentanaModal from '@/components/VentanaModal.vue'
import { useLista } from '@/composables/useLista'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'
import type { ResumenExpediente } from '@/util/documentos'
import { fecha, nombreCompleto } from '@/util/formato'

interface Cliente {
  id: number
  ci: string
  complemento: string
  expedido: string | null
  nombres: string
  apellidoPaterno: string | null
  apellidoMaterno: string | null
  fechaNacimiento: string
  celular: string | null
  actividadEconomica: string | null
  activo: boolean
  prestamosActivos: number
  expediente?: ResumenExpediente
}

const sesion = useSesion()
const avisos = useAvisos()
const router = useRouter()
const { datos, total, paginas, cargando, filtros, cargar } = useLista<Cliente>('/clientes', {
  activo: '',
})
const nuevo = ref(false)

onMounted(cargar)

function guardado(c: { id: number }) {
  nuevo.value = false
  avisos.exito('Cliente registrado')
  router.push({ name: 'cliente', params: { id: c.id } })
}

const iniciales = (c: Cliente) =>
  `${c.nombres[0] ?? ''}${c.apellidoPaterno?.[0] ?? ''}`.toUpperCase()
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Clientes"
      descripcion="Personas a las que la empresa otorga préstamos."
    >
      <button v-if="sesion.tiene('clientes.gestionar')" class="btn-primario" @click="nuevo = true">
        <UserPlus /> Nuevo cliente
      </button>
    </EncabezadoPagina>

    <div class="tarjeta">
      <div class="flex flex-col gap-3 pb-4 sm:flex-row">
        <CampoBusqueda
          v-model="filtros.buscar"
          class="sm:max-w-sm sm:flex-1"
          placeholder="Buscar por C.I., nombre o apellido"
        />
        <select v-model="filtros.activo" class="campo sm:w-44">
          <option value="">Todos</option>
          <option :value="true">Activos</option>
          <option :value="false">Inactivos</option>
        </select>
      </div>
      <div class="contenedor-tabla">
        <table v-if="datos.length" class="tabla">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>C.I.</th>
              <th>Nacimiento</th>
              <th>Celular</th>
              <th>Actividad</th>
              <th>Expediente</th>
              <th class="num">Préstamos activos</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="c in datos"
              :key="c.id"
              class="cursor-pointer"
              @click="router.push({ name: 'cliente', params: { id: c.id } })"
            >
              <td>
                <div class="flex items-center gap-3">
                  <span
                    class="grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold"
                    :class="c.activo ? 'bg-marca-50 text-marca-700' : 'bg-slate-100 text-slate-400'"
                    >{{ iniciales(c) }}</span
                  >
                  <span>
                    <span
                      class="block font-medium"
                      :class="c.activo ? 'text-slate-900' : 'text-slate-400'"
                      >{{ nombreCompleto(c) }}</span
                    >
                    <span v-if="!c.activo" class="text-xs text-slate-400">Inactivo</span>
                  </span>
                </div>
              </td>
              <td class="whitespace-nowrap tabular-nums">
                {{ c.ci }}{{ c.complemento ? `-${c.complemento}` : '' }}
                <span class="text-slate-400">{{ c.expedido }}</span>
              </td>
              <td class="tabular-nums">{{ fecha(c.fechaNacimiento) }}</td>
              <td class="tabular-nums">{{ c.celular ?? '—' }}</td>
              <td class="max-w-56 truncate text-slate-500">{{ c.actividadEconomica ?? '—' }}</td>
              <td><InsigniaExpediente :resumen="c.expediente" /></td>
              <td class="num">
                <span
                  v-if="c.prestamosActivos"
                  class="rounded-full bg-marca-50 px-2 py-0.5 text-xs font-semibold text-marca-700"
                  >{{ c.prestamosActivos }}</span
                >
                <span v-else class="text-slate-400">0</span>
              </td>
              <td class="w-10 text-right">
                <RouterLink
                  :to="{ name: 'cliente', params: { id: c.id } }"
                  class="btn-icono size-8"
                  aria-label="Ver"
                  ><ChevronRight class="size-4"
                /></RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
        <EstadoVacio
          v-else-if="!cargando"
          :icono="Users"
          texto="No se encontraron clientes"
          :detalle="
            filtros.buscar
              ? 'Pruebe con otro C.I. o apellido.'
              : 'Registre al primer cliente para empezar.'
          "
        />
      </div>
      <BarraPaginacion
        :pagina="Number(filtros.pagina)"
        :paginas="paginas"
        :total="total"
        @cambiar="filtros.pagina = $event"
      />
    </div>

    <VentanaModal
      v-if="nuevo"
      titulo="Nuevo cliente"
      descripcion="Los campos con * son obligatorios."
      ancho="lg"
      @cerrar="nuevo = false"
    >
      <FormularioPersona tipo="cliente" @guardado="guardado" @cancelar="nuevo = false" />
    </VentanaModal>
  </div>
</template>

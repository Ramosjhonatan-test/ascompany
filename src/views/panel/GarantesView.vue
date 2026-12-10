<script setup lang="ts">
import { Expediente, Handshake, Pencil, UserPlus } from '@/iconos'
import { onMounted, ref } from 'vue'
import BarraPaginacion from '@/components/BarraPaginacion.vue'
import CampoBusqueda from '@/components/CampoBusqueda.vue'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import ExpedienteDocumentos from '@/components/ExpedienteDocumentos.vue'
import FormularioPersona from '@/components/FormularioPersona.vue'
import InsigniaExpediente from '@/components/InsigniaExpediente.vue'
import VentanaModal from '@/components/VentanaModal.vue'
import { useLista } from '@/composables/useLista'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'
import type { ResumenExpediente } from '@/util/documentos'
import { bs, nombreCompleto } from '@/util/formato'

interface Garante extends Record<string, unknown> {
  id: number
  ci: string
  complemento: string
  expedido: string | null
  nombres: string
  apellidoPaterno: string | null
  apellidoMaterno: string | null
  celular: string | null
  ocupacion: string | null
  ingresoMensual: string | null
  activo: boolean
  expediente?: ResumenExpediente
}

const sesion = useSesion()
const avisos = useAvisos()
const { datos, total, paginas, cargando, filtros, cargar } = useLista<Garante>('/garantes')
const editando = ref<Garante | null | 'nuevo'>(null)
const documentos = ref<Garante | null>(null)

function cerrarDocumentos() {
  documentos.value = null
  cargar()
}

onMounted(cargar)

function guardado() {
  avisos.exito(editando.value === 'nuevo' ? 'Garante registrado' : 'Garante actualizado')
  editando.value = null
  cargar()
}
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Garantes"
      descripcion="Personas que respaldan el pago de un préstamo."
    >
      <button
        v-if="sesion.tiene('clientes.gestionar')"
        class="btn-primario"
        @click="editando = 'nuevo'"
      >
        <UserPlus /> Nuevo garante
      </button>
    </EncabezadoPagina>

    <div class="tarjeta">
      <CampoBusqueda
        v-model="filtros.buscar"
        class="pb-4 sm:max-w-sm"
        placeholder="Buscar por C.I., nombre o apellido"
      />
      <div class="contenedor-tabla">
        <table v-if="datos.length" class="tabla">
          <thead>
            <tr>
              <th>Garante</th>
              <th>C.I.</th>
              <th>Celular</th>
              <th>Ocupación</th>
              <th class="num">Ingreso mensual</th>
              <th>Expediente</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in datos" :key="g.id">
              <td class="font-medium" :class="g.activo ? 'text-slate-900' : 'text-slate-400'">
                {{ nombreCompleto(g) }}
              </td>
              <td class="tabular-nums">
                {{ g.ci }}{{ g.complemento ? `-${g.complemento}` : '' }}
                <span class="text-slate-400">{{ g.expedido }}</span>
              </td>
              <td class="tabular-nums">{{ g.celular ?? '—' }}</td>
              <td class="text-slate-500">{{ g.ocupacion ?? '—' }}</td>
              <td class="num">{{ bs(g.ingresoMensual) }}</td>
              <td><InsigniaExpediente :resumen="g.expediente" /></td>
              <td class="w-24 text-right whitespace-nowrap">
                <button
                  class="btn-icono size-8"
                  aria-label="Documentos"
                  title="Documentos del expediente"
                  @click="documentos = g"
                >
                  <Expediente class="size-4" />
                </button>
                <button
                  v-if="sesion.tiene('clientes.gestionar')"
                  class="btn-icono size-8"
                  aria-label="Editar"
                  @click="editando = g"
                >
                  <Pencil class="size-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <EstadoVacio v-else-if="!cargando" :icono="Handshake" texto="No se encontraron garantes" />
      </div>
      <BarraPaginacion
        :pagina="Number(filtros.pagina)"
        :paginas="paginas"
        :total="total"
        @cambiar="filtros.pagina = $event"
      />
    </div>

    <VentanaModal
      v-if="documentos"
      titulo="Documentos del garante"
      :descripcion="`${nombreCompleto(documentos)} · C.I. ${documentos.ci}`"
      ancho="xl"
      @cerrar="cerrarDocumentos"
    >
      <ExpedienteDocumentos compacto persona="garantes" :id-persona="documentos.id" />
    </VentanaModal>

    <VentanaModal
      v-if="editando"
      :titulo="editando === 'nuevo' ? 'Nuevo garante' : 'Editar garante'"
      ancho="lg"
      @cerrar="editando = null"
    >
      <FormularioPersona
        tipo="garante"
        :inicial="editando === 'nuevo' ? null : editando"
        @guardado="guardado"
        @cancelar="editando = null"
      />
    </VentanaModal>
  </div>
</template>

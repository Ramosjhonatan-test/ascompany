<script setup lang="ts">
import { CircleAlert, LoaderCircle } from '@/iconos'
import { reactive, ref } from 'vue'
import { http, mensajeError } from '@/api/http'
import CampoDireccion from '@/components/CampoDireccion.vue'

/** Formulario de cliente o garante (crear y editar). */
const props = defineProps<{
  tipo: 'cliente' | 'garante'
  inicial?: Record<string, unknown> | null
}>()
const emit = defineEmits<{
  guardado: [registro: { id: number } & Record<string, unknown>]
  cancelar: []
}>()

const DEPARTAMENTOS = ['LP', 'OR', 'PT', 'CB', 'CH', 'TJ', 'SC', 'BE', 'PD']
const CAMPOS = [
  'ci',
  'complemento',
  'expedido',
  'nombres',
  'apellidoPaterno',
  'apellidoMaterno',
  'fechaNacimiento',
  'celular',
  'telefono',
  'direccion',
  'observaciones',
  'sexo',
  'estadoCivil',
  'email',
  'zona',
  'actividadEconomica',
  'direccionNegocio',
  'referencia',
  'ocupacion',
  'ingresoMensual',
  'latitud',
  'longitud',
  'latitudNegocio',
  'longitudNegocio',
] as const
const NUMERICOS = ['ingresoMensual', 'latitud', 'longitud', 'latitudNegocio', 'longitudNegocio']

const i = props.inicial ?? {}
const form = reactive<Record<string, string>>(
  Object.fromEntries(
    CAMPOS.map((c) => [
      c,
      i[c] == null ? '' : c === 'fechaNacimiento' ? String(i[c]).slice(0, 10) : String(i[c]),
    ]),
  ),
)
if (!form.expedido) form.expedido = 'LP'

const error = ref('')
const guardando = ref(false)
/** Letras (con tildes y ñ), espacios, apóstrofo, punto y guion: "D'Arcy", "Pérez-Ríos" */
const SOLO_LETRAS = String.raw`[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .\-]+`
const HOY = new Date().toISOString().slice(0, 10)
const esCliente = props.tipo === 'cliente'

async function guardar() {
  error.value = ''
  guardando.value = true
  const permitidos: readonly string[] = esCliente
    ? CAMPOS.filter((c) => c !== 'ocupacion' && c !== 'ingresoMensual')
    : [
        'ci',
        'complemento',
        'expedido',
        'nombres',
        'apellidoPaterno',
        'apellidoMaterno',
        'fechaNacimiento',
        'celular',
        'telefono',
        'direccion',
        'observaciones',
        'ocupacion',
        'ingresoMensual',
        'latitud',
        'longitud',
      ]
  const cuerpo: Record<string, unknown> = {}
  for (const c of permitidos) {
    // Los campos type="number" llegan como número desde v-model: se normaliza a texto
    const v = String(form[c] ?? '').trim()
    if (v) cuerpo[c] = NUMERICOS.includes(c) ? Number(v) : v
    // Al editar, un campo vaciado se borra (el complemento vacío es "")
    else if (props.inicial && !['ci', 'nombres', 'fechaNacimiento'].includes(c))
      cuerpo[c] = c === 'complemento' ? '' : null
  }
  try {
    const base = esCliente ? '/clientes' : '/garantes'
    const r = props.inicial?.id
      ? await http.patch(`${base}/${props.inicial.id}`, cuerpo)
      : await http.post(base, cuerpo)
    emit('guardado', r.data)
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <form v-validar @submit.prevent="guardar">
    <div
      v-if="error"
      class="mb-4 flex items-start gap-2.5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200"
      role="alert"
    >
      <CircleAlert class="mt-0.5 size-4 shrink-0" /> {{ error }}
    </div>

    <p class="rotulo mb-3">Identificación</p>
    <div class="grid gap-4 sm:grid-cols-6">
      <label class="sm:col-span-3"
        ><span class="etiqueta">C.I. *</span
        ><input
          v-model="form.ci"
          class="campo"
          inputmode="numeric"
          required
          maxlength="12"
          pattern="\d{4,12}"
          data-mensaje="Solo números, de 4 a 12 dígitos"
      /></label>
      <label class="sm:col-span-1"
        ><span class="etiqueta">Compl.</span
        ><input
          v-model="form.complemento"
          class="campo uppercase"
          maxlength="5"
          pattern="[0-9A-Za-z]{1,5}"
          data-mensaje="Letras o números, sin espacios"
      /></label>
      <label class="sm:col-span-2"
        ><span class="etiqueta">Expedido</span>
        <select v-model="form.expedido" class="campo">
          <option v-for="d in DEPARTAMENTOS" :key="d">{{ d }}</option>
        </select>
      </label>
      <label class="sm:col-span-2"
        ><span class="etiqueta">Nombres *</span
        ><input
          v-model="form.nombres"
          class="campo"
          required
          minlength="2"
          maxlength="80"
          :pattern="SOLO_LETRAS"
          data-mensaje="Solo letras y espacios"
      /></label>
      <label class="sm:col-span-2"
        ><span class="etiqueta">Apellido paterno</span
        ><input
          v-model="form.apellidoPaterno"
          class="campo"
          maxlength="60"
          :pattern="SOLO_LETRAS"
          data-mensaje="Solo letras y espacios"
      /></label>
      <label class="sm:col-span-2"
        ><span class="etiqueta">Apellido materno</span
        ><input
          v-model="form.apellidoMaterno"
          class="campo"
          maxlength="60"
          :pattern="SOLO_LETRAS"
          data-mensaje="Solo letras y espacios"
      /></label>
      <label class="sm:col-span-2"
        ><span class="etiqueta">Fecha de nacimiento {{ esCliente ? '*' : '' }}</span
        ><input
          v-model="form.fechaNacimiento"
          type="date"
          class="campo"
          :required="esCliente"
          min="1920-01-01"
          :max="HOY"
          data-edad-minima="18"
      /></label>
      <template v-if="esCliente">
        <label class="sm:col-span-2"
          ><span class="etiqueta">Sexo</span>
          <select v-model="form.sexo" class="campo">
            <option value="">—</option>
            <option value="F">Femenino</option>
            <option value="M">Masculino</option>
          </select>
        </label>
        <label class="sm:col-span-2"
          ><span class="etiqueta">Estado civil</span>
          <select v-model="form.estadoCivil" class="campo">
            <option value="">—</option>
            <option value="SOLTERO">Soltero(a)</option>
            <option value="CASADO">Casado(a)</option>
            <option value="CONVIVIENTE">Conviviente</option>
            <option value="DIVORCIADO">Divorciado(a)</option>
            <option value="VIUDO">Viudo(a)</option>
          </select>
        </label>
      </template>
    </div>

    <p class="rotulo mt-6 mb-3">Contacto</p>
    <div class="grid gap-4 sm:grid-cols-6">
      <label class="sm:col-span-2"
        ><span class="etiqueta">Celular</span
        ><input
          v-model="form.celular"
          class="campo"
          inputmode="numeric"
          maxlength="8"
          pattern="[67]\d{7}"
          placeholder="7xxxxxxx"
          data-mensaje="8 dígitos que empiezan con 6 o 7"
      /></label>
      <label class="sm:col-span-2"
        ><span class="etiqueta">Teléfono fijo</span
        ><input
          v-model="form.telefono"
          class="campo"
          inputmode="numeric"
          maxlength="8"
          pattern="[2-4]\d{6,7}"
          placeholder="2xxxxxx"
          data-mensaje="7 u 8 dígitos (ej.: 2812345)"
      /></label>
      <label v-if="esCliente" class="sm:col-span-2"
        ><span class="etiqueta">Correo</span
        ><input v-model="form.email" type="email" maxlength="120" class="campo"
      /></label>
      <CampoDireccion
        v-model="form.direccion"
        v-model:latitud="form.latitud"
        v-model:longitud="form.longitud"
        v-model:zona="form.zona"
        :con-zona="esCliente"
        :class="esCliente ? 'sm:col-span-4' : 'sm:col-span-6'"
        :etiqueta="esCliente ? 'Dirección de domicilio' : 'Dirección'"
        :titulo-mapa="esCliente ? 'Ubicación del domicilio' : 'Ubicación del domicilio del garante'"
      />
      <label v-if="esCliente" class="sm:col-span-2"
        ><span class="etiqueta">Zona</span><input v-model="form.zona" class="campo"
      /></label>
    </div>

    <p class="rotulo mt-6 mb-3">
      {{ esCliente ? 'Actividad económica' : 'Ocupación e ingresos' }}
    </p>
    <div class="grid gap-4 sm:grid-cols-6">
      <template v-if="esCliente">
        <label class="sm:col-span-3"
          ><span class="etiqueta">Actividad</span
          ><input
            v-model="form.actividadEconomica"
            class="campo"
            placeholder="Ej.: venta de abarrotes"
        /></label>
        <CampoDireccion
          v-model="form.direccionNegocio"
          v-model:latitud="form.latitudNegocio"
          v-model:longitud="form.longitudNegocio"
          class="sm:col-span-3"
          etiqueta="Dirección del negocio"
          titulo-mapa="Ubicación del negocio o puesto"
        />
        <label class="sm:col-span-6"
          ><span class="etiqueta">Referencia (persona de contacto)</span
          ><input v-model="form.referencia" class="campo"
        /></label>
      </template>
      <template v-else>
        <label class="sm:col-span-3"
          ><span class="etiqueta">Ocupación</span><input v-model="form.ocupacion" class="campo"
        /></label>
        <label class="sm:col-span-3"
          ><span class="etiqueta">Ingreso mensual (Bs)</span
          ><input
            v-model="form.ingresoMensual"
            type="number"
            min="0"
            max="10000000"
            step="0.01"
            class="campo"
        /></label>
      </template>
      <label class="sm:col-span-6"
        ><span class="etiqueta">Observaciones</span
        ><textarea v-model="form.observaciones" rows="2" class="campo" />
      </label>
    </div>

    <div
      class="-mx-6 mt-6 -mb-4 flex justify-end gap-2 rounded-b-2xl border-t border-slate-100 bg-slate-50/60 px-6 py-3.5"
    >
      <button type="button" class="btn-secundario" @click="emit('cancelar')">Cancelar</button>
      <button class="btn-primario" :disabled="guardando">
        <LoaderCircle v-if="guardando" class="animate-spin" />{{
          guardando ? 'Guardando…' : 'Guardar'
        }}
      </button>
    </div>
  </form>
</template>

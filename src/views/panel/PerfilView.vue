<script setup lang="ts">
import { CircleAlert, CircleCheck, KeyRound, LoaderCircle, ShieldAlert } from '@/iconos'
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mensajeError } from '@/api/http'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'

const sesion = useSesion()
const avisos = useAvisos()
const router = useRouter()
const ruta = useRoute()

const obligatorio = computed(
  () => !!sesion.usuario?.debeCambiarPassword || ruta.query.cambiar === '1',
)
const form = reactive({ actual: '', nueva: '', repetir: '' })
const error = ref('')
const enviando = ref(false)

const reglas = computed(() => [
  { ok: form.nueva.length >= 8, texto: 'Al menos 8 caracteres' },
  { ok: /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(form.nueva), texto: 'Contiene letras' },
  { ok: /\d/.test(form.nueva), texto: 'Contiene números' },
  { ok: !!form.nueva && form.nueva === form.repetir, texto: 'Las dos contraseñas coinciden' },
])
const valida = computed(() => reglas.value.every((r) => r.ok))
const iniciales = computed(() =>
  (sesion.usuario?.nombreCompleto ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join(''),
)

async function cambiar() {
  error.value = ''
  if (!valida.value) return (error.value = 'Revise los requisitos de la nueva contraseña')
  enviando.value = true
  try {
    await sesion.cambiarPassword(form.actual, form.nueva)
    avisos.exito('Contraseña actualizada')
    Object.assign(form, { actual: '', nueva: '', repetir: '' })
    if (obligatorio.value) router.push({ name: 'panel' })
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <EncabezadoPagina titulo="Mi perfil" />

    <div
      v-if="obligatorio"
      class="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200"
    >
      <ShieldAlert class="mt-0.5 size-5 shrink-0" />
      <div>
        <p class="font-semibold">Cambie su contraseña temporal</p>
        <p>Por seguridad, debe elegir una contraseña propia antes de usar el sistema.</p>
      </div>
    </div>

    <div class="tarjeta flex items-center gap-5">
      <span
        class="grid size-16 place-items-center rounded-2xl bg-marca-800 text-xl font-semibold text-oro-200 ring-4 ring-oro-100 font-display"
        >{{ iniciales }}</span
      >
      <div>
        <p class="text-lg font-semibold text-slate-900">{{ sesion.usuario?.nombreCompleto }}</p>
        <p class="text-sm text-slate-500">
          @{{ sesion.usuario?.username }} · {{ sesion.usuario?.rol }}
        </p>
        <p class="mt-1 text-xs text-slate-400">
          {{ sesion.usuario?.permisos.length }} permisos asignados
        </p>
      </div>
    </div>

    <form v-validar class="tarjeta" @submit.prevent="cambiar">
      <div class="flex items-start gap-3">
        <div
          class="grid size-10 shrink-0 place-items-center rounded-xl bg-marca-50 text-marca-600 ring-1 ring-marca-100"
        >
          <KeyRound class="size-5" />
        </div>
        <div>
          <h2 class="titulo-seccion">Cambiar contraseña</h2>
          <p class="text-sm text-slate-500">Use una contraseña que no utilice en otros sitios.</p>
        </div>
      </div>
      <div
        v-if="error"
        class="mt-5 flex items-start gap-2.5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200"
        role="alert"
      >
        <CircleAlert class="mt-0.5 size-4 shrink-0" /> {{ error }}
      </div>
      <div class="mt-5 grid gap-5 sm:grid-cols-2">
        <div class="space-y-4">
          <label class="block"
            ><span class="etiqueta">Contraseña actual</span
            ><input
              v-model="form.actual"
              type="password"
              class="campo"
              autocomplete="current-password"
              required
          /></label>
          <label class="block"
            ><span class="etiqueta">Nueva contraseña</span
            ><input
              id="clave-nueva"
              v-model="form.nueva"
              type="password"
              class="campo"
              autocomplete="new-password"
              required
              pattern="(?=.*[A-Za-z])(?=.*\d).{8,72}"
              data-mensaje="Al menos 8 caracteres, con letras y números"
          /></label>
          <label class="block"
            ><span class="etiqueta">Repetir nueva contraseña</span
            ><input
              v-model="form.repetir"
              type="password"
              class="campo"
              autocomplete="new-password"
              required
              data-igual-a="#clave-nueva"
          /></label>
        </div>
        <ul
          class="space-y-2.5 self-start rounded-xl bg-slate-50 p-4 text-sm ring-1 ring-slate-200/70"
        >
          <li
            v-for="r in reglas"
            :key="r.texto"
            class="flex items-center gap-2"
            :class="r.ok ? 'text-emerald-700' : 'text-slate-500'"
          >
            <CircleCheck class="size-4" :class="r.ok ? 'text-emerald-500' : 'text-slate-300'" />
            {{ r.texto }}
          </li>
        </ul>
      </div>
      <div
        class="-mx-5 mt-5 -mb-5 flex justify-end border-t border-slate-100 bg-slate-50/60 px-5 py-3.5"
      >
        <button class="btn-primario" :disabled="enviando">
          <LoaderCircle v-if="enviando" class="animate-spin" />{{
            enviando ? 'Guardando…' : 'Cambiar contraseña'
          }}
        </button>
      </div>
    </form>
  </div>
</template>

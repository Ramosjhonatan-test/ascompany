<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { mensajeError } from '@/api/http'
import EmblemaBrillante from '@/components/EmblemaBrillante.vue'
import RosetaGuilloche from '@/components/RosetaGuilloche.vue'
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  GraficoSube,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  UserRound,
  Wallet,
} from '@/iconos'
import { useSesion } from '@/stores/sesion'

const sesion = useSesion()
const router = useRouter()
const ruta = useRoute()

const form = reactive({ usuario: '', contrasena: '' })
const verClave = ref(false)
const error = ref(ruta.query.expirada ? 'Su sesión expiró. Ingrese nuevamente.' : '')
const enviando = ref(false)

async function ingresar() {
  error.value = ''
  enviando.value = true
  try {
    const u = await sesion.login(form.usuario, form.contrasena)
    if (u.debeCambiarPassword) return router.push({ name: 'perfil', query: { cambiar: '1' } })
    const volver =
      typeof ruta.query.volver === 'string' && ruta.query.volver.startsWith('/panel')
        ? ruta.query.volver
        : null
    router.push(volver ?? { name: 'panel' })
  } catch (e) {
    error.value = mensajeError(e)
    form.contrasena = ''
  } finally {
    enviando.value = false
  }
}

const puntos = [
  { icono: Wallet, texto: 'Préstamos, cuotas y pagos en un solo lugar' },
  { icono: GraficoSube, texto: 'Mora y cartera calculadas al instante' },
  { icono: ShieldCheck, texto: 'Acceso por roles y registro de cada operación' },
]
</script>

<template>
  <div
    class="superficie-marina relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-8"
  >
    <!-- Grabado de billete: ondas guilloché y una roseta que gira muy lento -->
    <div class="fondo-guilloche pointer-events-none absolute inset-0 opacity-[0.07]" />
    <RosetaGuilloche
      class="pointer-events-none absolute top-1/2 -left-48 size-[44rem] -translate-y-1/2 animate-girar-lento text-oro-300/[0.13]"
      :lineas="22"
      :petalos="14"
    />
    <div
      class="pointer-events-none absolute -bottom-40 left-1/4 size-[36rem] rounded-full bg-marca-500/20 blur-3xl"
    />

    <RouterLink
      to="/"
      class="absolute top-6 left-6 z-10 inline-flex items-center gap-2 rounded-full bg-white/5 px-3.5 py-2 text-sm font-medium text-marca-100 ring-1 ring-white/10 backdrop-blur transition hover:bg-white/10 hover:text-white"
    >
      <ArrowLeft class="size-4" /> Inicio
    </RouterLink>

    <div
      class="relative grid w-full max-w-5xl animate-aparecer items-center gap-12 lg:grid-cols-[1.1fr_1fr]"
    >
      <!-- Marca -->
      <section class="hidden flex-col items-start lg:flex">
        <EmblemaBrillante clase="w-48" />
        <p
          class="mt-8 flex items-center gap-3 text-xs font-bold tracking-[0.3em] text-oro-300 uppercase"
        >
          <span class="h-px w-8 bg-gradient-to-r from-oro-300 to-transparent" />Sistema de control
          financiero
        </p>
        <h1 class="mt-4 font-display text-[2.9rem] leading-[1.08] font-semibold text-balance">
          Cada préstamo, <span class="texto-oro">bajo control</span>.
        </h1>
        <ul class="mt-8 space-y-3.5">
          <li v-for="p in puntos" :key="p.texto" class="flex items-center gap-3 text-marca-100">
            <span
              class="grid size-9 place-items-center rounded-xl bg-white/[0.07] text-oro-300 ring-1 ring-oro-300/20"
              ><component :is="p.icono" class="size-5"
            /></span>
            {{ p.texto }}
          </li>
        </ul>
      </section>

      <!-- Formulario -->
      <main class="mx-auto w-full max-w-md">
        <div class="mb-8 flex justify-center lg:hidden"><EmblemaBrillante clase="w-32" /></div>
        <div class="rounded-[2rem] bg-white/[0.06] p-2 ring-1 ring-white/15 backdrop-blur-xl">
          <form
            v-validar
            class="relative overflow-hidden rounded-[1.6rem] bg-white p-7 text-slate-800 shadow-flotante sm:p-9"
            @submit.prevent="ingresar"
          >
            <div
              class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-marca-800 via-oro-400 to-marca-800"
              aria-hidden="true"
            />
            <div class="flex items-center gap-3">
              <span
                class="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-marca-800 to-marca-950 text-oro-300 shadow-[0_8px_18px_-8px_rgb(10_28_64/0.7)]"
                ><LockKeyhole class="size-5"
              /></span>
              <div>
                <h2 class="font-display text-2xl font-semibold text-marca-950">Bienvenido(a)</h2>
                <p class="text-sm text-slate-500">Ingreso exclusivo del personal</p>
              </div>
            </div>

            <div
              v-if="error"
              class="mt-6 flex items-start gap-2.5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200"
              role="alert"
            >
              <CircleAlert class="mt-0.5 size-[18px] shrink-0" /> {{ error }}
            </div>

            <div class="mt-7 space-y-5">
              <label class="block">
                <span class="etiqueta">Usuario</span>
                <span class="relative block">
                  <UserRound
                    class="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-slate-400"
                  />
                  <input
                    v-model.trim="form.usuario"
                    class="campo h-12 pl-11"
                    autocomplete="username"
                    required
                    autofocus
                  />
                </span>
              </label>
              <label class="block">
                <span class="etiqueta">Contraseña</span>
                <span class="relative block">
                  <LockKeyhole
                    class="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-slate-400"
                  />
                  <input
                    v-model="form.contrasena"
                    :type="verClave ? 'text' : 'password'"
                    class="campo h-12 pr-12 pl-11"
                    autocomplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    class="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-400 hover:text-marca-800"
                    :aria-label="verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                    @click="verClave = !verClave"
                  >
                    <EyeOff v-if="verClave" class="size-5" /><Eye v-else class="size-5" />
                  </button>
                </span>
              </label>
            </div>

            <button
              type="submit"
              class="btn-primario mt-7 h-12 w-full text-[15px]"
              :disabled="enviando"
            >
              <LoaderCircle v-if="enviando" class="animate-spin" />
              {{ enviando ? 'Verificando…' : 'Ingresar al sistema' }}
              <ArrowRight v-if="!enviando" class="text-oro-300" />
            </button>
            <p class="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck class="size-4 text-oro-500" /> Tras 5 intentos fallidos la cuenta se
              bloquea 15 minutos.
            </p>
          </form>
        </div>
        <p class="mt-6 text-center text-xs text-marca-300/70">
          ASCOMPANY S.R.L. · El Alto, Bolivia
        </p>
      </main>
    </div>
  </div>
</template>

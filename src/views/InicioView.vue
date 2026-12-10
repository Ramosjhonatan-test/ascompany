<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { verificarSalud } from '@/api/http'
import EmblemaBrillante from '@/components/EmblemaBrillante.vue'
import RosetaGuilloche from '@/components/RosetaGuilloche.vue'
import LogoMarca from '@/components/LogoMarca.vue'
import {
  ArrowRight,
  CalendarClock,
  Carnet,
  LockKeyhole,
  Receipt,
  Search,
  ShieldCheck,
  Smartphone,
} from '@/iconos'

const conexion = ref<'verificando' | 'ok' | 'error'>('verificando')
const textoConexion = {
  verificando: 'Verificando conexión…',
  ok: 'Servidor conectado',
  error: 'Sin conexión con el servidor',
}

onMounted(async () => {
  try {
    const s = await verificarSalud()
    conexion.value = s.baseDatos === 'ok' ? 'ok' : 'error'
  } catch {
    conexion.value = 'error'
  }
})

const ventajas = [
  {
    icono: CalendarClock,
    titulo: 'Sus fechas de pago',
    texto: 'Vea cuándo vence su próxima cuota y cuánto debe pagar.',
  },
  {
    icono: Receipt,
    titulo: 'Pagos registrados',
    texto: 'Revise cada pago que realizó, con su número de recibo.',
  },
  {
    icono: Smartphone,
    titulo: 'Desde su celular',
    texto: 'Sin ir a la oficina ni crear una cuenta.',
  },
]
const pasos = [
  { icono: Carnet, texto: 'Su carnet de identidad' },
  { icono: CalendarClock, texto: 'Su fecha de nacimiento' },
  { icono: Receipt, texto: 'El N° de crédito de su plan de pagos' },
]
</script>

<template>
  <div class="min-h-screen bg-marfil">
    <!-- Portada -->
    <section class="superficie-marina relative overflow-hidden pb-28">
      <div class="fondo-guilloche pointer-events-none absolute inset-0 opacity-[0.07]" />
      <div
        class="pointer-events-none absolute -bottom-48 -left-24 size-[40rem] rounded-full bg-marca-500/20 blur-3xl"
      />

      <header class="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <LogoMarca claro />
        <RouterLink
          to="/login"
          class="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm font-medium text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white/10 hover:ring-oro-300/40"
        >
          <LockKeyhole class="size-4 text-oro-300" /> Ingreso del personal
        </RouterLink>
      </header>

      <div
        class="relative mx-auto grid max-w-6xl animate-aparecer items-center gap-12 px-6 pt-10 lg:grid-cols-[1.25fr_1fr] lg:pt-16"
      >
        <div>
          <span
            class="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-marca-100 ring-1 ring-white/10"
          >
            <span
              class="size-1.5 rounded-full"
              :class="{
                'bg-oro-300': conexion === 'verificando',
                'bg-emerald-400': conexion === 'ok',
                'bg-rose-400': conexion === 'error',
              }"
            />
            <span data-test="estado-conexion">{{ textoConexion[conexion] }}</span>
          </span>
          <h1
            class="mt-6 font-display text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-7xl"
          >
            Su préstamo, <span class="texto-oro">claro y al día</span>.
          </h1>
          <p class="mt-6 max-w-xl text-lg text-marca-100/90">
            Consulte su plan de pagos, sus cuotas pendientes y su saldo en cualquier momento, desde
            su celular.
          </p>
          <div class="mt-10 flex flex-col gap-3 sm:flex-row">
            <RouterLink to="/consulta" class="btn-oro h-13 px-7 text-base">
              <Search /> Consultar mi préstamo <ArrowRight />
            </RouterLink>
            <RouterLink
              to="/login"
              class="btn h-13 px-7 text-base text-white ring-1 ring-white/20 hover:bg-white/10"
              >Soy personal de la empresa</RouterLink
            >
          </div>
        </div>
        <div class="relative hidden place-items-center lg:grid">
          <RosetaGuilloche
            class="pointer-events-none absolute size-[34rem] animate-girar-lento text-oro-300/[0.16]"
            :lineas="24"
            :petalos="16"
          />
          <EmblemaBrillante clase="relative w-80" />
        </div>
      </div>
    </section>

    <!-- Ventajas -->
    <section class="relative mx-auto -mt-16 max-w-6xl px-6">
      <div class="grid gap-5 sm:grid-cols-3">
        <div
          v-for="(v, i) in ventajas"
          :key="v.titulo"
          class="tarjeta animate-aparecer p-7"
          :style="{ animationDelay: `${120 + i * 80}ms` }"
        >
          <div
            class="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-marca-800 to-marca-950 text-oro-300 shadow-[0_10px_20px_-10px_rgb(10_28_64/0.8)]"
          >
            <component :is="v.icono" class="size-6" />
          </div>
          <h2 class="mt-5 font-display text-xl font-semibold text-marca-950">{{ v.titulo }}</h2>
          <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ v.texto }}</p>
        </div>
      </div>
    </section>

    <!-- Qué necesita -->
    <section class="mx-auto max-w-6xl px-6 py-20">
      <div
        class="grid items-center gap-10 rounded-[2rem] border border-oro-200/70 bg-gradient-to-br from-white to-oro-50/60 p-8 shadow-suave sm:p-12 lg:grid-cols-2"
      >
        <div>
          <p class="text-xs font-semibold tracking-[0.3em] text-oro-600 uppercase">
            Consulta segura
          </p>
          <h2 class="mt-3 font-display text-3xl font-semibold text-marca-950 sm:text-4xl">
            Solo necesita tres datos
          </h2>
          <p class="mt-3 text-slate-600">
            No necesita usuario ni contraseña. Por su seguridad, la consulta se bloquea tras varios
            intentos fallidos.
          </p>
          <RouterLink to="/consulta" class="btn-primario mt-7"
            >Empezar consulta <ArrowRight class="text-oro-300"
          /></RouterLink>
        </div>
        <ol class="space-y-3">
          <li
            v-for="(p, i) in pasos"
            :key="p.texto"
            class="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-suave ring-1 ring-slate-200/70"
          >
            <span
              class="grid size-10 place-items-center rounded-xl bg-oro-100 font-display text-lg font-semibold text-oro-700"
              >{{ i + 1 }}</span
            >
            <component :is="p.icono" class="size-5 text-marca-600" />
            <span class="font-medium text-slate-800">{{ p.texto }}</span>
          </li>
        </ol>
      </div>
    </section>

    <footer class="border-t border-slate-200/80 py-8">
      <div
        class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-sm text-slate-500 sm:flex-row"
      >
        <LogoMarca tamano="sm" />
        <p class="flex items-center gap-1.5">
          <ShieldCheck class="size-4 text-oro-500" /> ASCOMPANY S.R.L. · El Alto, Bolivia
        </p>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import RosetaGuilloche from '@/components/RosetaGuilloche.vue'
import CampanaAlertas from '@/components/CampanaAlertas.vue'
import LogoMarca from '@/components/LogoMarca.vue'
import PaletaComandos from '@/components/PaletaComandos.vue'
import { ChevronDown, ContraerMenu, KeyRound, LogOut, Menu, Search, UserRound, X } from '@/iconos'
import { MENU } from '@/router/menu'
import { useInterfaz } from '@/stores/interfaz'
import { useSesion } from '@/stores/sesion'

const sesion = useSesion()
const interfaz = useInterfaz()
const router = useRouter()
const ruta = useRoute()
const menuUsuario = ref(false)
const cajaUsuario = ref<HTMLElement | null>(null)

const secciones = computed(() =>
  MENU.map((s) => ({
    ...s,
    items: s.items.filter((i) => !i.permisos || sesion.tiene(...i.permisos)),
  })).filter((s) => s.items.length),
)

const iniciales = computed(() =>
  (sesion.usuario?.nombreCompleto ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join(''),
)
const primerNombre = computed(() => sesion.usuario?.nombreCompleto.split(' ')[0] ?? '')

const ROLES: Record<string, string> = {
  ADMIN: 'Administrador',
  GERENTE: 'Gerente general',
  JEFE_CREDITOS: 'Jefe(a) de créditos',
  ASESOR_CREDITO: 'Asesor(a) de crédito',
  JEFE_COBRANZA: 'Jefe(a) de cobranza',
  AUXILIAR_COBRANZA: 'Auxiliar de cobranza',
}
const rol = computed(() => ROLES[sesion.usuario?.rol ?? ''] ?? sesion.usuario?.rol)

const saludo = computed(() => {
  const h = Number(
    new Intl.DateTimeFormat('es-BO', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'America/La_Paz',
    }).format(new Date()),
  )
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
})
const hoy = new Intl.DateTimeFormat('es-BO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'America/La_Paz',
}).format(new Date())

watch(
  () => ruta.fullPath,
  () => {
    interfaz.menuMovil = false
    menuUsuario.value = false
  },
)

function fuera(e: MouseEvent) {
  if (cajaUsuario.value && !cajaUsuario.value.contains(e.target as Node)) menuUsuario.value = false
}
onMounted(() => document.addEventListener('mousedown', fuera))
onBeforeUnmount(() => document.removeEventListener('mousedown', fuera))

function salir() {
  sesion.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="min-h-screen bg-marfil">
    <!-- ─── Menú lateral ─── -->
    <aside
      class="superficie-marina fixed inset-y-0 left-0 z-40 flex flex-col transition-[width,transform] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] lg:inset-y-3 lg:left-3 lg:rounded-[1.75rem] lg:shadow-flotante"
      :class="[
        interfaz.menuColapsado ? 'lg:w-[5.25rem]' : 'lg:w-72',
        interfaz.menuMovil ? 'w-72 translate-x-0' : 'w-72 -translate-x-full lg:translate-x-0',
      ]"
      aria-label="Menú principal"
    >
      <div class="fondo-guilloche pointer-events-none absolute inset-0 opacity-[0.05]" />
      <RosetaGuilloche
        class="pointer-events-none absolute -bottom-28 -left-28 size-80 text-oro-300/[0.09]"
        :lineas="16"
      />
      <div
        class="pointer-events-none absolute -top-24 -right-16 size-56 rounded-full bg-oro-400/10 blur-3xl"
      />

      <!-- Marca -->
      <div
        class="relative flex h-[4.5rem] shrink-0 items-center px-5"
        :class="interfaz.menuColapsado ? 'lg:justify-center lg:px-0' : ''"
      >
        <LogoMarca claro :class="interfaz.menuColapsado ? 'lg:[&>div]:hidden' : ''" />
        <button
          class="ml-auto rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
          aria-label="Cerrar menú"
          @click="interfaz.menuMovil = false"
        >
          <X class="size-5" />
        </button>
      </div>
      <div
        class="relative mx-5 h-px bg-gradient-to-r from-transparent via-oro-400/40 to-transparent"
      />

      <!-- Navegación -->
      <nav
        class="scroll-fino relative flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-3 py-4"
      >
        <div v-for="s in secciones" :key="s.titulo">
          <p
            class="px-3 pb-1.5 text-[10px] font-semibold tracking-[0.2em] whitespace-nowrap text-marca-300/70 uppercase transition-opacity"
            :class="interfaz.menuColapsado ? 'lg:h-0 lg:overflow-hidden lg:pb-0 lg:opacity-0' : ''"
          >
            {{ s.titulo }}
          </p>
          <div
            v-if="interfaz.menuColapsado"
            class="mx-auto mb-2 hidden h-px w-8 bg-white/10 lg:block"
          />
          <div class="space-y-0.5">
            <RouterLink
              v-for="i in s.items"
              :key="i.ruta"
              v-slot="{ isActive, href, navigate }"
              :to="{ name: i.ruta }"
              custom
            >
              <a
                :href="href"
                class="group relative flex items-center gap-3 rounded-xl px-2.5 py-1.5 text-[13.5px] font-medium transition"
                :class="[
                  isActive
                    ? 'bg-gradient-to-r from-white/[0.14] to-white/[0.04] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]'
                    : 'text-marca-200 hover:bg-white/[0.06] hover:text-white',
                  interfaz.menuColapsado ? 'lg:justify-center lg:px-0' : '',
                ]"
                @click="navigate"
              >
                <span
                  v-if="isActive"
                  class="absolute top-2 bottom-2 -left-3 w-1 rounded-r-full bg-gradient-to-b from-oro-200 to-oro-500 shadow-oro"
                />
                <span
                  class="grid size-7 shrink-0 place-items-center rounded-lg transition"
                  :class="
                    isActive
                      ? 'bg-gradient-to-br from-oro-300 to-oro-500 text-marca-950 shadow-oro'
                      : 'bg-white/[0.06] text-marca-200 group-hover:text-oro-200'
                  "
                >
                  <component :is="i.icono" class="size-[17px]" />
                </span>
                <span class="truncate" :class="interfaz.menuColapsado ? 'lg:hidden' : ''">{{
                  i.titulo
                }}</span>
                <!-- Etiqueta flotante cuando el menú está contraído -->
                <span
                  v-if="interfaz.menuColapsado"
                  class="pointer-events-none absolute left-full z-50 ml-4 hidden rounded-lg bg-tinta px-2.5 py-1.5 text-xs whitespace-nowrap text-white opacity-0 shadow-flotante ring-1 ring-oro-400/30 transition group-hover:opacity-100 lg:block"
                >
                  {{ i.titulo }}
                </span>
              </a>
            </RouterLink>
          </div>
        </div>
      </nav>

      <!-- Contraer / expandir -->
      <div class="relative hidden px-3 pb-2 lg:block">
        <button
          class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-marca-300 transition hover:bg-white/[0.06] hover:text-white"
          :class="interfaz.menuColapsado ? 'justify-center px-0' : ''"
          :aria-label="interfaz.menuColapsado ? 'Expandir menú' : 'Contraer menú'"
          @click="interfaz.menuColapsado = !interfaz.menuColapsado"
        >
          <ContraerMenu
            class="size-4 transition-transform duration-300"
            :class="interfaz.menuColapsado ? 'rotate-180' : ''"
          />
          <span v-if="!interfaz.menuColapsado">Contraer menú</span>
        </button>
      </div>

      <!-- Usuario -->
      <div class="relative p-3 pt-0">
        <div
          class="flex items-center gap-3 rounded-2xl bg-white/[0.06] p-2.5 ring-1 ring-white/10"
          :class="interfaz.menuColapsado ? 'lg:justify-center lg:p-2' : ''"
        >
          <span
            class="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-oro-200 to-oro-500 text-sm font-bold text-marca-950 ring-2 ring-oro-300/30"
          >
            {{ iniciales }}
          </span>
          <div class="min-w-0 flex-1" :class="interfaz.menuColapsado ? 'lg:hidden' : ''">
            <p class="truncate text-sm font-semibold text-white">
              {{ sesion.usuario?.nombreCompleto }}
            </p>
            <p class="truncate text-[11px] text-oro-300/90">{{ rol }}</p>
          </div>
          <button
            class="rounded-lg p-1.5 text-marca-200 transition hover:bg-white/10 hover:text-white"
            :class="interfaz.menuColapsado ? 'lg:hidden' : ''"
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            @click="salir"
          >
            <LogOut class="size-[18px]" />
          </button>
        </div>
      </div>
    </aside>

    <Transition
      enter-from-class="opacity-0"
      enter-active-class="transition"
      leave-active-class="transition"
      leave-to-class="opacity-0"
    >
      <div
        v-if="interfaz.menuMovil"
        class="fixed inset-0 z-30 bg-tinta/60 backdrop-blur-sm lg:hidden"
        @click="interfaz.menuMovil = false"
      />
    </Transition>

    <!-- ─── Contenido ─── -->
    <div
      class="transition-[padding] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
      :class="interfaz.menuColapsado ? 'lg:pl-[6.75rem]' : 'lg:pl-[19.5rem]'"
    >
      <header class="sticky top-0 z-20 bg-marfil/80 backdrop-blur-xl">
        <div class="mx-auto flex h-[4.5rem] max-w-[90rem] items-center gap-3 px-4 sm:px-8">
          <button
            class="grid size-10 place-items-center rounded-xl border border-slate-200 bg-white text-marca-900 shadow-suave transition hover:border-oro-300 hover:text-oro-600"
            aria-label="Menú"
            @click="interfaz.alternarMenu()"
          >
            <Menu class="size-5" />
          </button>
          <div class="hidden min-w-0 sm:block">
            <p class="truncate text-sm font-semibold text-marca-950">
              {{ saludo }}, {{ primerNombre }}
            </p>
            <p class="truncate text-xs text-slate-500 first-letter:uppercase">{{ hoy }}</p>
          </div>

          <button
            class="ml-auto flex h-10 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-500 shadow-suave transition hover:border-oro-300 sm:w-72"
            aria-label="Buscar (Ctrl+K)"
            @click="interfaz.paleta = true"
          >
            <Search class="size-[18px] text-marca-600" />
            <span class="hidden flex-1 text-left sm:block">Buscar cliente, crédito…</span>
            <kbd
              class="hidden rounded-md border border-slate-200 bg-marfil px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 sm:block"
              >Ctrl K</kbd
            >
          </button>

          <CampanaAlertas />

          <div ref="cajaUsuario" class="relative">
            <button
              class="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-slate-900/5"
              aria-label="Menú de usuario"
              @click="menuUsuario = !menuUsuario"
            >
              <span
                class="grid size-8 place-items-center rounded-full bg-gradient-to-br from-marca-700 to-marca-950 text-xs font-bold text-oro-200 ring-2 ring-oro-300/40"
                >{{ iniciales }}</span
              >
              <ChevronDown class="hidden size-4 text-slate-400 sm:block" />
            </button>
            <Transition
              enter-from-class="opacity-0 -translate-y-1"
              enter-active-class="transition"
              leave-active-class="transition"
              leave-to-class="opacity-0"
            >
              <div
                v-if="menuUsuario"
                class="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-2xl bg-white shadow-flotante ring-1 ring-tinta/10"
              >
                <div class="superficie-marina px-4 py-4">
                  <p class="font-semibold">{{ sesion.usuario?.nombreCompleto }}</p>
                  <p class="text-xs text-oro-300">{{ rol }} · @{{ sesion.usuario?.username }}</p>
                </div>
                <div class="p-1.5">
                  <RouterLink
                    :to="{ name: 'perfil' }"
                    class="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    ><UserRound class="size-[18px] text-marca-600" /> Mi perfil</RouterLink
                  >
                  <RouterLink
                    :to="{ name: 'perfil', query: { cambiar: '1' } }"
                    class="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    ><KeyRound class="size-[18px] text-marca-600" /> Cambiar contraseña</RouterLink
                  >
                  <button
                    class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                    @click="salir"
                  >
                    <LogOut class="size-[18px]" /> Cerrar sesión
                  </button>
                </div>
              </div>
            </Transition>
          </div>
        </div>
        <div class="h-px bg-gradient-to-r from-transparent via-slate-300/70 to-transparent" />
      </header>

      <main class="mx-auto max-w-[90rem] px-4 py-6 sm:px-8 sm:py-8">
        <RouterView v-slot="{ Component }">
          <Transition
            mode="out-in"
            enter-from-class="opacity-0 translate-y-2"
            enter-active-class="transition duration-300 ease-out"
            leave-active-class="transition duration-150"
            leave-to-class="opacity-0"
          >
            <component :is="Component" :key="ruta.path" />
          </Transition>
        </RouterView>
      </main>
    </div>

    <PaletaComandos />
  </div>
</template>

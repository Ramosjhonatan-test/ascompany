<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { abrirBlob, http, mensajeError } from '@/api/http'
import EmblemaBrillante from '@/components/EmblemaBrillante.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import InsigniaEstado from '@/components/InsigniaEstado.vue'
import LogoMarca from '@/components/LogoMarca.vue'
import PestanasNav from '@/components/PestanasNav.vue'
import {
  ArrowLeft,
  CalendarClock,
  Carnet,
  CircleAlert,
  CircleCheck,
  Download,
  LoaderCircle,
  LogOut,
  Receipt,
  Search,
  ShieldCheck,
  Wallet,
} from '@/iconos'
import { bs, bsTxt, fecha, FRECUENCIAS, METODOS_PAGO, porcentaje } from '@/util/formato'

interface Resultado {
  cliente: string
  numero: string
  producto: string
  monto: string
  tasaMensual: string
  frecuencia: string
  numeroCuotas: number
  fechaDesembolso: string | null
  estado: string
  totalPagar: string
  resumen: {
    capitalPendiente: string
    moraPendiente: string
    totalPendiente: string
    totalVencido: string
    cuotasPagadas: number
    cuotasVencidas: number
    diasAtrasoMaximo: number
    proximaCuota: { numero: number; fechaVencimiento: string; total: string } | null
  } | null
  cuotas: {
    numero: number
    fechaVencimiento: string
    total: string
    estado: string
    diasAtraso: number
    moraPendiente: string
    totalPendiente: string
  }[]
  pagos: { fecha: string; numeroRecibo: string; monto: string; metodo: string }[]
}

const form = reactive({ ci: '', fechaNacimiento: '', numeroCredito: '' })
const resultado = ref<Resultado | null>(null)
const error = ref('')
const cargando = ref(false)
const pestana = ref<'cuotas' | 'pagos'>('cuotas')

const datos = () => ({ ...form, numeroCredito: form.numeroCredito.toUpperCase() })

async function consultar() {
  error.value = ''
  cargando.value = true
  try {
    resultado.value = (await http.post<Resultado>('/consulta', datos())).data
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    cargando.value = false
  }
}

async function descargarPlan() {
  try {
    const r = await http.post<Blob>('/consulta/plan-pagos.pdf', datos(), { responseType: 'blob' })
    abrirBlob(r.data, `plan-pagos-${form.numeroCredito}.pdf`)
  } catch (e) {
    error.value = mensajeError(e)
  }
}

function salir() {
  resultado.value = null
  Object.assign(form, { ci: '', fechaNacimiento: '', numeroCredito: '' })
}

const r = computed(() => resultado.value?.resumen)
const progreso = computed(() => {
  const total = resultado.value?.cuotas.length ?? 0
  return total ? Math.round(((r.value?.cuotasPagadas ?? 0) / total) * 100) : 0
})
const pestanas = computed(() => [
  { valor: 'cuotas' as const, texto: 'Plan de pagos', icono: Wallet },
  {
    valor: 'pagos' as const,
    texto: 'Mis pagos',
    icono: Receipt,
    contador: resultado.value?.pagos.length ?? 0,
  },
])
</script>

<template>
  <!-- Formulario -->
  <div
    v-if="!resultado"
    class="superficie-marina relative flex min-h-screen flex-col overflow-hidden"
  >
    <div class="fondo-guilloche pointer-events-none absolute inset-0 opacity-[0.07]" />
    <header class="relative mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
      <LogoMarca claro />
      <RouterLink
        to="/"
        class="inline-flex items-center gap-2 rounded-full bg-white/5 px-3.5 py-2 text-sm font-medium text-marca-100 ring-1 ring-white/10 hover:bg-white/10"
      >
        <ArrowLeft class="size-4" /> Inicio
      </RouterLink>
    </header>
    <main
      class="relative flex flex-1 animate-aparecer flex-col items-center justify-center px-4 pb-16"
    >
      <EmblemaBrillante clase="w-24 mb-6" />
      <div
        class="w-full max-w-md rounded-[2rem] bg-white/[0.06] p-2 ring-1 ring-white/15 backdrop-blur-xl"
      >
        <form
          v-validar
          class="rounded-[1.6rem] bg-white p-7 text-slate-800 shadow-flotante sm:p-8"
          @submit.prevent="consultar"
        >
          <h1 class="font-display text-3xl font-semibold text-marca-950">Consulte su préstamo</h1>
          <p class="mt-1.5 text-sm text-slate-500">
            Ingrese sus datos tal como figuran en su plan de pagos.
          </p>

          <div
            v-if="error"
            class="mt-5 flex items-start gap-2.5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200"
            role="alert"
          >
            <CircleAlert class="mt-0.5 size-[18px] shrink-0" /> {{ error }}
          </div>

          <div class="mt-6 space-y-4">
            <label class="block">
              <span class="etiqueta">Carnet de identidad (solo números)</span>
              <span class="relative block">
                <Carnet
                  class="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-slate-400"
                />
                <input
                  v-model.trim="form.ci"
                  class="campo h-12 pl-11"
                  inputmode="numeric"
                  autocomplete="off"
                  required
                  maxlength="12"
                  pattern="\d{4,12}"
                  data-mensaje="Solo números, sin el complemento ni la extensión"
                />
              </span>
            </label>
            <label class="block">
              <span class="etiqueta">Fecha de nacimiento</span>
              <input
                v-model="form.fechaNacimiento"
                type="date"
                class="campo h-12"
                required
                min="1920-01-01"
                :max="new Date().toISOString().slice(0, 10)"
              />
            </label>
            <label class="block">
              <span class="etiqueta">N° de crédito</span>
              <span class="relative block">
                <Receipt
                  class="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-slate-400"
                />
                <input
                  v-model.trim="form.numeroCredito"
                  class="campo h-12 pl-11 uppercase"
                  placeholder="20261013-04-CO"
                  autocomplete="off"
                  required
                  pattern="\d{8}-\d{2,4}-[A-Za-z]{2}"
                  data-mensaje="Formato AAAAMMDD-NN-XX, como figura en su plan de pagos"
                />
              </span>
            </label>
          </div>

          <button
            type="submit"
            class="btn-primario mt-7 h-12 w-full text-[15px]"
            :disabled="cargando"
          >
            <LoaderCircle v-if="cargando" class="animate-spin" /><Search
              v-else
              class="text-oro-300"
            />
            {{ cargando ? 'Consultando…' : 'Consultar' }}
          </button>
          <p class="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck class="size-4 text-oro-500" /> Sus datos solo se usan para verificar su
            identidad.
          </p>
        </form>
      </div>
    </main>
  </div>

  <!-- Resultado -->
  <div v-else class="min-h-screen bg-marfil">
    <header class="superficie-marina relative pb-24">
      <div class="fondo-guilloche pointer-events-none absolute inset-0 opacity-[0.07]" />
      <div class="relative mx-auto flex max-w-4xl items-center justify-between px-4 py-5 sm:px-6">
        <LogoMarca claro tamano="sm" />
        <button
          class="inline-flex items-center gap-2 rounded-full bg-white/5 px-3.5 py-2 text-sm font-medium text-marca-100 ring-1 ring-white/10 hover:bg-white/10"
          @click="salir"
        >
          <LogOut class="size-4" /> Salir
        </button>
      </div>
      <div class="relative mx-auto max-w-4xl animate-aparecer px-4 pt-4 sm:px-6">
        <p class="text-sm text-oro-300">Hola,</p>
        <h1 class="font-display text-3xl font-semibold sm:text-4xl">{{ resultado.cliente }}</h1>
        <p class="mt-2 flex flex-wrap items-center gap-2 text-sm text-marca-100">
          Crédito {{ resultado.numero }} · {{ resultado.producto }}
          <InsigniaEstado :valor="resultado.estado" />
        </p>
      </div>
    </header>

    <main class="relative mx-auto -mt-16 max-w-4xl space-y-5 px-4 pb-10 sm:px-6">
      <!-- Saldo principal -->
      <div
        class="animate-aparecer rounded-[1.75rem] bg-white p-6 shadow-flotante ring-1 ring-slate-200/70 sm:p-8"
      >
        <div class="grid gap-6 sm:grid-cols-[1fr_auto]">
          <div>
            <p class="text-sm font-medium text-slate-500">Saldo total por pagar</p>
            <p
              class="mt-1 font-display text-5xl font-semibold tracking-tight text-marca-950 tabular-nums"
            >
              {{ bsTxt(r?.totalPendiente ?? 0) }}
            </p>
            <p class="mt-1 text-sm text-slate-500">
              Capital pendiente {{ bsTxt(r?.capitalPendiente ?? 0) }}
            </p>
          </div>
          <button class="btn-secundario self-start" @click="descargarPlan">
            <Download class="text-oro-500" /> Plan de pagos (PDF)
          </button>
        </div>
        <div class="mt-6">
          <div class="flex justify-between text-xs font-medium text-slate-500">
            <span>Avance del crédito</span>
            <span class="text-marca-900"
              >{{ r?.cuotasPagadas ?? 0 }} de {{ resultado.cuotas.length }} cuotas ·
              {{ progreso }}%</span
            >
          </div>
          <div class="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              class="h-full rounded-full bg-gradient-to-r from-marca-700 via-marca-500 to-oro-400 transition-all duration-700"
              :style="{ width: `${progreso}%` }"
            />
          </div>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="tarjeta flex items-start gap-4">
          <div
            class="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-marca-800 to-marca-950 text-oro-300"
          >
            <CalendarClock class="size-5" />
          </div>
          <div>
            <p class="text-[13px] font-medium text-slate-500">Próxima cuota</p>
            <template v-if="r?.proximaCuota">
              <p class="mt-1 font-display text-2xl font-semibold text-marca-950 tabular-nums">
                {{ bsTxt(r.proximaCuota.total) }}
              </p>
              <p class="text-xs text-slate-500">
                Cuota N° {{ r.proximaCuota.numero }} · vence el
                {{ fecha(r.proximaCuota.fechaVencimiento) }}
              </p>
            </template>
            <p v-else class="mt-1 font-medium text-emerald-700">No tiene cuotas por vencer</p>
          </div>
        </div>
        <div
          v-if="r && r.cuotasVencidas"
          class="flex items-start gap-4 rounded-2xl bg-rose-50 p-5 ring-1 ring-rose-200"
        >
          <div
            class="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-rose-600 ring-1 ring-rose-200"
          >
            <CircleAlert class="size-5" />
          </div>
          <div>
            <p class="text-[13px] font-medium text-rose-700">
              {{ r.cuotasVencidas }} cuota(s) atrasada(s)
            </p>
            <p class="mt-1 font-display text-2xl font-semibold text-rose-700 tabular-nums">
              {{ bsTxt(r.totalVencido) }}
            </p>
            <p class="text-xs text-rose-600">
              Incluye mora de {{ bsTxt(r.moraPendiente) }}. Pague a tiempo para evitar más recargos.
            </p>
          </div>
        </div>
        <div
          v-else
          class="flex items-start gap-4 rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-200"
        >
          <div
            class="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-emerald-600 ring-1 ring-emerald-200"
          >
            <CircleCheck class="size-5" />
          </div>
          <div>
            <p class="text-[13px] font-medium text-emerald-700">Está al día</p>
            <p class="mt-1 text-sm text-emerald-700">
              No tiene cuotas atrasadas. ¡Gracias por su puntualidad!
            </p>
          </div>
        </div>
      </div>

      <div class="tarjeta">
        <dl class="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt class="text-slate-500">Monto</dt>
            <dd class="mt-0.5 font-semibold text-marca-950">{{ bsTxt(resultado.monto) }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">Tasa mensual</dt>
            <dd class="mt-0.5 font-semibold text-marca-950">
              {{ porcentaje(resultado.tasaMensual, 4) }}
            </dd>
          </div>
          <div>
            <dt class="text-slate-500">Plazo</dt>
            <dd class="mt-0.5 font-semibold text-marca-950">
              {{ resultado.numeroCuotas }} {{ FRECUENCIAS[resultado.frecuencia]?.plural }}
            </dd>
          </div>
          <div>
            <dt class="text-slate-500">Desembolso</dt>
            <dd class="mt-0.5 font-semibold text-marca-950">
              {{ fecha(resultado.fechaDesembolso) }}
            </dd>
          </div>
        </dl>
      </div>

      <div class="tarjeta">
        <PestanasNav v-model="pestana" :pestanas="pestanas" />
        <ul
          v-if="pestana === 'cuotas'"
          class="-mx-5 mt-4 -mb-5 divide-y divide-slate-100 border-t border-slate-100"
        >
          <li
            v-for="c in resultado.cuotas"
            :key="c.numero"
            class="flex items-center gap-4 px-5 py-3.5"
            :class="c.diasAtraso > 0 ? 'bg-rose-50/60' : ''"
          >
            <span
              class="grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold"
              :class="
                c.estado === 'PAGADA'
                  ? 'bg-emerald-100 text-emerald-700'
                  : c.diasAtraso > 0
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-marca-50 text-marca-700'
              "
            >
              <CircleCheck v-if="c.estado === 'PAGADA'" class="size-5" /><template v-else>{{
                c.numero
              }}</template>
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium text-slate-800">{{ fecha(c.fechaVencimiento) }}</p>
              <p class="text-xs" :class="c.diasAtraso > 0 ? 'text-rose-600' : 'text-slate-500'">
                {{ c.diasAtraso > 0 ? `${c.diasAtraso} días de atraso` : `Cuota N° ${c.numero}` }}
                <template v-if="Number(c.moraPendiente) > 0">
                  · mora {{ bsTxt(c.moraPendiente) }}</template
                >
              </p>
            </div>
            <div class="text-right">
              <p
                class="text-sm font-semibold tabular-nums"
                :class="c.estado === 'PAGADA' ? 'text-slate-400 line-through' : 'text-marca-950'"
              >
                {{ bs(c.estado === 'PAGADA' ? c.total : c.totalPendiente) }}
              </p>
              <InsigniaEstado :valor="c.estado" tipo="cuota" class="mt-0.5" />
            </div>
          </li>
        </ul>
        <template v-else>
          <ul
            v-if="resultado.pagos.length"
            class="-mx-5 mt-4 -mb-5 divide-y divide-slate-100 border-t border-slate-100"
          >
            <li
              v-for="p in resultado.pagos"
              :key="p.numeroRecibo"
              class="flex items-center gap-4 px-5 py-3.5"
            >
              <span
                class="grid size-9 shrink-0 place-items-center rounded-full bg-oro-50 text-oro-600 ring-1 ring-oro-200"
                ><Receipt class="size-[18px]"
              /></span>
              <div class="flex-1">
                <p class="text-sm font-medium text-slate-800">{{ fecha(p.fecha) }}</p>
                <p class="text-xs text-slate-500">
                  Recibo {{ p.numeroRecibo }} · {{ METODOS_PAGO[p.metodo] }}
                </p>
              </div>
              <p class="text-sm font-semibold text-marca-950 tabular-nums">{{ bsTxt(p.monto) }}</p>
            </li>
          </ul>
          <EstadoVacio v-else :icono="Receipt" texto="Todavía no hay pagos registrados" />
        </template>
      </div>

      <p class="text-center text-xs text-slate-400">
        Información de solo lectura. Para pagar o consultar dudas, acérquese a nuestras oficinas.
      </p>
    </main>
  </div>
</template>

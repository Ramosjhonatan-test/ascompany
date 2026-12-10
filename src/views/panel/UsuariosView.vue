<script setup lang="ts">
import { KeyRound, Pencil, Power, ShieldCheck, UserPlus, Users } from '@/iconos'
import { computed, onMounted, reactive, ref } from 'vue'
import { http, mensajeError } from '@/api/http'
import BarraPaginacion from '@/components/BarraPaginacion.vue'
import CampoBusqueda from '@/components/CampoBusqueda.vue'
import EncabezadoPagina from '@/components/EncabezadoPagina.vue'
import EstadoVacio from '@/components/EstadoVacio.vue'
import PestanasNav from '@/components/PestanasNav.vue'
import VentanaModal from '@/components/VentanaModal.vue'
import { useLista } from '@/composables/useLista'
import { useAvisos } from '@/stores/avisos'
import { useSesion } from '@/stores/sesion'
import { fechaHora } from '@/util/formato'

interface Usuario {
  id: number
  username: string
  nombres: string
  apellidos: string
  ci: string | null
  email: string | null
  telefono: string | null
  activo: boolean
  debeCambiarPassword: boolean
  ultimoAcceso: string | null
  bloqueadoHasta: string | null
  rol: { id: number; codigo: string; nombre: string }
}
interface Rol {
  id: number
  codigo: string
  nombre: string
  descripcion: string | null
  usuarios: number
  permisos: string[]
}
interface Permiso {
  id: number
  codigo: string
  modulo: string
  descripcion: string | null
}

const sesion = useSesion()
const avisos = useAvisos()
const puedeGestionar = computed(() => sesion.tiene('usuarios.gestionar'))
const { datos, total, paginas, cargando, filtros, cargar } = useLista<Usuario>('/usuarios', {
  rolId: '',
})
const roles = ref<Rol[]>([])
const permisos = ref<Permiso[]>([])
const pestana = ref<'usuarios' | 'roles'>('usuarios')
const pestanas = computed(() => [
  { valor: 'usuarios' as const, texto: 'Usuarios', icono: Users, contador: total.value },
  {
    valor: 'roles' as const,
    texto: 'Roles y permisos',
    icono: ShieldCheck,
    contador: roles.value.length,
  },
])

onMounted(async () => {
  cargar()
  await cargarRoles()
  if (sesion.tiene('roles.gestionar'))
    permisos.value = (await http.get<Permiso[]>('/permisos')).data
})
const cargarRoles = async () => (roles.value = (await http.get<Rol[]>('/roles')).data)

const iniciales = (u: Usuario) => `${u.nombres[0] ?? ''}${u.apellidos[0] ?? ''}`.toUpperCase()
const bloqueado = (u: Usuario) => !!u.bloqueadoHasta && new Date(u.bloqueadoHasta) > new Date()

// ─── Crear / editar usuario ───
const edicion = ref<Usuario | 'nuevo' | null>(null)
const form = reactive({
  username: '',
  password: '',
  nombres: '',
  apellidos: '',
  ci: '',
  email: '',
  telefono: '',
  rolId: '' as number | '',
})
const error = ref('')
const esPropio = computed(
  () => edicion.value !== 'nuevo' && edicion.value?.id === sesion.usuario?.id,
)

function abrir(u: Usuario | 'nuevo') {
  error.value = ''
  edicion.value = u
  Object.assign(
    form,
    u === 'nuevo'
      ? {
          username: '',
          password: '',
          nombres: '',
          apellidos: '',
          ci: '',
          email: '',
          telefono: '',
          rolId: '',
        }
      : {
          username: u.username,
          password: '',
          nombres: u.nombres,
          apellidos: u.apellidos,
          ci: u.ci ?? '',
          email: u.email ?? '',
          telefono: u.telefono ?? '',
          rolId: u.rol.id,
        },
  )
}

async function guardar() {
  error.value = ''
  const cuerpo: Record<string, unknown> = {
    username: form.username,
    nombres: form.nombres,
    apellidos: form.apellidos,
    rolId: form.rolId,
    ci: form.ci || undefined,
    email: form.email || undefined,
    telefono: form.telefono || undefined,
  }
  try {
    if (edicion.value === 'nuevo')
      await http.post('/usuarios', { ...cuerpo, password: form.password })
    else {
      if (esPropio.value) delete cuerpo.rolId
      await http.patch(`/usuarios/${(edicion.value as Usuario).id}`, cuerpo)
    }
    avisos.exito('Usuario guardado')
    edicion.value = null
    cargar()
    cargarRoles()
  } catch (e) {
    error.value = mensajeError(e)
  }
}

async function cambiarEstado(u: Usuario) {
  try {
    await http.patch(`/usuarios/${u.id}/estado`, { activo: !u.activo })
    avisos.exito(u.activo ? 'Usuario desactivado' : 'Usuario activado')
    cargar()
  } catch (e) {
    avisos.error(e)
  }
}

// ─── Restablecer contraseña ───
const restablecer = ref<Usuario | null>(null)
const nuevaClave = ref('')
async function guardarClave() {
  try {
    await http.post(`/usuarios/${restablecer.value!.id}/restablecer-password`, {
      password: nuevaClave.value,
    })
    avisos.exito('Contraseña restablecida. El usuario deberá cambiarla al ingresar.')
    restablecer.value = null
    nuevaClave.value = ''
    cargar()
  } catch (e) {
    avisos.error(e)
  }
}

// ─── Permisos por rol ───
const rolEditado = ref<Rol | null>(null)
const marcados = ref<string[]>([])
const modulos = computed(() => [...new Set(permisos.value.map((p) => p.modulo))])
function editarRol(r: Rol) {
  rolEditado.value = r
  marcados.value = [...r.permisos]
}
async function guardarPermisos() {
  try {
    await http.put(`/roles/${rolEditado.value!.id}/permisos`, { permisos: marcados.value })
    avisos.exito('Permisos del rol actualizados')
    rolEditado.value = null
    cargarRoles()
  } catch (e) {
    avisos.error(e)
  }
}
</script>

<template>
  <div class="space-y-6">
    <EncabezadoPagina
      titulo="Usuarios y roles"
      descripcion="Quién puede ingresar al sistema y qué puede hacer cada rol."
    >
      <button
        v-if="puedeGestionar && pestana === 'usuarios'"
        class="btn-primario"
        @click="abrir('nuevo')"
      >
        <UserPlus /> Nuevo usuario
      </button>
    </EncabezadoPagina>

    <PestanasNav v-model="pestana" :pestanas="pestanas" />

    <div v-if="pestana === 'usuarios'" class="tarjeta">
      <div class="flex flex-col gap-3 pb-4 sm:flex-row">
        <CampoBusqueda
          v-model="filtros.buscar"
          class="sm:max-w-sm sm:flex-1"
          placeholder="Buscar usuario o nombre"
        />
        <select v-model="filtros.rolId" class="campo sm:w-60">
          <option value="">Todos los roles</option>
          <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.nombre }}</option>
        </select>
      </div>
      <div class="contenedor-tabla">
        <table v-if="datos.length" class="tabla">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Último acceso</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in datos" :key="u.id">
              <td>
                <div class="flex items-center gap-3">
                  <span
                    class="grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold"
                    :class="u.activo ? 'bg-marca-50 text-marca-700' : 'bg-slate-100 text-slate-400'"
                    >{{ iniciales(u) }}</span
                  >
                  <span>
                    <span class="block font-medium text-slate-900"
                      >{{ u.nombres }} {{ u.apellidos }}</span
                    >
                    <span class="text-xs text-slate-500">@{{ u.username }}</span>
                  </span>
                </div>
              </td>
              <td class="text-slate-600">{{ u.rol.nombre }}</td>
              <td class="whitespace-nowrap text-slate-500">{{ fechaHora(u.ultimoAcceso) }}</td>
              <td>
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-if="!u.activo"
                    class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200"
                    >Inactivo</span
                  >
                  <span
                    v-else-if="bloqueado(u)"
                    class="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200"
                    >Bloqueado</span
                  >
                  <span
                    v-else
                    class="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200"
                    >Activo</span
                  >
                  <span
                    v-if="u.debeCambiarPassword"
                    class="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200"
                    >Clave temporal</span
                  >
                </div>
              </td>
              <td class="text-right whitespace-nowrap">
                <template v-if="puedeGestionar">
                  <button
                    class="btn-icono size-8"
                    title="Editar"
                    aria-label="Editar"
                    @click="abrir(u)"
                  >
                    <Pencil class="size-4" />
                  </button>
                  <button
                    class="btn-icono size-8"
                    title="Restablecer contraseña"
                    aria-label="Restablecer contraseña"
                    @click="restablecer = u"
                  >
                    <KeyRound class="size-4" />
                  </button>
                  <button
                    v-if="u.id !== sesion.usuario?.id"
                    class="btn-icono size-8"
                    :class="u.activo ? 'hover:text-rose-600' : 'hover:text-emerald-600'"
                    :title="u.activo ? 'Desactivar' : 'Activar'"
                    :aria-label="u.activo ? 'Desactivar' : 'Activar'"
                    @click="cambiarEstado(u)"
                  >
                    <Power class="size-4" />
                  </button>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
        <EstadoVacio v-else-if="!cargando" :icono="Users" texto="Sin usuarios" />
      </div>
      <BarraPaginacion
        :pagina="Number(filtros.pagina)"
        :paginas="paginas"
        :total="total"
        @cambiar="filtros.pagina = $event"
      />
    </div>

    <div v-else class="grid gap-5 md:grid-cols-2">
      <div v-for="r in roles" :key="r.id" class="tarjeta">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-start gap-3">
            <div
              class="grid size-10 shrink-0 place-items-center rounded-xl bg-marca-50 text-marca-600 ring-1 ring-marca-100"
            >
              <ShieldCheck class="size-5" />
            </div>
            <div>
              <h2 class="titulo-seccion">{{ r.nombre }}</h2>
              <p class="text-sm text-slate-500">
                {{ r.descripcion }} · {{ r.usuarios }} usuario(s)
              </p>
            </div>
          </div>
          <button
            v-if="sesion.tiene('roles.gestionar') && r.codigo !== 'ADMIN'"
            class="btn-secundario btn-chico"
            @click="editarRol(r)"
          >
            Permisos
          </button>
        </div>
        <div class="mt-4 flex flex-wrap gap-1.5">
          <span
            v-for="p in r.permisos"
            :key="p"
            class="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600"
            >{{ p }}</span
          >
        </div>
      </div>
    </div>

    <VentanaModal
      v-if="edicion"
      :titulo="edicion === 'nuevo' ? 'Nuevo usuario' : 'Editar usuario'"
      @cerrar="edicion = null"
    >
      <form v-validar id="form-usuario" class="grid gap-4 sm:grid-cols-2" @submit.prevent="guardar">
        <p
          v-if="error"
          class="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200 sm:col-span-2"
        >
          {{ error }}
        </p>
        <label
          ><span class="etiqueta">Nombres *</span
          ><input v-model="form.nombres" class="campo" required
        /></label>
        <label
          ><span class="etiqueta">Apellidos *</span
          ><input v-model="form.apellidos" class="campo" required
        /></label>
        <label
          ><span class="etiqueta">Usuario *</span
          ><input v-model="form.username" class="campo" required pattern="[a-zA-Z0-9._\-]{3,40}"
        /></label>
        <label>
          <span class="etiqueta">Rol *</span>
          <select v-model="form.rolId" class="campo" required :disabled="esPropio">
            <option value="" disabled>Elegir…</option>
            <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.nombre }}</option>
          </select>
        </label>
        <label v-if="edicion === 'nuevo'" class="sm:col-span-2">
          <span class="etiqueta">Contraseña temporal *</span>
          <input
            v-model="form.password"
            type="password"
            class="campo"
            required
            pattern="(?=.*[A-Za-z])(?=.*\d).{8,72}"
            data-mensaje="Al menos 8 caracteres, con letras y números"
            autocomplete="new-password"
          />
          <span class="mt-1.5 block text-xs text-slate-500"
            >8 o más caracteres, con letras y números. Se pedirá cambiarla al ingresar.</span
          >
        </label>
        <label
          ><span class="etiqueta">C.I.</span
          ><input
            v-model="form.ci"
            class="campo"
            inputmode="numeric"
            maxlength="12"
            pattern="\d{4,12}"
            data-mensaje="Solo números, de 4 a 12 dígitos"
        /></label>
        <label
          ><span class="etiqueta">Teléfono</span
          ><input
            v-model="form.telefono"
            class="campo"
            inputmode="tel"
            maxlength="20"
            pattern="[\d +\-]{7,20}"
            data-mensaje="Solo números, espacios o guiones"
        /></label>
        <label class="sm:col-span-2"
          ><span class="etiqueta">Correo</span
          ><input v-model="form.email" type="email" maxlength="120" class="campo"
        /></label>
      </form>
      <template #pie>
        <button type="button" class="btn-secundario" @click="edicion = null">Cancelar</button>
        <button class="btn-primario" form="form-usuario">Guardar</button>
      </template>
    </VentanaModal>

    <VentanaModal
      v-if="restablecer"
      :titulo="`Restablecer contraseña`"
      :descripcion="`@${restablecer.username} · también desbloquea la cuenta`"
      ancho="sm"
      :enviar="guardarClave"
      @cerrar="restablecer = null"
    >
      <label class="block"
        ><span class="etiqueta">Nueva contraseña temporal</span
        ><input
          v-model="nuevaClave"
          type="password"
          class="campo"
          autocomplete="new-password"
          required
          minlength="8"
          maxlength="72"
      /></label>
      <p class="mt-2 text-xs text-slate-500">El usuario deberá cambiarla al ingresar.</p>
      <template #pie>
        <button type="button" class="btn-secundario" @click="restablecer = null">Cancelar</button>
        <button type="submit" class="btn-primario"><KeyRound /> Restablecer</button>
      </template>
    </VentanaModal>

    <VentanaModal
      v-if="rolEditado"
      :titulo="`Permisos: ${rolEditado.nombre}`"
      ancho="lg"
      @cerrar="rolEditado = null"
    >
      <div class="grid gap-4 sm:grid-cols-2">
        <fieldset v-for="m in modulos" :key="m" class="rounded-xl p-4 ring-1 ring-slate-200">
          <legend class="px-1 text-xs font-semibold tracking-wider text-slate-500 uppercase">
            {{ m }}
          </legend>
          <label
            v-for="p in permisos.filter((x) => x.modulo === m)"
            :key="p.id"
            class="flex items-start gap-2.5 py-1 text-sm"
          >
            <input
              v-model="marcados"
              type="checkbox"
              :value="p.codigo"
              class="mt-0.5 size-4 rounded accent-marca-600"
            />
            <span>{{ p.descripcion }}</span>
          </label>
        </fieldset>
      </div>
      <template #pie>
        <button class="btn-secundario" @click="rolEditado = null">Cancelar</button>
        <button class="btn-primario" @click="guardarPermisos">Guardar permisos</button>
      </template>
    </VentanaModal>
  </div>
</template>

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { alExpirarSesion, http, token } from '@/api/http'

export interface Usuario {
  id: number
  username: string
  nombreCompleto: string
  email: string | null
  rol: string
  permisos: string[]
  debeCambiarPassword: boolean
}

export const useSesion = defineStore('sesion', () => {
  const usuario = ref<Usuario | null>(null)
  const cargado = ref(false)

  const autenticado = computed(() => !!usuario.value)
  const tiene = (...permisos: string[]) =>
    !!usuario.value && permisos.some((p) => usuario.value!.permisos.includes(p))

  async function login(username: string, password: string) {
    const r = await http.post<{ accessToken: string; usuario: Usuario }>('/auth/login', {
      username,
      password,
    })
    token.guardar(r.data.accessToken)
    usuario.value = r.data.usuario
    cargado.value = true
    return r.data.usuario
  }

  /** Recupera la sesión al recargar la página (si hay token válido). */
  async function cargar() {
    if (cargado.value) return
    cargado.value = true
    if (!token.obtener()) return
    try {
      usuario.value = (await http.get<Usuario>('/auth/perfil')).data
    } catch {
      token.borrar()
      usuario.value = null
    }
  }

  async function cambiarPassword(actual: string, nueva: string) {
    await http.post('/auth/cambiar-password', { actual, nueva })
    if (usuario.value) usuario.value.debeCambiarPassword = false
  }

  function logout() {
    token.borrar()
    usuario.value = null
  }

  return { usuario, cargado, autenticado, tiene, login, cargar, cambiarPassword, logout }
})

/** Conecta el aviso de sesión expirada (401) con el store y el router. */
export function configurarExpiracion(alSalir: () => void) {
  alExpirarSesion(() => {
    useSesion().logout()
    alSalir()
  })
}

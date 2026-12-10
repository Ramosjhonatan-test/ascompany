import { defineStore } from 'pinia'
import { ref } from 'vue'
import { mensajeError } from '@/api/http'

export interface Aviso {
  id: number
  tipo: 'exito' | 'error' | 'info'
  texto: string
}

/** Notificaciones breves que aparecen en la esquina de la pantalla. */
export const useAvisos = defineStore('avisos', () => {
  const lista = ref<Aviso[]>([])
  let siguiente = 1

  function mostrar(tipo: Aviso['tipo'], texto: string, ms = 4500) {
    const id = siguiente++
    lista.value.push({ id, tipo, texto })
    setTimeout(() => cerrar(id), ms)
  }

  const cerrar = (id: number) => (lista.value = lista.value.filter((a) => a.id !== id))

  return {
    lista,
    cerrar,
    exito: (t: string) => mostrar('exito', t),
    info: (t: string) => mostrar('info', t),
    error: (e: unknown) => mostrar('error', typeof e === 'string' ? e : mensajeError(e), 7000),
  }
})

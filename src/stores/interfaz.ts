import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const CLAVE = 'ascompany.menuColapsado'

/** Estado visual del panel: menú lateral, cajón móvil y buscador rápido. */
export const useInterfaz = defineStore('interfaz', () => {
  const menuColapsado = ref(localStorage.getItem(CLAVE) === '1')
  const menuMovil = ref(false)
  const paleta = ref(false)

  watch(menuColapsado, (v) => localStorage.setItem(CLAVE, v ? '1' : '0'))

  /** Botón hamburguesa: en pantallas grandes contrae el menú; en el celular lo abre como cajón. */
  function alternarMenu() {
    if (window.matchMedia('(min-width: 1024px)').matches) menuColapsado.value = !menuColapsado.value
    else menuMovil.value = !menuMovil.value
  }

  return { menuColapsado, menuMovil, paleta, alternarMenu }
})

import { reactive, ref, watch } from 'vue'
import { http, type Paginado } from '@/api/http'
import { useAvisos } from '@/stores/avisos'

/**
 * Lista paginada con búsqueda y filtros, cargada desde la API.
 * La búsqueda espera 350 ms después de la última tecla antes de consultar.
 */
export function useLista<T>(
  ruta: string,
  filtrosIniciales: Record<string, unknown> = {},
  porPagina = 20,
) {
  const avisos = useAvisos()
  const datos = ref<T[]>([]) as { value: T[] }
  const total = ref(0)
  const paginas = ref(1)
  const cargando = ref(false)
  const extra = ref<Record<string, unknown>>({})
  const filtros = reactive<Record<string, unknown>>({
    buscar: '',
    pagina: 1,
    porPagina,
    ...filtrosIniciales,
  })

  async function cargar() {
    cargando.value = true
    try {
      const params = Object.fromEntries(
        Object.entries(filtros).filter(([, v]) => v !== '' && v !== null && v !== undefined),
      )
      const r = await http.get<Paginado<T> & Record<string, unknown>>(ruta, { params })
      const { datos: d, total: t, paginas: p, ...resto } = r.data
      datos.value = d
      total.value = t
      paginas.value = p
      extra.value = resto
    } catch (e) {
      avisos.error(e)
    } finally {
      cargando.value = false
    }
  }

  let espera: ReturnType<typeof setTimeout> | undefined
  watch(
    () => filtros.buscar,
    () => {
      clearTimeout(espera)
      espera = setTimeout(() => {
        filtros.pagina = 1
        cargar()
      }, 350)
    },
  )
  watch(
    () =>
      Object.entries(filtros)
        .filter(([k]) => k !== 'buscar' && k !== 'pagina')
        .map(([, v]) => v),
    () => {
      filtros.pagina = 1
      cargar()
    },
    { deep: true },
  )
  watch(() => filtros.pagina, cargar)

  return { datos, total, paginas, cargando, filtros, extra, cargar }
}

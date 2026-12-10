/**
 * Pila de ventanas abiertas: con ventanas anidadas (visor o mapa dentro de otra ventana),
 * Esc cierra solo la de arriba y el fondo queda bloqueado hasta cerrar la última.
 */
const pila: symbol[] = []

export function abrirModal(alEscape: () => void, otrasTeclas?: (e: KeyboardEvent) => void) {
  const id = Symbol('modal')
  pila.push(id)
  document.body.style.overflow = 'hidden'
  const esSuperior = () => pila.at(-1) === id
  const tecla = (e: KeyboardEvent) => {
    if (!esSuperior()) return
    if (e.key === 'Escape') {
      e.preventDefault()
      alEscape()
    } else otrasTeclas?.(e)
  }
  window.addEventListener('keydown', tecla)
  return function cerrar() {
    window.removeEventListener('keydown', tecla)
    const i = pila.indexOf(id)
    if (i >= 0) pila.splice(i, 1)
    if (!pila.length) document.body.style.overflow = ''
  }
}

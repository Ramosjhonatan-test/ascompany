import type { Directive } from 'vue'

/**
 * v-validar: validación de formularios con mensajes en español debajo de cada campo.
 *
 * Usa las reglas nativas del HTML (required, pattern, min, max, minlength, type="email"…)
 * y estas reglas propias en atributos:
 *   data-edad-minima="18"   → fecha de nacimiento de un mayor de edad
 *   data-igual-a="#id"      → debe coincidir con otro campo (confirmar contraseña)
 *   data-mensaje="…"        → texto propio para el error de formato (pattern)
 *
 * El error se muestra al salir del campo o al intentar guardar, y desde entonces se
 * revisa mientras se escribe. Al enviar con errores, el foco va al primer campo inválido.
 */

type Campo = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const fechaLegible = (iso: string) => {
  const [a, m, d] = iso.split('-')
  return a && m && d ? `${d}/${m}/${a}` : iso
}

function hace(anios: number) {
  const d = new Date()
  d.setFullYear(d.getFullYear() - anios)
  return d.toISOString().slice(0, 10)
}

function reglasPropias(el: Campo, form: HTMLFormElement): string {
  const v = el.value.trim()
  if (!v) return ''
  const edad = el.dataset.edadMinima
  if (edad && el.type === 'date' && v > hace(Number(edad))) return `Debe ser mayor de ${edad} años`
  const igual = el.dataset.igualA
  if (igual) {
    const otro = form.querySelector<Campo>(igual)
    if (otro && otro.value !== el.value) return 'No coincide con el campo anterior'
  }
  return ''
}

function mensaje(el: Campo): string {
  const v = el.validity
  if (v.customError) return el.validationMessage
  if (v.valueMissing) {
    if (el instanceof HTMLSelectElement) return 'Seleccione una opción'
    if (el.type === 'checkbox') return 'Debe marcar esta opción'
    return 'Este campo es obligatorio'
  }
  if (v.badInput)
    return el.type === 'date' ? 'Fecha incompleta o no válida' : 'Ingrese un número válido'
  if (v.typeMismatch)
    return el.type === 'email' ? 'Correo no válido (ej.: nombre@correo.com)' : 'Formato no válido'
  if (v.patternMismatch) return el.dataset.mensaje || el.title || 'El formato no es válido'
  if (v.tooShort && 'minLength' in el) return `Escriba al menos ${el.minLength} caracteres`
  if (v.tooLong && 'maxLength' in el) return `Máximo ${el.maxLength} caracteres`
  if (el instanceof HTMLInputElement) {
    const fecha = el.type === 'date'
    if (v.rangeUnderflow)
      return fecha ? `No puede ser anterior al ${fechaLegible(el.min)}` : `El mínimo es ${el.min}`
    if (v.rangeOverflow)
      return fecha ? `No puede ser posterior al ${fechaLegible(el.max)}` : `El máximo es ${el.max}`
    if (v.stepMismatch)
      return el.step === '1' || el.step === ''
        ? 'Ingrese un número entero'
        : `Use como máximo ${(el.step.split('.')[1] ?? '').length} decimales`
  }
  return 'Valor no válido'
}

let contador = 0

/** El mensaje va debajo del campo o de su envoltorio (íconos, botón del mapa…). */
function cajaMensaje(el: Campo, crear: boolean): HTMLElement | null {
  el.id ||= `campo-${++contador}`
  const id = `${el.id}-error`
  let caja = document.getElementById(id)
  if (!caja && crear) {
    caja = document.createElement('p')
    caja.id = id
    caja.className = 'error-campo'
    // Fuera del nombre del campo (suele quedar dentro de su <label>); se lee como descripción
    caja.setAttribute('aria-hidden', 'true')
    const ancla =
      el.closest<HTMLElement>('[data-campo]') ??
      (el.parentElement?.classList.contains('relative') ? el.parentElement : el)
    ancla.insertAdjacentElement('afterend', caja)
  }
  return caja
}

function validarCampo(el: Campo, form: HTMLFormElement): boolean {
  if (!el.willValidate) return true
  el.setCustomValidity(reglasPropias(el, form))
  let valido: boolean
  try {
    valido = el.validity.valid
  } catch (e) {
    // Un pattern mal escrito lanza error en el navegador: no debe bloquear el formulario
    console.warn('Regla de validación inválida en', el, e)
    return true
  }
  if (valido) {
    el.removeAttribute('aria-invalid')
    cajaMensaje(el, false)?.remove()
    return true
  }
  el.setAttribute('aria-invalid', 'true')
  const caja = cajaMensaje(el, true)!
  caja.textContent = mensaje(el)
  el.setAttribute('aria-describedby', caja.id)
  return false
}

const esCampo = (t: EventTarget | null): t is Campo =>
  t instanceof HTMLInputElement ||
  t instanceof HTMLSelectElement ||
  t instanceof HTMLTextAreaElement

export const vValidar: Directive<HTMLElement> = {
  mounted(form) {
    if (!(form instanceof HTMLFormElement)) return
    form.noValidate = true
    const tocados = new WeakSet<Campo>()

    // En fase de captura: corre antes que el @submit de la pantalla y lo detiene si hay errores
    form.addEventListener(
      'submit',
      (e) => {
        let primero: Campo | null = null
        for (const el of Array.from(form.elements)) {
          if (!esCampo(el)) continue
          tocados.add(el)
          if (!validarCampo(el, form) && !primero) primero = el
        }
        if (primero) {
          e.preventDefault()
          e.stopImmediatePropagation()
          primero.focus({ preventScroll: true })
          primero.scrollIntoView({ block: 'center', behavior: 'smooth' })
        }
      },
      true,
    )
    form.addEventListener(
      'blur',
      (e) => {
        if (!esCampo(e.target)) return
        if (e.target.value !== '' || tocados.has(e.target)) {
          tocados.add(e.target)
          validarCampo(e.target, form)
        }
      },
      true,
    )
    const revisar = (e: Event) => {
      if (esCampo(e.target) && tocados.has(e.target)) validarCampo(e.target, form)
      // Confirmaciones: al cambiar el original se revisa también la copia
      for (const copia of form.querySelectorAll<Campo>('[data-igual-a]'))
        if (tocados.has(copia)) validarCampo(copia, form)
    }
    form.addEventListener('input', revisar)
    form.addEventListener('change', revisar)
  },
}

declare module 'vue' {
  interface GlobalDirectives {
    vValidar: typeof vValidar
  }
}

import { describe, it, expect, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import InicioView from '../views/InicioView.vue'
import type { EstadoSalud } from '@/api/http'

vi.mock('@/api/http', () => ({
  verificarSalud: vi
    .fn<() => Promise<EstadoSalud>>()
    .mockResolvedValue({ estado: 'ok', baseDatos: 'ok', fecha: '' }),
}))

describe('InicioView', () => {
  it('muestra los accesos para clientes y personal, y el estado del servidor', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:p(.*)*', component: { template: '<div />' } }],
    })
    const wrapper = mount(InicioView, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('Consultar mi préstamo')
    expect(wrapper.text()).toContain('Ingreso del personal')
    expect(wrapper.get('[data-test="estado-conexion"]').text()).toContain('Servidor conectado')
  })
})

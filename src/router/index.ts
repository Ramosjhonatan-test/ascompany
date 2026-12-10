import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import InicioView from '../views/InicioView.vue'
import { configurarExpiracion, useSesion } from '@/stores/sesion'
import { rutaInicial } from './menu'

const panel: RouteRecordRaw[] = [
  { path: '', name: 'panel', redirect: () => ({ name: rutaInicial(useSesion().tiene) }) },
  {
    path: 'dashboard',
    name: 'dashboard',
    component: () => import('../views/panel/DashboardView.vue'),
    meta: { titulo: 'Panel de indicadores', permisos: ['reportes.ver'] },
  },
  {
    path: 'clientes',
    name: 'clientes',
    component: () => import('../views/panel/ClientesView.vue'),
    meta: { titulo: 'Clientes', permisos: ['clientes.ver'] },
  },
  {
    path: 'clientes/:id',
    name: 'cliente',
    component: () => import('../views/panel/ClienteDetalleView.vue'),
    props: true,
    meta: { titulo: 'Cliente', permisos: ['clientes.ver'] },
  },
  {
    path: 'garantes',
    name: 'garantes',
    component: () => import('../views/panel/GarantesView.vue'),
    meta: { titulo: 'Garantes', permisos: ['clientes.ver'] },
  },
  {
    path: 'prestamos',
    name: 'prestamos',
    component: () => import('../views/panel/PrestamosView.vue'),
    meta: { titulo: 'Préstamos', permisos: ['prestamos.ver'] },
  },
  {
    path: 'prestamos/nuevo',
    name: 'prestamo-nuevo',
    component: () => import('../views/panel/NuevoPrestamoView.vue'),
    meta: { titulo: 'Nuevo préstamo', permisos: ['prestamos.crear'] },
  },
  {
    path: 'prestamos/:id',
    name: 'prestamo',
    component: () => import('../views/panel/PrestamoDetalleView.vue'),
    props: true,
    meta: { titulo: 'Préstamo', permisos: ['prestamos.ver'] },
  },
  {
    path: 'simulador',
    name: 'simulador',
    component: () => import('../views/panel/SimuladorView.vue'),
    meta: { titulo: 'Simulador de préstamos', permisos: ['prestamos.ver', 'prestamos.crear'] },
  },
  {
    path: 'pagos',
    name: 'pagos',
    component: () => import('../views/panel/PagosView.vue'),
    meta: { titulo: 'Pagos', permisos: ['pagos.ver'] },
  },
  {
    path: 'cobranza',
    name: 'cobranza',
    component: () => import('../views/panel/CobranzaView.vue'),
    meta: { titulo: 'Cartera en mora y cobranza', permisos: ['cobranza.ver'] },
  },
  {
    path: 'reportes',
    name: 'reportes',
    component: () => import('../views/panel/ReportesView.vue'),
    meta: { titulo: 'Reportes', permisos: ['reportes.ver'] },
  },
  {
    path: 'usuarios',
    name: 'usuarios',
    component: () => import('../views/panel/UsuariosView.vue'),
    meta: { titulo: 'Usuarios y roles', permisos: ['usuarios.ver'] },
  },
  {
    path: 'configuracion',
    name: 'configuracion',
    component: () => import('../views/panel/ConfiguracionView.vue'),
    meta: { titulo: 'Configuración', permisos: ['parametros.gestionar'] },
  },
  {
    path: 'bitacora',
    name: 'bitacora',
    component: () => import('../views/panel/BitacoraView.vue'),
    meta: { titulo: 'Bitácora de operaciones', permisos: ['bitacora.ver'] },
  },
  {
    path: 'perfil',
    name: 'perfil',
    component: () => import('../views/panel/PerfilView.vue'),
    meta: { titulo: 'Mi perfil' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'inicio', component: InicioView, meta: { titulo: 'Inicio', publica: true } },
    {
      // Módulo público: el cliente consulta su préstamo con CI, fecha de nacimiento y N° de crédito
      path: '/consulta',
      name: 'consulta',
      component: () => import('../views/ConsultaView.vue'),
      meta: { titulo: 'Consulta de préstamos', publica: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { titulo: 'Ingreso del personal', publica: true },
    },
    {
      path: '/panel',
      component: () => import('../layouts/PanelLayout.vue'),
      children: panel,
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'no-encontrado',
      component: () => import('../views/NoEncontradoView.vue'),
      meta: { titulo: 'Página no encontrada', publica: true },
    },
  ],
})

/** Control de acceso en la interfaz (el servidor vuelve a verificar cada permiso). */
router.beforeEach(async (to) => {
  const sesion = useSesion()
  await sesion.cargar()
  if (to.meta.publica) {
    if (to.name === 'login' && sesion.autenticado) return { name: 'panel' }
    return true
  }
  if (!sesion.autenticado) return { name: 'login', query: { volver: to.fullPath } }
  if (sesion.usuario?.debeCambiarPassword && to.name !== 'perfil')
    return { name: 'perfil', query: { cambiar: '1' } }
  if (to.meta.permisos && !sesion.tiene(...to.meta.permisos)) return { name: 'panel' }
  return true
})

router.afterEach((to) => {
  document.title = `${to.meta.titulo ?? 'Sistema'} · ASCOMPANY S.R.L.`
})

configurarExpiracion(() => router.push({ name: 'login', query: { expirada: '1' } }))

export default router

import {
  BarChart3,
  Calculator,
  FileText,
  FilePlus2,
  Handshake,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  TriangleAlert,
  Users,
  Wallet,
} from '@/iconos'
import type { Component } from 'vue'

export interface ItemMenu {
  titulo: string
  ruta: string
  icono: Component
  /** El usuario necesita al menos uno de estos permisos para ver la opción */
  permisos?: string[]
}

export const MENU: { titulo: string; items: ItemMenu[] }[] = [
  {
    titulo: 'General',
    items: [
      {
        titulo: 'Panel de indicadores',
        ruta: 'dashboard',
        icono: LayoutDashboard,
        permisos: ['reportes.ver'],
      },
    ],
  },
  {
    titulo: 'Créditos',
    items: [
      { titulo: 'Clientes', ruta: 'clientes', icono: Users, permisos: ['clientes.ver'] },
      { titulo: 'Garantes', ruta: 'garantes', icono: Handshake, permisos: ['clientes.ver'] },
      { titulo: 'Préstamos', ruta: 'prestamos', icono: FileText, permisos: ['prestamos.ver'] },
      {
        titulo: 'Nuevo préstamo',
        ruta: 'prestamo-nuevo',
        icono: FilePlus2,
        permisos: ['prestamos.crear'],
      },
      {
        titulo: 'Simulador',
        ruta: 'simulador',
        icono: Calculator,
        permisos: ['prestamos.ver', 'prestamos.crear'],
      },
    ],
  },
  {
    titulo: 'Cobranza',
    items: [
      { titulo: 'Pagos', ruta: 'pagos', icono: Wallet, permisos: ['pagos.ver'] },
      {
        titulo: 'Cartera en mora',
        ruta: 'cobranza',
        icono: TriangleAlert,
        permisos: ['cobranza.ver'],
      },
      { titulo: 'Reportes', ruta: 'reportes', icono: BarChart3, permisos: ['reportes.ver'] },
    ],
  },
  {
    titulo: 'Administración',
    items: [
      {
        titulo: 'Usuarios y roles',
        ruta: 'usuarios',
        icono: ShieldCheck,
        permisos: ['usuarios.ver'],
      },
      {
        titulo: 'Configuración',
        ruta: 'configuracion',
        icono: Settings,
        permisos: ['parametros.gestionar'],
      },
      { titulo: 'Bitácora', ruta: 'bitacora', icono: ScrollText, permisos: ['bitacora.ver'] },
    ],
  },
]

/** Primera pantalla a la que el usuario tiene acceso (después de iniciar sesión). */
export function rutaInicial(tiene: (...p: string[]) => boolean): string {
  for (const s of MENU)
    for (const i of s.items) if (!i.permisos || tiene(...i.permisos)) return i.ruta
  return 'perfil'
}

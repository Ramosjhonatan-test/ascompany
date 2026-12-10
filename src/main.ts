import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import { vValidar } from './directivas/validar'
import router from './router'

const app = createApp(App)

// Estilo por defecto de todos los íconos (Phosphor): dos tonos
app.provide('weight', 'duotone')

// Validación de formularios con mensajes en español (ver directivas/validar.ts)
app.directive('validar', vValidar)

app.use(createPinia())
app.use(router)

app.mount('#app')

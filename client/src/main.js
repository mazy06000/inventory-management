import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import '@fontsource-variable/archivo/wdth.css'
import './styles/tokens.css'
import { initTheme } from './composables/useTheme'
import App from './App.vue'
import Dashboard from './views/Dashboard.vue'
import Inventory from './views/Inventory.vue'
import Orders from './views/Orders.vue'
import Demand from './views/Demand.vue'
import Spending from './views/Spending.vue'
import Reports from './views/Reports.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Dashboard },
    { path: '/inventory', component: Inventory },
    { path: '/orders', component: Orders },
    { path: '/demand', component: Demand },
    { path: '/spending', component: Spending },
    { path: '/reports', component: Reports }
  ]
})

// Apply the saved (or OS-preferred) theme to <html> before mounting. Doing it in a
// component's onMounted would render one frame with the light tokens first.
initTheme()

const app = createApp(App)
app.use(router)
app.mount('#app')

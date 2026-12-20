import { createApp } from 'vue'
import App from './App.vue'
import router from './router/index.js'
import './theme.css'

const app = createApp(App)
app.use(router)
app.mount('#app')

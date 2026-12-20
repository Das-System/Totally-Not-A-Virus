import { createApp } from 'vue'
import App from "./App.vue"
import { ROUTER } from './utils/routs'

createApp(App).use(ROUTER).mount('.app-shell')


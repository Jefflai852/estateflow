// 啟動入口。先載入共用樣式，再讓所有頁面共用同一個 Pinia 和路由器。
import './assets/tailwind.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

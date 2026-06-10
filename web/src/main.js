import { createApp } from "vue";
import { createPinia } from "pinia";

import ElementPlus from "element-plus";
import "element-plus/dist/index.css";

// ✅ Element Plus 中文语言包（解决 June/Mon 等英文显示）
import zhCn from "element-plus/es/locale/lang/zh-cn";

import App from "./App.vue";
import router from "./router";

const app = createApp(App);

app.use(createPinia());
app.use(router);

// ✅ 关键：Element Plus 全局中文
app.use(ElementPlus, { locale: zhCn });

app.mount("#app");
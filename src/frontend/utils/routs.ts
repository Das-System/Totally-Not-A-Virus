import { createRouter, createWebHashHistory } from "vue-router";
import Home from "../pages/Home.vue";

const ROUTS = [
    { path: '/', component: Home },
    { path: '/login', component: () => import("../pages/Login.vue") },
    { path: '/battle', component: () => import("../pages/Battle.vue") }
]

export const ROUTER = createRouter({
    history: createWebHashHistory(),
    routes: ROUTS,
})

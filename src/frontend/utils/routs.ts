import { createRouter, createWebHashHistory } from "vue-router";
import Home from "../components/Home.vue";

const ROUTS = [
    { path: '/', component: Home },
    { path: '/login', component: () => import("../components/Login.vue") }
]

export const ROUTER = createRouter({
    history: createWebHashHistory(),
    routes: ROUTS,
})

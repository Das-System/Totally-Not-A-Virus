import { createRouter, createWebHashHistory } from "vue-router";
import Home from "../components/Home.vue";

const ROUTS = [
    { path: '/', component: Home },
]

export const ROUTER = createRouter({
    history: createWebHashHistory(),
    routes: ROUTS,
})

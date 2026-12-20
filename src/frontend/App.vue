<template>
    <Header />
    <router-view></router-view>
</template>
<script setup lang="ts">
import Header from './components/Header.vue';

</script>
<style>
:root {
    /* Primary Colors Light */
    --primary-color: hsl(0deg 0% 90%);
    --primary-color-02: #808080;
    --primary-color-03: #595959;

    /* Primary Colors Dark */
    --primary-color-dark: hsl(0deg 0% 50%);
    --primary-color-02-dark: hsl(0deg 0% 30%);
    --primary-color-03-dark: hsl(0deg 0% 15%);

    /* Accent colors */
    --green: #a7c080;
    --aqua: #83c092;
    --blue: #7fbbb3;
    --yellow: #dbbc7f;
    --orange: #e69875;
    --red: #e67e80;
    --purple: #d699b6;

    /* UI */
    --border: #475258;
    --selection: #4b565c;
}

.app-shell {
    min-height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
    color: var(--primary-color);
    background: var(--primary-color-dark);
    font-family: system-ui, sans-serif;
}
</style>

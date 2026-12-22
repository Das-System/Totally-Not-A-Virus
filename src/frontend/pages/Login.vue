<template>
    <div class="wraper">
        <h1>{{ text_3 }}</h1>
        <form id="loginFealds">
            <label for="name">{{ text_4 }}</label>
            <input type="text" id="name">
            <label for="password">{{ text_5 }}</label>
            <input type="text" id="password">
            <lable for="password2" v-if="register">{{ text_7 }}</lable>
            <input id="password2" v-if="register">
        </form>
        <div class="buttons">
            <button id="next" @click="change">{{ text_6 }}</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
let text_3 = ref('Login')
let text_4 = ref('Username:')
let text_5 = ref('Password:')
let text_7 = ref('Repeat Password:')
let text_6 = ref('Register')

let register = ref(false)
function change(): void {
    register.value = !register.value;
    if (register.value) {
        text_6.value = 'Login'
    }
    else {
        text_6.value = 'Register'
    }
}
</script>

<style scoped>
.wraper {
    margin-top: 30vh;
    width: 20vw;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    color: var(--primary-color-02-dark);
    border: 2px solid var(--border);
    background-color: var(--yellow);
}

#loginFealds {
    align-self: center;
    display: flex;
    flex-direction: column;
}

.buttons {
    display: flex;
    justify-content: space-between;
}

#next {
    background-color: var(--yellow);
    color: var(--primary-color-02-dark);
}
</style>

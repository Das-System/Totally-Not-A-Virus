<template>
    <div class="wraper">
        <h1>{{ text_3 }}</h1>
        <form id="loginFealds">
            <label for="name">{{ text_4 }}</label>
            <input type="text" id="name">
            <label for="password">{{ text_5 }}</label>
            <div id="pw">
                <input :type="showPassword ? 'text' : 'password'" id="password">
                <button id="hide password" @click="showPassword = !showPassword">O</button>
            </div>
            <lable for="password2" v-if="register">{{ text_7 }}</lable>
            <div id="pw">
                <input :type="showPassword2 ? 'text' : 'password'" id="password2" v-if="register">
                <button v-if="register" id="hidePassword2" @click="showPassword2 = !showPassword2">O</button>
            </div>
        </form>
        <div class="buttons">
            <button id="confirm" @click="registerConfirm" v-if="register">{{ text_3 }}</button>
            <button id="confirm" @click="login" v-else>{{ text_3 }}</button>
            <button id="next" @click="change">{{ text_6 }}</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ROUTER } from "../utils/routs.ts"
const showPassword = ref(false)
const showPassword2 = ref(false)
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
        text_3.value = 'Register'
    }
    else {
        text_6.value = 'Register'
        text_3.value = 'Login'
    }
}

function login(): void {
    console.log("insert login Handling")
    ROUTER.push("/battle")

}

function registerConfirm(): void {
    console.log("Insert Register Handling")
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

#pw {
    display: inline-flex;
}

#next {
    background-color: var(--yellow);
    color: var(--primary-color-02-dark);
}

#confirm {
    background-color: var(--blue);
}
</style>

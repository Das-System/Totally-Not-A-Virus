<template>
    <div class="battle">
        <button @click="chealth('+')">+</button>
        <button @click="chealth('-')">-</button>
    </div>
    <div class="playerstats">
        <div id="health">
            <p>Health:</p>
            <meter id="health" min="0" :low="redHealth" :high="yellowHealth" optimum="80" :max="maxHealth"
                :value="health">10</meter>
            <p>{{ health }}/{{ maxHealth }}</p>
        </div>
        <div id="stats">
            <ul>
                <li>Strength: {{ strength }}</li>
                <li>Dexterity: {{ dexterity }}</li>
                <li>Intelligence: {{ intelligence }}</li>
                <li>Wisdom: {{ wisdom }}</li>
                <li>Luck: {{ luck }}</li>
            </ul>
        </div>
        <div id="skills"></div>
    </div>
</template>
<script setup lang="ts">
import { ref } from 'vue'

let strength = 12
let dexterity = 12
let intelligence = 12
let wisdom = 12
let luck = 12
let health = ref(35)
let maxHealth = 120

let redHealth = 0.2 * maxHealth
let yellowHealth = 0.5 * maxHealth
// remove me
function chealth(d: string): void {
    if (d == '+') {
        health.value += 5
    } else {
        health.value -= 5
    }
}
</script>
<style>
.battle {
    align-self: stretch;
    flex-grow: 1;
}

.playerstats {
    align-self: stretch;
    flex-shrink: 1;
    background-color: var(--primary-color-03);
}

#health {
    display: inline-flex;
}
</style>

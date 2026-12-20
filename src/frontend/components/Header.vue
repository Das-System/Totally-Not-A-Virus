<template>
    <div class="top">
        <router-link to="/">
            <div id="home">
                Homes
            </div>
        </router-link>
        <router-link to="/login">
            <div id="login">
                User
            </div>
        </router-link>
    </div>
</template>
<style scoped>
.top {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    min-width: 100%;
    background-color: var(--yellow);
    border: 2px solid var(--border);
}

#home {
    background-color: pink;
    align-self: flex-start;
}

#login {
    background-color: blueviolet;
}
</style>

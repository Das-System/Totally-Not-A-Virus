<template>
    <div class="wraper">
        <h1>text id 3 login title</h1>
        <form id="loginFealds">
            <label for="name"> test id 4 username:</label>
            <input type="text" id="name">
            <label for="password">text id 5 password:</label>
            <input type="text" id="password">
        </form>
    </div>
</template>
<style scoped>
.wraper {
    margin-top: 30vh;
    display: flex;
    flex-direction: column;
    background-color: var(--primary-color-03);
}

#loginFealds {
    align-self: center;
    display: flex;
    flex-direction: column;
}
</style>

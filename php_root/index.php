<!DOCTYPE html>
<html>

<head>
    <meta charset="UTF-8">
    <link rel="stylesheet" href="styles.css">
    <title><?= "TotallyNotAVirus" ?></title>
</head>

<body class="app-shell">
    <script type="module">
        const { createApp, ref } = Vue
        createApp({
            setup() {
            const message = ref('Hello vue!')
            return {
                message
            }
            }
        }).mount('#app')
    </script>
</body>

</html>
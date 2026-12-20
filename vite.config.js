import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
    base: "/dist/",
    plugins: [vue()],
    build: {
        outDir: "php_root/dist",
        emptyOutDir: true,
        rollupOptions: {
            input: fileURLToPath(new URL("./src/frontend/main.ts", import.meta.url)),
            output: {
                entryFileNames: "assets/main.js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: "assets/[name][extname]"
            }
        }
    }
});

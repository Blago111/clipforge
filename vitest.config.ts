import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
    plugins: [react()],
    test: {
        environment: "node",
        include: ["tests/unit.test.ts", "tests/**/*.unit.ts"],
        exclude: ["tests/e2e.test.ts", "tests/**/*.spec.ts"],
        globals: true,
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
});

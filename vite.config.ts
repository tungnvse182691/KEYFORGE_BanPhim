import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

export default defineConfig(({ mode, command }) => {
  const { VITE_MOCK } = loadEnv(mode, ".", "VITE_");
  const enabled =
    VITE_MOCK === "true" ||
    (command === "serve" && mode === "development" && VITE_MOCK !== "false");
  return {
    plugins: [react(), tailwind()],
    define: { __KEYFORGE_MOCK__: JSON.stringify(enabled) },
  };
});

/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, "../../", ["SERVER_PORT", "WEB_PORT"]);
  const backend = "127.0.0.1:" + (env.SERVER_PORT || 8787);
  return {
    plugins: [react()],
    base: "./",
    publicDir: "../../assets",
    build: {
      outDir: mode === "showcase" ? "dist-pages" : "dist",
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes("/three/build/three.core.js")) return "three-core";
          },
        },
      },
    },
    server: {
      port: Number(env.WEB_PORT || 5173),
      proxy:
        mode === "showcase"
          ? undefined
          : {
              "/api": { target: "http://" + backend, rewrite: (p: string) => p.replace(/^\/api/, "") },
              "/ws": { target: "ws://" + backend, ws: true },
            },
    },
    test: { environment: "jsdom" },
  };
});

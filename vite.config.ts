/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

export default defineConfig({
  plugins: [
    dts({
      tsconfigPath: "tsconfig.app.json",
    }),
  ],
  build: {
    lib: {
      entry: "src/index.ts",
      name: "ThreeJsModule",
      formats: ["es", "cjs"],
      fileName: "index",
    },
    rollupOptions: {
      external: ["three"],
    },
    sourcemap: true,
  },
  test: {
    globals: true,
    environment: "node",
  },
});

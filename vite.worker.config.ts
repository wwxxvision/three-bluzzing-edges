import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: "src/workers/edge.worker.ts",
      formats: ["es"],
      fileName: "edge-worker",
    },
    outDir: "dist",
    emptyOutDir: false,
    sourcemap: false,
  },
});

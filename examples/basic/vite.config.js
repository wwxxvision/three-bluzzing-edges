import { defineConfig } from "vite";
import path from "path";

const __dirname = path.dirname(new URL(import.meta.url).pathname);

export default defineConfig({
  root: __dirname,
  server: {
    fs: {
      allow: ["..", path.resolve(__dirname, "../../dist")],
    },
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    },
  },
  resolve: {
    alias: {
      "three-bluzzing-edges": path.resolve(__dirname, "../../dist/index.js"),
    },
  },
});

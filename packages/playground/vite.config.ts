import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "butterfly-garden": path.resolve(__dirname, "../butterfly-garden/src/index.ts")
    }
  }
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" = relative Pfade, damit die App lokal und unter github.io/<repo>/ läuft.
export default defineConfig({
  base: "./",
  plugins: [react()],
});

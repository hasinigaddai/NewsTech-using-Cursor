import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    proxy: {
      "/articles": "http://localhost:5000",
      "/chats": "http://localhost:5000",
      "/ai": "http://localhost:5000",
      "/health": "http://localhost:5000",
      "/news": "http://localhost:5000",
      "/fetch-and-process-news": "http://localhost:5000",
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));

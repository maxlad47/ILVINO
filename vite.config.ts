import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { VitePWA } from "vite-plugin-pwa"

// GitHub Pages sert l'app sous /ILVINO/.
const base = "/ILVINO/"

export default defineConfig({
  base,
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.png", "favicon.svg"],
      workbox: { globPatterns: ["**/*.{js,css,html,woff2,svg,png,webp}"] },
      manifest: {
        name: "ILVINO",
        short_name: "ILVINO",
        description: "Ma cave à vin",
        lang: "fr",
        display: "standalone",
        start_url: base,
        scope: base,
        background_color: "#120c09",
        theme_color: "#120c09",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
})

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
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,svg,png,webp}"],
        // Le lecteur d'étiquettes est lourd : gardé hors ligne après la première photo.
        globIgnores: ["**/tesseract-core*", "**/worker.min*"],
        runtimeCaching: [
          {
            urlPattern: /\/(assets\/(tesseract-core|worker\.min)|ocr\/)/,
            handler: "CacheFirst",
            options: { cacheName: "lecteur", expiration: { maxEntries: 6 } },
          },
        ],
      },
      manifest: {
        name: "ILVINO",
        short_name: "ILVINO",
        description: "Ma cave à vin",
        lang: "fr",
        display: "standalone",
        start_url: base,
        scope: base,
        background_color: "#000000",
        theme_color: "#000000",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
})

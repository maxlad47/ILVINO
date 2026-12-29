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
  worker: { format: "es" },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.png", "favicon.svg"],
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,svg,png,webp}"],
        // Le lecteur d'étiquettes est lourd : gardé hors ligne après la première photo.
        globIgnores: ["**/reader-*", "**/producers-*", "**/barcode-*", "**/barcodes-*"],
        runtimeCaching: [
          {
            urlPattern: /\/(assets\/(ort-wasm|zxing_reader|reader-|producers-|barcodes?-)|ocr\/)/,
            handler: "CacheFirst",
            options: { cacheName: "lecteur-2", expiration: { maxEntries: 12 } },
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

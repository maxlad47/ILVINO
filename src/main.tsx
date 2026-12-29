import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"
import { startAccount } from "./lib/account"
import { reload } from "./lib/store"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Demande au navigateur de ne pas effacer la cave s'il manque de place.
void navigator.storage?.persist?.()
void reload().then(startAccount)

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"
import { startAccount } from "./lib/account"
import { local } from "./lib/db"
import { startProgress } from "./lib/progress"
import { reload } from "./lib/store"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Demande au navigateur de ne pas effacer la cave s'il manque de place.
void navigator.storage?.persist?.()
// Efface l'accès à l'IA laissé par les anciennes versions.
for (const old of ["ai", "ai-pending", "draft"]) void local.setMeta(old, null)
void Promise.all([reload(), startProgress()]).then(startAccount)

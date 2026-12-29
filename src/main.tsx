import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"
import { toast } from "sonner"
import { startAi } from "./lib/ai"
import { startAccount } from "./lib/account"
import { startProgress } from "./lib/progress"
import { reload } from "./lib/store"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Demande au navigateur de ne pas effacer la cave s'il manque de place.
void navigator.storage?.persist?.()
void startAi()
  .catch(() => null)
  .then(async (ai) => {
    await Promise.all([reload(), startProgress()])
    if (ai) toast(ai === "connected" ? "IA reliée" : "L'IA n'a pas pu être reliée. Réessaie.")
    return startAccount()
  })

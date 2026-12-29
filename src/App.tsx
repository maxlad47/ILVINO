import { AnimatePresence, MotionConfig } from "motion/react"
import { useEffect, useRef } from "react"
import { Nav } from "@/components/Nav"
import { Gilding } from "@/components/WineLabel"
import { Toaster } from "@/components/ui/sonner"
import { useRoute } from "@/lib/router"
import { useStore } from "@/lib/store"
import { BottlePage } from "@/pages/BottlePage"
import { BottlesPage } from "@/pages/BottlesPage"
import { BuyPage } from "@/pages/BuyPage"
import { CellarPage } from "@/pages/CellarPage"
import { LessonPage } from "@/pages/LessonPage"
import { DiscoverPage } from "@/pages/DiscoverPage"
import { JournalPage } from "@/pages/JournalPage"
import { QuizPage } from "@/pages/QuizPage"
import { SettingsPage } from "@/pages/SettingsPage"
import { ShelfPage, TRAY } from "@/pages/ShelfPage"
import { WelcomePage } from "@/pages/WelcomePage"
import { WineFormPage } from "@/pages/WineFormPage"

export default function App() {
  const { ready } = useStore()
  return (
    <MotionConfig reducedMotion="user">
      <Gilding />
      {ready && <Content />}
      <Toaster />
    </MotionConfig>
  )
}

function Content() {
  const route = useRoute()
  const { cellar, wines, tastings } = useStore()
  const [, section, id, wineId] = route.split("/")
  // Une étagère s'ouvre par-dessus la cave : même écran, même défilement.
  const screen = section === "etagere" ? "" : section === "decouvrir" ? route : section

  // Un nouvel écran s'ouvre en haut ; un retour retrouve sa place.
  const seen = useRef({ depth: 0, at: {} as Record<string, number> })
  useEffect(() => {
    const { at, depth } = seen.current
    const now = (window.history.state?.depth as number | undefined) ?? 0
    seen.current.depth = now
    window.scrollTo(0, now < depth ? (at[screen] ?? 0) : 0)
    const note = () => void (at[screen] = window.scrollY)
    window.addEventListener("scroll", note, { passive: true })
    return () => window.removeEventListener("scroll", note)
  }, [screen, !cellar])

  if (!cellar) return <WelcomePage />

  const edited = section === "modifier" ? wines.find((w) => w.id === id) : undefined
  if (section === "ajouter") return <WineFormPage start={id} cellar={cellar} wines={wines} />
  if (edited) return <WineFormPage key={edited.id} wine={edited} cellar={cellar} wines={wines} />
  if (section === "bouteilles") return <BottlesPage start={id} cellar={cellar} wines={wines} />
  if (section === "journal") return <JournalPage tastings={tastings} />
  if (section === "reglages") return <SettingsPage key={JSON.stringify(cellar)} cellar={cellar} />

  if (section === "decouvrir" && id === "bases") return <LessonPage key={wineId} index={Number(wineId) - 1} />
  if (section === "decouvrir" && id === "quiz") return <QuizPage level={wineId} />
  if (section === "decouvrir" && id) return <DiscoverPage route={route} wines={wines} />

  const shelfOpen = section === "etagere" && (id === TRAY || cellar.shelves.some((s) => s.id === id))
  const wine = shelfOpen && wineId ? wines.find((w) => w.id === wineId && w.bottles.length) : undefined

  return (
    <>
      <div inert={shelfOpen}>
        {section === "decouvrir" ? (
          <DiscoverPage route={route} wines={wines} />
        ) : section === "acheter" ? (
          <BuyPage cellar={cellar} wines={wines} />
        ) : (
          <CellarPage cellar={cellar} wines={wines} open={shelfOpen} />
        )}
        <Nav route={route} />
      </div>
      <AnimatePresence>
        {shelfOpen && <ShelfPage key="shelf" id={id} cellar={cellar} wines={wines} covered={!!wine} />}
      </AnimatePresence>
      <AnimatePresence>
        {wine && <BottlePage key={wine.id} shelfId={id} wine={wine} cellar={cellar} wines={wines} />}
      </AnimatePresence>
    </>
  )
}

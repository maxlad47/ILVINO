import { AnimatePresence, MotionConfig } from "motion/react"
import { useEffect } from "react"
import { Nav } from "@/components/Nav"
import { Gilding } from "@/components/WineLabel"
import { Toaster } from "@/components/ui/sonner"
import { useRoute } from "@/lib/router"
import { useStore } from "@/lib/store"
import { BottlePage } from "@/pages/BottlePage"
import { CellarPage } from "@/pages/CellarPage"
import { JournalPage } from "@/pages/JournalPage"
import { SettingsPage } from "@/pages/SettingsPage"
import { ShelfPage, TRAY } from "@/pages/ShelfPage"
import { SoonPage } from "@/pages/SoonPage"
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
  const screen = section === "etagere" ? "" : section

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen, !cellar])

  if (!cellar) return <WelcomePage />

  const edited = section === "modifier" ? wines.find((w) => w.id === id) : undefined
  if (section === "ajouter") return <WineFormPage cellar={cellar} wines={wines} />
  if (edited) return <WineFormPage key={edited.id} wine={edited} cellar={cellar} wines={wines} />
  if (section === "journal") return <JournalPage tastings={tastings} />
  if (section === "reglages") return <SettingsPage key={JSON.stringify(cellar)} cellar={cellar} />

  const shelfOpen = section === "etagere" && (id === TRAY || cellar.shelves.some((s) => s.id === id))
  const wine = shelfOpen && wineId ? wines.find((w) => w.id === wineId && w.bottles.length) : undefined

  return (
    <>
      <div inert={shelfOpen}>
        {section === "decouvrir" ? (
          <SoonPage title="Découvrir" text="La carte des vignobles de France et les grandes familles de vin arriveront ici." />
        ) : section === "acheter" ? (
          <SoonPage title="Acheter" text="Des idées de domaines par région et par budget arriveront ici." />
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

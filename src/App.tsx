import { AnimatePresence, MotionConfig } from "motion/react"
import { useEffect } from "react"
import { Nav } from "@/components/Nav"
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
      {ready ? <Screens /> : <Backdrop />}
      <Toaster />
    </MotionConfig>
  )
}

/** Le mur de la cave, assombri derrière les écrans de lecture et de saisie. */
const Backdrop = ({ dim }: { dim?: boolean }) => (
  <div className="wall fixed inset-0 -z-10">
    {/* Pénombre sous les textes : en haut sur téléphone, à gauche sur ordinateur. */}
    <div className="absolute inset-0 bg-[linear-gradient(rgb(18_12_9/.8),rgb(18_12_9/.62)_18%,transparent_60%)] lg:bg-[linear-gradient(90deg,rgb(18_12_9/.86),rgb(18_12_9/.74)_32%,transparent_62%)]" />
    <div className={`absolute inset-0 transition-colors duration-500 ${dim ? "bg-background/88" : "bg-background/10"}`} />
  </div>
)

function Screens() {
  const route = useRoute()
  const { cellar } = useStore()
  const section = route.split("/")[1]
  return (
    <>
      <Backdrop dim={!cellar || !["", "etagere"].includes(section)} />
      <Content route={route} />
    </>
  )
}

function Content({ route }: { route: string }) {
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
          <CellarPage cellar={cellar} wines={wines} />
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

import { Compass, Plus, ShoppingBag, Wine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { go, swap } from "@/lib/router"
import { cn } from "@/lib/utils"

const TABS = [
  { path: "/", label: "Cave", icon: Wine },
  { path: "/decouvrir", label: "Découvrir", icon: Compass },
  { path: "/acheter", label: "Acheter", icon: ShoppingBag },
]

/** Barre flottante sur téléphone, barre fine en haut sur ordinateur. */
export function Nav({ route }: { route: string }) {
  const current = TABS.some((t) => t.path === route) ? route : "/"
  return (
    <nav
      aria-label="Principale"
      className="fixed inset-x-0 bottom-[calc(.75rem+env(safe-area-inset-bottom)*.6)] z-20 lg:top-0 lg:bottom-auto lg:border-b lg:bg-black/70 lg:backdrop-blur-xl lg:backdrop-saturate-150"
    >
      <div className="mx-auto flex max-w-md items-center gap-2.5 px-4 lg:h-14 lg:max-w-6xl lg:px-8">
        <span className="mr-6 hidden text-lg font-semibold tracking-[.02em] lg:block">ILVINO</span>
        <div className="glass flex h-16 flex-1 items-center rounded-full p-1 lg:contents">
          {TABS.map(({ path, label, icon: Icon }) => (
            <button
              key={path}
              type="button"
              aria-current={current === path ? "page" : undefined}
              onClick={() => swap(path)}
              className={cn(
                "flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium text-foreground/70 transition-colors focus-visible:outline-2 focus-visible:outline-ring lg:h-11 lg:flex-none lg:px-3.5 lg:text-sm lg:hover:text-foreground",
                current === path && "bg-white/14 text-foreground lg:bg-transparent",
              )}
            >
              <Icon className="size-5.5 lg:hidden" strokeWidth={1.8} />
              {label}
            </button>
          ))}
        </div>
        <Button size="icon" className="size-16 shadow-[0_12px_32px_rgb(0_0_0/.5)] lg:hidden [&_svg]:size-7" aria-label="Ajouter une bouteille" onClick={() => go("/ajouter")}>
          <Plus strokeWidth={1.8} />
        </Button>
        <Button size="sm" className="ml-auto hidden h-9 lg:inline-flex" onClick={() => go("/ajouter")}>
          Ajouter une bouteille
        </Button>
      </div>
    </nav>
  )
}

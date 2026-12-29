import { Compass, Plus, ShoppingBag, Wine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { go, swap } from "@/lib/router"
import { cn } from "@/lib/utils"

const TABS = [
  { path: "/", label: "Cave", icon: Wine },
  { path: "/decouvrir", label: "Découvrir", icon: Compass },
  { path: "/acheter", label: "Acheter", icon: ShoppingBag },
]

export function Nav({ route }: { route: string }) {
  const current = TABS.some((t) => t.path === route) ? route : "/"
  return (
    <nav
      aria-label="Principale"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-[#5b442f] bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:top-0 lg:bottom-auto lg:border-t-0 lg:border-b lg:pb-0"
    >
      <div className="mx-auto flex h-16 max-w-xl items-center gap-1 px-3 lg:h-18 lg:max-w-6xl lg:px-8">
        <span className="mr-8 hidden font-display text-2xl lg:block">ILVINO</span>
        {TABS.map(({ path, label, icon: Icon }) => (
          <button
            key={path}
            type="button"
            aria-current={current === path ? "page" : undefined}
            onClick={() => swap(path)}
            className={cn(
              "flex h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring lg:h-11 lg:flex-none lg:px-4 lg:text-base",
              current === path && "text-primary",
            )}
          >
            <Icon className="size-5.5 lg:hidden" strokeWidth={1.7} />
            {label}
          </button>
        ))}
        <Button size="icon" className="ml-2 lg:hidden" aria-label="Ajouter une bouteille" onClick={() => go("/ajouter")}>
          <Plus />
        </Button>
        <Button size="sm" className="ml-auto hidden text-base lg:inline-flex" onClick={() => go("/ajouter")}>
          Ajouter une bouteille
        </Button>
      </div>
    </nav>
  )
}

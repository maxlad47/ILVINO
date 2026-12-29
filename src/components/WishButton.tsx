import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { saveWishes, useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

/** Met une appellation sur la liste d'achats, ou l'en retire. */
export function WishButton({ name, className }: { name: string; className?: string }) {
  const wishes = useStore().cellar?.wishes ?? []
  const on = wishes.includes(name)
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={on}
      aria-label={on ? `Retirer ${name} de ma liste` : `Mettre ${name} sur ma liste d'achats`}
      className={cn("shrink-0", className)}
      onClick={() => void saveWishes(on ? wishes.filter((w) => w !== name) : [...wishes, name])}
    >
      <Heart className={cn("!size-6 transition-colors", on && "fill-[#ff375f] text-[#ff375f]")} strokeWidth={1.7} />
    </Button>
  )
}

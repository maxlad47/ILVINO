import { useState } from "react"
import { Command, CommandItem, CommandList } from "@/components/ui/command"
import { Command as Cmdk } from "cmdk"
import { searchAppellations, type Appellation } from "@/data/appellations"

type Props = { id: string; value: string; onChange: (text: string) => void; onPick: (a: Appellation) => void }

export function AppellationField({ id, value, onChange, onPick }: Props) {
  const [open, setOpen] = useState(false)
  const results = open ? searchAppellations(value) : []
  return (
    <Command shouldFilter={false} label="Appellation" className="relative h-auto overflow-visible bg-transparent">
      <Cmdk.Input
        id={id}
        value={value}
        onValueChange={(v) => (onChange(v), setOpen(true))}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false)
          // Entrée choisit une suggestion, sans envoyer le formulaire.
          if (e.key === "Enter") e.preventDefault()
        }}
        placeholder="Morgon, Pauillac…"
        className="h-12 w-full rounded-xl border border-transparent bg-white/11 px-3.5 text-base placeholder:text-muted-foreground focus-visible:border-white/45 focus-visible:outline-none"
      />
      <CommandList
        hidden={!results.length}
        onPointerDown={(e) => e.preventDefault()}
        className="absolute inset-x-0 top-full z-10 mt-1.5 rounded-2xl border bg-popover p-1 shadow-2xl"
      >
        {results.map((a) => (
          <CommandItem key={a.name} value={a.name} onSelect={() => (onPick(a), setOpen(false))} className="justify-between">
            <span>{a.name}</span>
            <span className="text-muted-foreground">{a.region}</span>
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  )
}

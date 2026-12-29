export function SoonPage({ title, text }: { title: string; text: string }) {
  return (
    <main className="mx-auto max-w-xl px-6 pt-[calc(4rem+env(safe-area-inset-top))] pb-28 lg:pt-40">
      <h1 className="font-display text-5xl leading-tight">{title}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{text}</p>
    </main>
  )
}

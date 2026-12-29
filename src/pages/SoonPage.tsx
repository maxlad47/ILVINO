export function SoonPage({ title, text }: { title: string; text: string }) {
  return (
    <main className="mx-auto max-w-6xl px-6 lg:px-8 pt-[calc(4rem+env(safe-area-inset-top))] pb-28 lg:pt-40">
      <h1 className="text-5xl leading-[1.05] lg:text-7xl">{title}</h1>
      <p className="mt-4 max-w-md text-xl leading-snug text-muted-foreground">{text}</p>
    </main>
  )
}

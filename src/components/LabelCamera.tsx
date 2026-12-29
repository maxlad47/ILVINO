import { Camera, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { advice, judge, pickFrames } from "@/lib/frames"
import type { Shot } from "@/lib/scan"
import { cn } from "@/lib/utils"

type Props = { what: "label" | "code"; onClose: () => void; onShot: (shot: Shot) => void; onCode: (code: string) => void }

/** Durée de la prise et nombre d'images regardées. */
const TAKE = 2400
const LOOKS = 9

/** Filme l'étiquette quelques secondes, ou cherche le code-barres. Rien ne sort du téléphone. */
export function LabelCamera({ what, onClose, onShot, onCode }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const guide = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<"opening" | "ready" | "taking" | "denied">("opening")
  const [hint, setHint] = useState<string | null>(null)
  const alive = useRef(true)
  const taking = useRef(false)

  useEffect(() => {
    alive.current = true
    dialog.current?.showModal()
    let stream: MediaStream | undefined
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1440 } } })
        if (!alive.current) return stream.getTracks().forEach((t) => t.stop())
        video.current!.srcObject = stream
        await video.current!.play()
        if (alive.current) setState("ready")
      } catch {
        if (alive.current) setState("denied")
      }
    })()
    return () => {
      alive.current = false
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  // Pendant qu'on vise : un conseil, ou le code-barres dès qu'il passe.
  useEffect(() => {
    if (state !== "ready") return
    let timer = 0
    let stopped = false
    const look = async () => {
      const v = video.current
      if (stopped || !v?.videoWidth) return
      if (what === "code") {
        const code = await import("@/lib/barcode").then((m) => m.readCode(draw(v, 1280).pixels())).catch(() => null)
        if (stopped) return
        if (code) {
          onCode(code)
          return onClose()
        }
      } else setHint(advice(judge(draw(v, 360, guide.current).pixels())))
      timer = window.setTimeout(() => void look(), what === "code" ? 150 : 500)
    }
    void look()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [state, what])

  async function take() {
    const v = video.current
    if (!v || taking.current) return
    taking.current = true
    setState("taking")
    const frames: { sharp: number; canvas: HTMLCanvasElement }[] = []
    for (let i = 0; i < LOOKS && alive.current; i++) {
      const { sharp } = judge(draw(v, 360, guide.current).pixels())
      frames.push({ sharp, canvas: draw(v, 2560, guide.current).canvas })
      // Ne garde en mémoire que la meilleure image de chaque tiers.
      const best = frames.filter((_, k) => Math.floor(k / 3) === Math.floor(i / 3)).reduce((a, b) => (b.sharp > a.sharp ? b : a))
      for (const f of frames.slice(Math.floor(i / 3) * 3)) if (f !== best) f.canvas.width = f.canvas.height = 0
      await new Promise((r) => setTimeout(r, TAKE / LOOKS))
    }
    if (!alive.current) return
    const files = await Promise.all(
      pickFrames(frames).map(({ canvas }, i) => new Promise<File | null>((done) => canvas.toBlob((b) => done(b && new File([b], `etiquette-${i}.jpg`, { type: "image/jpeg" })), "image/jpeg", 0.92))),
    )
    const shot = files.filter((f) => f !== null)
    if (!alive.current) return
    if (shot.length) onShot(shot)
    onClose()
  }

  const label = what === "label"
  return (
    <dialog ref={dialog} aria-label={label ? "Scanner l'étiquette" : "Scanner le code-barres"} onClose={onClose} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-black text-white">
      <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
      <Button type="button" size="icon" aria-label="Fermer" className="absolute top-[calc(1rem+env(safe-area-inset-top))] left-4 z-10 bg-black/60 text-white hover:bg-black/80" onClick={onClose}>
        <X />
      </Button>
      {state === "denied" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-8 text-center">
          <p className="text-lg">Je n'ai pas accès à la caméra. Autorise-la dans les réglages du téléphone, ou prends une photo.</p>
          <label className={buttonVariants({ size: "lg", className: "cursor-pointer has-focus-visible:outline-2" })}>
            <Camera /> Prendre une photo
            <input
              type="file" accept="image/*" capture="environment" className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (!file) return
                if (label) onShot([file])
                else void import("@/lib/barcode").then((m) => m.readCode(file)).catch(() => null).then((c) => (c ? onCode(c) : toast("Pas de code-barres lisible sur cette photo.")))
                onClose()
              }}
            />
          </label>
        </div>
      ) : (
        <>
          {/* Le cadre : tout ce qui est autour s'assombrit. */}
          <div ref={guide} className={cn("pointer-events-none absolute top-[44%] left-1/2 -translate-1/2 rounded-3xl border-2 border-white/90 shadow-[0_0_0_100vmax_rgb(0_0_0/.45)]", label ? "aspect-[3/4] w-[min(82vw,52vh)]" : "aspect-[8/5] w-[min(82vw,60vh)]")} />
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-5 px-6 pb-[calc(2rem+env(safe-area-inset-bottom))] text-center">
            <p role="status" className="min-h-7 text-lg font-medium">
              {state === "opening" ? "J'ouvre la caméra…" : state === "taking" ? "Ne t'arrête pas, bouge doucement…" : label ? (hint ?? "Remplis le cadre avec l'étiquette") : "Place le code-barres dans le cadre"}
            </p>
            {label && (
              <button type="button" disabled={state !== "ready"} onClick={() => void take()} aria-label="Lire l'étiquette" className="size-20 rounded-full border-4 border-white p-1.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-60">
                <span className={cn("block size-full rounded-full bg-white transition", state === "taking" && "scale-50 animate-pulse bg-red-500 motion-reduce:animate-none")} />
              </button>
            )}
          </div>
        </>
      )}
    </dialog>
  )
}

/** Image de la caméra, telle qu'elle est cadrée à l'écran. Avec un cadre, seulement son contenu et un peu de marge : les bouteilles voisines ne comptent pas. */
function draw(v: HTMLVideoElement, side: number, frame?: HTMLElement | null) {
  const k = Math.max(v.clientWidth / v.videoWidth, v.clientHeight / v.videoHeight) || 1
  const screen = v.getBoundingClientRect()
  const box = frame?.getBoundingClientRect() ?? screen
  const margin = frame ? box.width * 0.06 : 0
  const left = Math.max(screen.left, box.left - margin)
  const top = Math.max(screen.top, box.top - margin)
  const w = Math.min(v.videoWidth, (Math.min(screen.right, box.right + margin) - left) / k)
  const h = Math.min(v.videoHeight, (Math.min(screen.bottom, box.bottom + margin) - top) / k)
  // Du point de l'écran au point de la vidéo, centrée et débordante.
  const x = (left - screen.left - screen.width / 2) / k + v.videoWidth / 2
  const y = (top - screen.top - screen.height / 2) / k + v.videoHeight / 2
  const m = Math.min(1, side / Math.max(w, h))
  const canvas = document.createElement("canvas")
  ;[canvas.width, canvas.height] = [Math.max(1, Math.round(w * m)), Math.max(1, Math.round(h * m))]
  const pen = canvas.getContext("2d", { willReadFrequently: side < 1500 })!
  pen.drawImage(v, x, y, w, h, 0, 0, canvas.width, canvas.height)
  return { canvas, pixels: () => pen.getImageData(0, 0, canvas.width, canvas.height) }
}

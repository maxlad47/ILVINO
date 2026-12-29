import { useEffect, useState } from "react"
import { photoUrl } from "./store"

export function usePhoto(id: string) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    setUrl(null)
    if (id) void photoUrl(id).then((u) => live && setUrl(u))
    return () => void (live = false)
  }, [id])
  return url
}

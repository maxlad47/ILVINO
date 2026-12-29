/** Réduit une photo pour qu'elle reste légère. `enlarge` autorise à agrandir les petites, plus faciles à lire. */
export async function shrink(file: File, max = 900, enlarge = 1, quality = 0.8): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(enlarge, max / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(img.naturalWidth * k)
    canvas.height = Math.round(img.naturalHeight * k)
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL("image/jpeg", quality)
  } finally {
    URL.revokeObjectURL(url)
  }
}

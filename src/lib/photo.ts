/** Partie de la photo à garder, en fractions de sa taille. */
export type Zone = { x: number; y: number; w: number; h: number }

/** Réduit une photo pour qu'elle reste légère. `enlarge` autorise à agrandir les petites, plus faciles à lire. */
export async function shrink(file: File, max = 900, enlarge = 1, quality = 0.8, zone: Zone = { x: 0, y: 0, w: 1, h: 1 }, contrast = false): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const width = img.naturalWidth * zone.w
    const height = img.naturalHeight * zone.h
    const k = Math.min(enlarge, max / Math.max(width, height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(width * k)
    canvas.height = Math.round(height * k)
    const pen = canvas.getContext("2d")!
    pen.drawImage(img, img.naturalWidth * zone.x, img.naturalHeight * zone.y, width, height, 0, 0, canvas.width, canvas.height)
    if (contrast) {
      // Calculé ici : Safari n'applique pas toujours les filtres d'un canvas.
      const pixels = pen.getImageData(0, 0, canvas.width, canvas.height)
      const d = pixels.data
      for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] - 128) * 1.8 + 128
      pen.putImageData(pixels, 0, 0)
    }
    return canvas.toDataURL("image/jpeg", quality)
  } finally {
    URL.revokeObjectURL(url)
  }
}

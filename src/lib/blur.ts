/**
 * Renders a pre-blurred image onto a tiny <canvas> once, so the GPU only scales a small
 * static texture (bilinear filtering is free) instead of running a full-screen CSS Gaussian blur every frame.
 * Works without CORS since pixels are never read back via toDataURL/getImageData.
 */
export interface BlurOptions {
  /** Canvas side in pixels (e.g. 64 for backdrop, 48 for thumbnails). */
  size: number
  /** Proportional Gaussian blur in canvas pixels when Canvas 2D filter is supported. */
  blur: number
  /** Optional extra CSS filter tokens (e.g. 'saturate(1.5) brightness(0.29)'). */
  extra?: string
  /** Fallback downscale pyramid side when ctx.filter is unavailable (older WebKit). */
  fallbackSize?: number
  /** Optional dark tint applied in fallback mode when brightness() filter wasn't supported. */
  fallbackDarken?: number
}

let supportsCanvasFilter: boolean | null = null
function hasCanvasFilter(): boolean {
  if (supportsCanvasFilter !== null) return supportsCanvasFilter
  try {
    const c = document.createElement('canvas')
    c.width = 4
    c.height = 4
    const g = c.getContext('2d')
    if (!g || typeof g.filter !== 'string') return (supportsCanvasFilter = false)
    g.filter = 'brightness(0)'
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 4, 4)
    supportsCanvasFilter = g.getImageData(2, 2, 1, 1).data[0] === 0
  } catch {
    supportsCanvasFilter = false
  }
  return supportsCanvasFilter
}

/**
 * Svelte attachment that paints `url` once onto a canvas with pre-baked blur.
 * Calls `onready` once drawn so the caller can fade it in smoothly.
 */
export function paintBlurred(
  canvas: HTMLCanvasElement,
  url: string,
  opts: BlurOptions,
  onready?: () => void,
): () => void {
  let cancelled = false
  const img = new Image()
  img.decoding = 'async'
  img.onload = () => {
    if (cancelled) return
    const s = opts.size
    if (canvas.width !== s) canvas.width = s
    if (canvas.height !== s) canvas.height = s
    const g = canvas.getContext('2d', { alpha: false })
    if (!g) return
    g.imageSmoothingEnabled = true
    g.imageSmoothingQuality = 'high'
    // Pad draw slightly beyond bounds so edge pixels don't bleed black during blur.
    const pad = Math.ceil(opts.blur * 2)
    if (hasCanvasFilter()) {
      g.filter = `blur(${opts.blur}px)${opts.extra ? ' ' + opts.extra : ''}`
      g.drawImage(img, -pad, -pad, s + pad * 2, s + pad * 2)
      g.filter = 'none'
    } else {
      // Two-step downscale/upscale pyramid produces a smooth blur in every browser without ctx.filter.
      const tiny = document.createElement('canvas')
      const ts = opts.fallbackSize ?? Math.max(8, Math.round(s / Math.max(2, opts.blur)))
      tiny.width = ts
      tiny.height = ts
      const tg = tiny.getContext('2d', { alpha: false })
      if (tg) {
        tg.imageSmoothingEnabled = true
        tg.imageSmoothingQuality = 'high'
        tg.drawImage(img, 0, 0, ts, ts)
        g.drawImage(tiny, -2, -2, s + 4, s + 4)
      } else {
        g.drawImage(img, 0, 0, s, s)
      }
      if (opts.fallbackDarken) {
        g.fillStyle = `rgb(16 14 20 / ${opts.fallbackDarken})`
        g.fillRect(0, 0, s, s)
      }
    }
    onready?.()
  }
  img.src = url
  return () => {
    cancelled = true
    img.onload = null
  }
}

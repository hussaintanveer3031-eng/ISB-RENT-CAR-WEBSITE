import { supabase } from '../lib'

const LONG = 2400
const SMALL = 640
export const LOW_RES = 1200

type Box = { x: number; y: number; w: number; h: number }
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c }

/** Where the car is in a picture with a see-through background, or null for an ordinary photo. */
function carBox(img: ImageBitmap): Box | null {
  const k = Math.min(1, 480 / Math.max(img.width, img.height)), c = canvas(img.width * k, img.height * k), g = c.getContext('2d')!
  g.drawImage(img, 0, 0, c.width, c.height)
  const px = g.getImageData(0, 0, c.width, c.height).data
  let clear = 0, x0 = c.width, y0 = c.height, x1 = 0, y1 = 0
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (px[(y * c.width + x) * 4 + 3]! < 24) { clear++; continue }
    x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1)
  }
  if (clear < c.width * c.height * 0.08 || x1 <= x0) return null
  return { x: x0 / k, y: y0 / k, w: (x1 - x0) / k, h: (y1 - y0) / k }
}

const encode = (c: HTMLCanvasElement, clear: boolean) => new Promise<Blob>((done, fail) => {
  const take = (b: Blob | null) => (b ? done(b) : fail(new Error('encode')))
  // Safari cannot write WebP and hands back a PNG, so ordinary photos fall back to JPEG there.
  c.toBlob((b) => (b?.type === 'image/webp' || clear ? take(b) : c.toBlob(take, 'image/jpeg', 0.88)), 'image/webp', 0.88)
})

export interface Ready { full: Blob; small: Blob; ext: string; cut: boolean; width: number; preview: string }

/** Turns any picture into a full-size and a small version. Cut-out cars are placed like the ones that came with the site. */
export async function prepare(file: File): Promise<Ready> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const box = carBox(img)
  let full: HTMLCanvasElement
  if (box) {
    // The car fills 92% of a 5:3 frame and stands on a line near the bottom, so its wheels meet the studio floor.
    const w = Math.min(LONG, Math.max(box.w / 0.92, (box.h / 0.88) * (5 / 3))), h = w * 0.6
    const k = Math.min((w * 0.92) / box.w, (h * 0.88) / box.h)
    full = canvas(w, h)
    full.getContext('2d')!.drawImage(img, box.x, box.y, box.w, box.h, (w - box.w * k) / 2, h * 0.94 - box.h * k, box.w * k, box.h * k)
  } else {
    const k = Math.min(1, LONG / Math.max(img.width, img.height))
    full = canvas(img.width * k, img.height * k)
    full.getContext('2d')!.drawImage(img, 0, 0, full.width, full.height)
  }
  const small = canvas(Math.min(SMALL, full.width), (Math.min(SMALL, full.width) * full.height) / full.width)
  small.getContext('2d')!.drawImage(full, 0, 0, small.width, small.height)
  const [a, b] = await Promise.all([encode(full, !!box), encode(small, !!box)])
  return { full: a, small: b, ext: { 'image/webp': 'webp', 'image/jpeg': 'jpg' }[a.type] ?? 'png', cut: !!box, width: Math.round(box ? box.w : img.width), preview: URL.createObjectURL(b) }
}

/** Uploads both sizes and returns the public address of the full one. */
export async function upload(slug: string, name: string, p: Ready): Promise<string> {
  const path = `${slug}/${name}${p.cut ? '-cut' : ''}-${Date.now()}`, bucket = supabase.storage.from('photos')
  const send = (at: string, body: Blob) => bucket.upload(at, body, { cacheControl: '31536000', contentType: body.type })
  const done = await Promise.all([send(`${path}.${p.ext}`, p.full), send(`${path}-640.${p.ext}`, p.small)])
  if (done.some((d) => d.error)) throw new Error('upload')
  return bucket.getPublicUrl(`${path}.${p.ext}`).data.publicUrl
}

/** Deletes both sizes of one uploaded photo, given its public address. */
export async function removePhoto(url: string) {
  const path = url.split('/public/photos/')[1]
  if (path) await supabase.storage.from('photos').remove([path, path.replace(/\.(\w+)$/, '-640.$1')])
}

export async function removeAll(slug: string) {
  const bucket = supabase.storage.from('photos')
  const { data } = await bucket.list(slug, { limit: 1000 })
  if (data?.length) await bucket.remove(data.map((f) => `${slug}/${f.name}`))
}

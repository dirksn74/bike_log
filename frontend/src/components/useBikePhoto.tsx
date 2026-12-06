import { useRef, useState } from 'react'
import { api } from '../api'
import { useApp } from '../context'
import type { Bike } from '../types'
import { tr } from '../i18n'
import { confirmAction } from './ui/confirm'

const MAX_SIDE = 1600

/** Shrink a phone photo (often 4000 px, 5 MB) to at most 1600 px as JPEG before it is uploaded. */
async function shrink(file: File): Promise<{ blob: Blob; type: string }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85))
    if (blob) return { blob, type: 'image/jpeg' }
  } catch {
    /* the browser cannot read it: send the file as it is, the server says if the type is wrong */
  }
  return { blob: file, type: file.type || 'application/octet-stream' }
}

/**
 * Add / Change photo and Remove photo for the bike page. The file input lives outside any menu (a menu
 * closes on click and would take the input with it): render `input` once and call `pick`/`remove`.
 * Remove only takes the photo off the bike: the file stays in the data folder.
 */
export function useBikePhoto(bike: Bike | null, onChanged: () => void) {
  const { toast } = useApp()
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  async function upload(file: File | undefined) {
    if (!file || !bike) return
    setBusy(true)
    try {
      const { blob, type } = await shrink(file)
      await api.putFile(`/bikes/${bike.id}/photo`, blob, type)
      toast(tr('Photo saved.'))
      onChanged()
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setBusy(false)
      if (ref.current) ref.current.value = ''
    }
  }
  async function remove() {
    if (!bike) return
    if (!(await confirmAction({ title: tr('Remove the photo of {name}?', { name: bike.name }), message: tr('The file stays in the data folder and in full exports.'), confirmLabel: tr('Remove photo') }))) return
    try {
      await api.del(`/bikes/${bike.id}/photo`)
      onChanged()
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const input = <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/*" hidden aria-label={tr('Bike photo file')} onChange={(e) => upload(e.target.files?.[0])} />
  return { input, busy, pick: () => ref.current?.click(), remove }
}

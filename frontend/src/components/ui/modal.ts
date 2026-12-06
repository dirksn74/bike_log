// Shared behaviour of every overlay (dialog, confirmation): a stack so only the top one reacts to Escape
// and Tab, focus moves into the overlay and back to where it was when it closes, and the page behind
// does not scroll. See docs/ux-redesign/DESIGN_SYSTEM.md §4 and §5.
import { type RefObject, useEffect, useRef } from 'react'

const stack: symbol[] = []

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'

function visible(el: HTMLElement) {
  return el.offsetParent !== null || el.getClientRects().length > 0
}

/**
 * Makes `ref` a modal layer while mounted. `onEscape` runs when Escape is pressed and this layer is on top.
 * `initialFocus` is a selector inside the layer to focus first (default: the first field, else the layer).
 */
export function useModalLayer(ref: RefObject<HTMLElement | null>, onEscape: () => void, initialFocus?: string) {
  const escRef = useRef(onEscape)
  useEffect(() => {
    escRef.current = onEscape
  }, [onEscape])
  useEffect(() => {
    const id = Symbol('layer')
    stack.push(id)
    const before = document.activeElement as HTMLElement | null
    document.body.classList.add('modal-open')
    const el = ref.current
    const first =
      (initialFocus && el?.querySelector<HTMLElement>(initialFocus)) ||
      el?.querySelector<HTMLElement>('.sheet-body input:not([type="hidden"]):not([disabled]), .sheet-body select:not([disabled]), .sheet-body textarea:not([disabled])') ||
      el
    // after paint, so content rendered in the same tick is there
    const t = window.setTimeout(() => first?.focus({ preventScroll: true }), 0)
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id || !el) return
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        escRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible)
      if (!items.length) return
      const a = items[0]
      const z = items[items.length - 1]
      if (!el.contains(document.activeElement)) {
        e.preventDefault()
        a.focus()
      } else if (e.shiftKey && document.activeElement === a) {
        e.preventDefault()
        z.focus()
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault()
        a.focus()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', onKey, true)
      const i = stack.indexOf(id)
      if (i >= 0) stack.splice(i, 1)
      if (!stack.length) document.body.classList.remove('modal-open')
      if (before && document.contains(before)) before.focus({ preventScroll: true })
    }
    // the layer is set up once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

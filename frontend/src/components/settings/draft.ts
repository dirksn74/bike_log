// Settings forms with one save bar per category (Phase 6, decision 2, DECISIONS 168).
//
// * Only the fields that changed are sent (PATCH /settings with those keys), so two forms never overwrite
//   each other's values.
// * A failed save keeps what was typed; Discard goes back to the last saved values.
// * While a form has unsaved changes its draft is also kept in sessionStorage: a reload (or the reload that
//   switching the language makes) brings the typed values back instead of losing them.
// * The guard asks before leaving with unsaved changes: links in the app, the browser's back button, and
//   closing or reloading the tab (the browser's own question).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { confirmAction } from '../ui/confirm'
import { tr } from '../../i18n'

const STORE = 'bikelog-settings-draft:'
const dirty = new Set<string>()
const mounted = new Map<string, number>()   // forms on screen now, by id
const listeners = new Set<() => void>()
let quiet = false          // true while the app reloads on purpose (language switch)

function notify() {
  listeners.forEach((f) => f())
}

export function anyUnsaved(): boolean {
  return dirty.size > 0
}

/** The language switch reloads the page; the drafts are in sessionStorage, so no question is needed. */
export function reloadingOnPurpose() {
  quiet = true
}

/** Clear every unsaved mark (after the person chose to leave without saving). */
export function forgetUnsaved() {
  for (const id of dirty) {
    try {
      sessionStorage.removeItem(STORE + id)
    } catch {
      /* private mode */
    }
  }
  dirty.clear()
  notify()
}

export function askToLeave(): Promise<boolean> {
  return confirmAction({
    title: tr('Leave without saving?'),
    message: tr('Your changes on this page are not saved yet.'),
    confirmLabel: tr('Leave without saving'),
    cancelLabel: tr('Stay here'),
  }).then((ok) => {
    if (ok) forgetUnsaved()
    return ok
  })
}

export type Values = Record<string, string>

export interface Draft {
  values: Values
  set: (key: string, value: string) => void
  dirty: boolean
  changed: () => Values
  discard: () => void
  /** after a successful save: the saved values become the new base */
  saved: (values: Values) => void
}

function read(id: string): Values | null {
  try {
    const raw = sessionStorage.getItem(STORE + id)
    return raw ? (JSON.parse(raw) as Values) : null
  } catch {
    return null
  }
}

/** A settings form's values: ``base`` = what is saved now (from the server). */
export function useDraft(id: string, base: Values): Draft {
  const baseKey = JSON.stringify(base)
  const [savedVals, setSavedVals] = useState<Values>(base)
  const [values, setValues] = useState<Values>(() => ({ ...base, ...(read(id) ?? {}) }))
  const first = useRef(true)
  // the server's values changed (e.g. reloaded after a save elsewhere): adopt them as the base
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const b = JSON.parse(baseKey) as Values
    setSavedVals(b)
    setValues((v) => {
      const stored = read(id)
      void v
      return stored ? { ...b, ...stored } : b
    })
  }, [baseKey, id])
  const changedVals = useMemo(() => Object.fromEntries(Object.entries(values).filter(([k, v]) => (savedVals[k] ?? '') !== v)), [values, savedVals])
  const isDirty = Object.keys(changedVals).length > 0
  useEffect(() => {
    try {
      if (isDirty) sessionStorage.setItem(STORE + id, JSON.stringify(changedVals))
      else sessionStorage.removeItem(STORE + id)
    } catch {
      /* private mode: no reload protection, the question still comes */
    }
    if (isDirty) dirty.add(id)
    else dirty.delete(id)
    notify()
  }, [isDirty, changedVals, id])
  // Off screen: the mark goes a moment later. The browser's back button redraws the page before the guard
  // hears of it, so the guard still has to see what was unsaved; going forward again brings the form (and
  // its draft from sessionStorage) back.
  useEffect(() => {
    mounted.set(id, (mounted.get(id) ?? 0) + 1)
    return () => {
      mounted.set(id, (mounted.get(id) ?? 1) - 1)
      window.setTimeout(() => {
        if (mounted.get(id)) return
        dirty.delete(id)
        notify()
      }, 300)
    }
  }, [id])
  const set = useCallback((key: string, value: string) => setValues((v) => ({ ...v, [key]: value })), [])
  const discard = useCallback(() => setValues(savedVals), [savedVals])
  const saved = useCallback((v: Values) => {
    setSavedVals((s) => ({ ...s, ...v }))
  }, [])
  return { values, set, dirty: isDirty, changed: () => changedVals, discard, saved }
}

/** Re-render when any form's unsaved state changes. */
export function useAnyUnsaved(): boolean {
  const [, setTick] = useState(0)
  useEffect(() => {
    const f = () => setTick((t) => t + 1)
    listeners.add(f)
    return () => {
      listeners.delete(f)
    }
  }, [])
  return anyUnsaved()
}

/**
 * While Settings is open: ask before leaving with unsaved changes. Links are caught before they navigate;
 * the browser's back button cannot be stopped, so the page goes forward again and asks; closing or
 * reloading the tab gets the browser's own question.
 */
export function useLeaveGuard() {
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (!anyUnsaved() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.noGuard !== undefined) return
      const href = a.getAttribute('href') ?? ''
      if (!href.startsWith('#/') && !href.startsWith('/')) return
      e.preventDefault()
      e.stopPropagation()
      void askToLeave().then((ok) => {
        if (ok) window.location.hash = href.startsWith('#') ? href.slice(1) : href
      })
    }
    let back = false
    const pop = () => {
      if (back || !anyUnsaved()) return
      // the hash already changed: go forward again, then ask
      back = true
      window.history.forward()
      window.setTimeout(() => {
        back = false
        void askToLeave().then((ok) => {
          if (ok) window.history.back()
        })
      }, 50)
    }
    const unload = (e: BeforeUnloadEvent) => {
      if (!anyUnsaved() || quiet) return
      e.preventDefault()
      e.returnValue = ''
    }
    document.addEventListener('click', click, true)
    window.addEventListener('popstate', pop)
    window.addEventListener('beforeunload', unload)
    return () => {
      document.removeEventListener('click', click, true)
      window.removeEventListener('popstate', pop)
      window.removeEventListener('beforeunload', unload)
    }
  }, [])
}

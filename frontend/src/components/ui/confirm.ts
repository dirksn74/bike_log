// Ask before doing something, in the app's own dialog (replaces window.confirm / window.prompt;
// docs/ux-redesign/DESIGN_SYSTEM.md §4.4). <ConfirmHost/> in Confirm.tsx shows the questions.
import type { ReactNode } from 'react'

export interface ConfirmOptions {
  title: string
  message?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  danger?: boolean
  /** Closes the question (as Cancel) when aborted, e.g. because the dialog that asked was closed. */
  signal?: AbortSignal
}

export interface Pending extends ConfirmOptions {
  id: number
  input?: { label: string; initial: string }
  resolve: (v: string | null) => void
}

let nextId = 1
let show: ((p: Pending) => void) | null = null

/** Used by <ConfirmHost/> to receive the questions. */
export function setConfirmHost(fn: ((p: Pending) => void) | null) {
  show = fn
}

function open(o: ConfirmOptions, input?: Pending['input']): Promise<string | null> {
  return new Promise((resolve) => {
    if (!show) {
      // no host mounted (should not happen): fall back to the browser so the action is never silently skipped
      resolve(window.confirm(`${o.title}${typeof o.message === 'string' ? `\n\n${o.message}` : ''}`) ? '' : null)
      return
    }
    if (o.signal?.aborted) return resolve(null)
    show({ ...o, input, id: nextId++, resolve })
  })
}

/** Ask before doing something; true = go ahead. */
export async function confirmAction(o: ConfirmOptions): Promise<boolean> {
  return (await open(o)) !== null
}

/** Ask before doing something, with an optional text (e.g. a reason). null = cancelled. */
export function askText(o: ConfirmOptions & { inputLabel: string; initial?: string }): Promise<string | null> {
  return open(o, { label: o.inputLabel, initial: o.initial ?? '' })
}


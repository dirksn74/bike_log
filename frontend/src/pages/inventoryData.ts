// Shared helpers of the Inventory pages (kept out of the .tsx files so fast refresh keeps working)
import { usageText } from '../format'
import { tr } from '../i18n'
import type { ItemRow } from './Inventory'

export const SUPPLY_KINDS: Record<string, string> = { WAX: tr('Chain wax'), LUBE: tr('Chain lube'), SEALANT: tr('Tubeless sealant'), BRAKE_FLUID: tr('Brake fluid'), GREASE: tr('Grease'), OTHER: tr('Other') }

export const productName = (p: { maker: string | null; model: string }) => [p.maker, p.model].filter(Boolean).join(' ')

/** Identical parts (same name, product, state, km, place) shown as one line "15 × Conti Race 28"
 * (Dirk 2026-11-15). Each part keeps its own page and history; only the list folds them together. */
export function groupRows<T extends ItemRow>(rows: T[]): T[][] {
  const groups = new Map<string, T[]>()
  for (const r of rows) {
    const key = JSON.stringify([r.component_type, r.label, r.product, r.state, r.state_text, r.readiness, r.storage_location,
      r.location.text, usageText(r.usage), r.compatibility])
    const g = groups.get(key)
    if (g) g.push(r)
    else groups.set(key, [r])
  }
  return [...groups.values()]
}


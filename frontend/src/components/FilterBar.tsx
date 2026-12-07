import { useState } from 'react'
import { useIsPhone } from '../hooks'
import { tr } from '../i18n'
import { Sheet } from './ui'
import { Icon } from './ui/Icon'

export interface FilterOption {
  key: string
  label: string
  count?: number
}
export interface FilterGroup {
  id: string
  label: string
  options: FilterOption[]
  value: string
  onChange: (key: string) => void
  /** a picker (bike) rather than chips on a computer */
  select?: boolean
}

function Chips({ g }: { g: FilterGroup }) {
  return (
    <>
      {g.options.map((o) => (
        <button key={o.key} type="button" className={`fchip ${g.value === o.key ? 'fchip-on' : ''}`} aria-pressed={g.value === o.key} onClick={() => g.onChange(o.key)}>
          {o.label}
          {o.count !== undefined && <span className="fchip-n">{o.count}</span>}
        </button>
      ))}
    </>
  )
}

/**
 * Filters of a list. Computer and tablet: the bike picker and chips in one row. Phone: one "Filter" button
 * that says what is chosen, opening a sheet with every choice (no half-visible chips; Dirk 2026-12-06).
 * The first option of each group is its default ("All").
 */
export default function FilterBar({ groups, compact }: { groups: FilterGroup[]; /** phone: the button says only "Filter" and how many are set; the page shows what is set (Inventory, DECISIONS 165) */ compact?: boolean }) {
  const phone = useIsPhone()
  const [open, setOpen] = useState(false)
  const active = groups.filter((g) => g.value !== g.options[0]?.key)
  if (phone) {
    const summary = active.length ? active.map((g) => g.options.find((o) => o.key === g.value)?.label).join(' · ') : groups.map((g) => g.options[0]?.label).join(' · ')
    return (
      <div className="fbar fbar-phone">
        <button type="button" className={`btn fbutton ${active.length ? 'fbutton-on' : ''}`} onClick={() => setOpen(true)} aria-haspopup="dialog">
          <Icon name="filter" />
          {compact ? (
            <span className="fbutton-summary">{tr('Filter')}</span>
          ) : (
            <span className="fbutton-text">
              <span className="fbutton-label">{tr('Filter')}</span>
              <span className="fbutton-summary">{summary}</span>
            </span>
          )}
          {active.length > 0 && <span className="count count-bad">{active.length}</span>}
        </button>
        {active.length > 0 && !compact && (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => groups.forEach((g) => g.onChange(g.options[0].key))}>
            {tr('Reset')}
          </button>
        )}
        {open && (
          <Sheet title={tr('Filter')} onClose={() => setOpen(false)} primaryAction={{ label: tr('Show results'), onClick: () => setOpen(false) }}>
            {groups.map((g) => (
              <fieldset key={g.id} className="fsheet-group">
                <legend>{g.label}</legend>
                <div className="fsheet-options">
                  <Chips g={g} />
                </div>
              </fieldset>
            ))}
          </Sheet>
        )}
      </div>
    )
  }
  return (
    <div className="fbar">
      {groups.map((g) =>
        g.select ? (
          <label key={g.id} className="fselect">
            <select value={g.value} onChange={(e) => g.onChange(e.target.value)} aria-label={g.label}>
              {g.options.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <Chips key={g.id} g={g} />
        ),
      )}
    </div>
  )
}

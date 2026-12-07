// The bike's Components section (Phase 3): every installed part in rider groups, parent → child, with its
// km and its most urgent reminder. A row opens the part; changing parts lives in one "Change parts" menu.
// Groups fold; which groups are open and where you were on the list are kept for the browser's back button.
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useApp } from '../context'
import { usageText } from '../format'
import { useApi } from '../hooks'
import type { ComponentSummary, GroupsetSummary, SetupRow, Task, TireSetup } from '../types'
import { NEEDS_WORK, PART_GROUPS, type PartGroup, STATUS_PILL, groupCounts, groupPills, partStatus, placeRows } from './bikeParts'
import { Card, Empty, Icon } from './ui'
import { tr, trn } from '../i18n'

const key = (bikeId: number) => `bike-parts-${bikeId}`

interface Saved {
  closed: PartGroup[]
  scroll?: number
}

function load(bikeId: number): Saved {
  try {
    return { closed: [], ...JSON.parse(sessionStorage.getItem(key(bikeId)) ?? '{}') }
  } catch {
    return { closed: [] }
  }
}
const save = (bikeId: number, s: Saved) => sessionStorage.setItem(key(bikeId), JSON.stringify(s))

const SETUP_WORD: Partial<Record<TireSetup, string>> = { TUBE: tr('with inner tube'), TUBELESS: tr('tubeless'), TUBULAR: tr('tubular') }

export default function InstalledParts({
  bikeId,
  bikeName,
  setup,
  queue,
  groupset,
  menu,
  bare,
  noTube,
  onInstallTire,
  onInstallTube,
}: {
  bikeId: number
  bikeName: string
  setup: SetupRow[]
  queue: Task[]
  groupset: GroupsetSummary | null
  menu: ReactNode
  bare: Set<number>
  noTube: Set<number>
  onInstallTire: (wheel: SetupRow) => void
  onInstallTube: (wheel: SetupRow) => void
}) {
  const { meta } = useApp()
  const [params, setParams] = useSearchParams()
  const onlyWork = params.get('show') === 'attention'
  const comps = useApi<ComponentSummary[]>('/components?state=INSTALLED')
  const usage = useMemo(() => new Map((comps.data ?? []).map((c) => [c.id, c])), [comps.data])
  const placed = useMemo(() => placeRows(setup, meta.component_types), [setup, meta.component_types])
  const status = useMemo(() => partStatus(queue), [queue])
  const [closed, setClosed] = useState<PartGroup[]>(() => load(bikeId).closed)
  useEffect(() => save(bikeId, { ...load(bikeId), closed }), [bikeId, closed])
  // back from a part: put the list where it was once the km are in (the page is full height then)
  useLayoutEffect(() => {
    const s = load(bikeId)
    if (s.scroll === undefined || !comps.data) return
    window.scrollTo(0, s.scroll)
    save(bikeId, { ...s, scroll: undefined })
  }, [bikeId, comps.data])
  const remember = () => save(bikeId, { ...load(bikeId), closed, scroll: window.scrollY })
  const toggle = (g: PartGroup, open: boolean) => setClosed((c) => (open ? c.filter((x) => x !== g) : c.includes(g) ? c : [...c, g]))
  const work = (id: number) => NEEDS_WORK.includes(status.get(id) ?? 'OK')
  const workCount = setup.filter((r) => work(r.component_id)).length
  const setFilter = (on: boolean) => {
    const next = new URLSearchParams(params)
    if (on) next.set('show', 'attention')
    else next.delete('show')
    setParams(next, { replace: true })
  }

  // labels carry the bike for lists across bikes ("GP5000 front (Aurora SL)"); on the bike's own page that is noise
  const name = (label: string) => label.replace(` (${bikeName})`, '')
  const groups = PART_GROUPS.filter(([g]) => placed[g].length > 0)
  return (
    <Card
      className="span-2 parts-card"
      title={
        <>
          {tr('Installed now')} <span className="muted small parts-sub">{trn('{n} part', '{n} parts', setup.length)}{groupset && groupset.name !== tr('Groupset') ? ` · ${groupset.name}` : ''}</span>
        </>
      }
      actions={menu}
    >
      <div className="fbar parts-filter" role="group" aria-label={tr('Show')}>
        <button type="button" className={`fchip ${!onlyWork ? 'fchip-on' : ''}`} aria-pressed={!onlyWork} onClick={() => setFilter(false)}>
          {tr('All parts')} <span className="fchip-n">{setup.length}</span>
        </button>
        <button type="button" className={`fchip ${onlyWork ? 'fchip-on' : ''}`} aria-pressed={onlyWork} onClick={() => setFilter(true)}>
          {tr('Needs attention')} <span className="fchip-n">{workCount}</span>
        </button>
      </div>
      {onlyWork && workCount === 0 && (
        <p className="all-clear">
          <Icon name="check" /> {tr('No part on this bike needs work right now.')}
        </p>
      )}
      {groups.map(([g, label]) => {
        const rows = onlyWork ? placed[g].filter((p) => work(p.row.component_id)) : placed[g]
        if (!rows.length) return null
        const pills = groupPills(groupCounts(placed[g], status))
        const open = onlyWork || !closed.includes(g)
        return (
          <details key={g} className="part-group" data-group={g} open={open} onToggle={(e) => !onlyWork && toggle(g, (e.currentTarget as HTMLDetailsElement).open)}>
            <summary>
              <Icon name="chevronRight" size={16} className="part-group-chev" />
              <strong>{label}</strong>
              <span className="muted small">{placed[g].length}</span>
              <span className="grow" />
              {pills.length === 0 && <span className="muted small">{tr('no reminders')}</span>}
              {pills.map((p) => (
                <span key={p.text} className={`pill pill-${p.tone}`}>
                  {p.text}
                </span>
              ))}
            </summary>
            <ul className="part-rows">
              {rows.map(({ row, depth, on }) => {
                const c = usage.get(row.component_id)
                const st = status.get(row.component_id)
                const pill = st ? STATUS_PILL[st] : undefined
                const sub = [
                  on ? tr('on {label}', { label: name(on.label) }) : null,
                  row.tire_setup && (row.component_type === 'FRONT_WHEEL' || row.component_type === 'REAR_WHEEL') ? SETUP_WORD[row.tire_setup] : null,
                  row.component_type === 'TIRE' && row.pressure_note ? row.pressure_note : null,
                ].filter(Boolean)
                return (
                  <li key={row.installation_id} className="part-row" style={{ ['--depth' as string]: onlyWork ? 0 : depth }} data-part={row.label}>
                    <Link to={`/inventory/${row.component_id}`} className="part-link" onClick={remember}>
                      <span className="part-name">
                        <span>{name(row.label)}</span>
                        {sub.length > 0 && <span className="part-sub">{sub.join(' · ')}</span>}
                      </span>
                      <span className="part-km">{c ? usageText(c.usage) : ''}</span>
                      {pill ? <span className={`pill pill-${pill[0]}`}>{pill[1]}</span> : <span className="pill-gap" />}
                      <Icon name="chevronRight" size={16} className="part-chev" />
                    </Link>
                    {(bare.has(row.component_id) || noTube.has(row.component_id)) && !onlyWork && (
                      <div className="part-hint">
                        {bare.has(row.component_id) ? tr('No tire recorded on this wheel.') : tr('No inner tube recorded on this wheel.')}{' '}
                        <button type="button" className="linklike" onClick={() => (bare.has(row.component_id) ? onInstallTire(row) : onInstallTube(row))}>
                          {bare.has(row.component_id) ? tr('Install a tire') : tr('Install a tube')}
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            {g === 'DRIVETRAIN' && groupset && (
              <p className="small part-foot">
                <Link to={`/bikes/${bikeId}/groupset`}>{tr('Groupset page')}</Link> <span className="muted">{tr('(km, tasks and history of the whole groupset)')}</span>
              </p>
            )}
          </details>
        )
      })}
      {setup.length === 0 && <Empty title={tr('Nothing installed yet')}>{tr('Tell the app what is on the bike: Add groupset puts a whole group on in one go; Change parts → Install a part adds single parts.')}</Empty>}
    </Card>
  )
}

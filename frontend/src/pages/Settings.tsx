// Settings in categories (Phase 6, decisions 1 and 2; DECISIONS 168). Desktop: category list on the left,
// the chosen category on the right. Phone: a list of categories, each opens its own screen.
// Every setting and action that was on the old single page has exactly one place here; nothing was added.
// Old links keep working: ?section=intervals → Maintenance rules, ?section=fresh-start → Start over,
// ?strava=… (the Strava callback) → Rides and Strava.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import Diagnostics from '../components/Diagnostics'
import FreshStart from '../components/FreshStart'
import ImportExport from '../components/ImportExport'
import PickLists from '../components/PickLists'
import ServiceIntervals from '../components/ServiceIntervals'
import StravaSettings from '../components/StravaSettings'
import VersionInfo from '../components/VersionInfo'
import { SaveBar } from '../components/settings/SaveBar'
import { reloadingOnPurpose, useDraft, useLeaveGuard, type Values } from '../components/settings/draft'
import { Card, ErrorBox, Field, FormError, Loading, Tag } from '../components/ui'
import { Help } from '../components/ui/Help'
import { Icon } from '../components/ui/Icon'
import { MoreMenu } from '../components/ui/MoreMenu'
import { confirmAction } from '../components/ui/confirm'
import { useApp } from '../context'
import { useCrumb } from '../crumbs'
import { when } from '../format'
import { useApi, useIsPhone } from '../hooks'
import { codeText, lang, LANGS, switchLanguage, tr, trn, type Lang } from '../i18n'
import type { Meta } from '../types'

type Section = 'general' | 'rides' | 'maintenance' | 'workshop' | 'backup' | 'transfer' | 'diagnostics' | 'about' | 'start-over'

interface Cat {
  code: Section
  label: string
  intro: string
}

function cats(): Cat[] {
  return [
    { code: 'general', label: tr('General'), intro: tr('Language and time zone of the whole app.') },
    { code: 'rides', label: tr('Rides and Strava'), intro: tr('Where rides come from and which ones count.') },
    { code: 'maintenance', label: tr('Maintenance rules'), intro: tr('How long things last before a reminder comes up.') },
    { code: 'workshop', label: tr('Workshop and inventory'), intro: tr('Spares to keep and the names you pick from.') },
    { code: 'backup', label: tr('Backup and restore'), intro: tr('Copies of your data and how to go back.') },
    { code: 'transfer', label: tr('Import and export'), intro: tr('Move data in and out of Bike Log.') },
    { code: 'diagnostics', label: tr('Diagnostics'), intro: tr('What Bike Log did, for when something goes wrong.') },
    { code: 'about', label: tr('About Bike Log'), intro: tr('Version and where your data lives.') },
  ]
}
const START_OVER: Cat = { code: 'start-over', label: '', intro: '' }

const OLD_SECTIONS: Record<string, Section> = { intervals: 'maintenance', 'fresh-start': 'start-over', spares: 'workshop', lists: 'workshop', backups: 'backup', strava: 'rides' }

export default function SettingsPage() {
  const { section } = useParams<{ section?: string }>()
  const { search } = useLocation()
  const nav = useNavigate()
  const phone = useIsPhone()
  useLeaveGuard()
  const all = cats()
  const startOver = { ...START_OVER, label: tr('Start over'), intro: tr('Separate from everyday settings: an empty database, with a backup first.') }

  // old links and the Strava callback
  useEffect(() => {
    const q = new URLSearchParams(search)
    const old = q.get('section')
    if (!section && old && OLD_SECTIONS[old]) {
      q.delete('section')
      nav(`/settings/${OLD_SECTIONS[old]}${q.toString() ? `?${q}` : ''}`, { replace: true })
    } else if (!section && q.get('strava')) {
      nav(`/settings/rides?${q}`, { replace: true })
    }
  }, [section, search, nav])

  const current: Cat | null = section === 'start-over' ? startOver : all.find((c) => c.code === section) ?? (phone ? null : all[0])
  useCrumb('/settings', tr('Settings'))
  useCrumb(current ? `/settings/${current.code}` : '/settings', current?.label ?? tr('Settings'))

  if (!current)
    return (
      <div className="settings">
        <CategoryList cats={all} startOver={startOver} />
      </div>
    )
  return (
    <div className="settings set-layout">
      {!phone && <CategoryNav cats={all} startOver={startOver} on={current.code} />}
      <div className="set-main" key={current.code}>
        <header className="set-head">
          <h1>{current.label}</h1>
          <p className="muted">{current.intro}</p>
        </header>
        <Category code={current.code} />
      </div>
    </div>
  )
}

function CategoryNav({ cats, startOver, on }: { cats: Cat[]; startOver: Cat; on: Section }) {
  return (
    <nav className="set-nav" aria-label={tr('Settings categories')}>
      {cats.map((c) => (
        <NavLink key={c.code} to={`/settings/${c.code}`} className={c.code === on ? 'active' : ''} aria-current={c.code === on ? 'page' : undefined}>
          {c.label}
        </NavLink>
      ))}
      <hr />
      <NavLink to="/settings/start-over" className={`danger ${on === 'start-over' ? 'active' : ''}`} aria-current={on === 'start-over' ? 'page' : undefined}>
        {startOver.label}
      </NavLink>
    </nav>
  )
}

/** Phone: one line of status per category, so the list already answers the common questions. */
function CategoryList({ cats, startOver }: { cats: Cat[]; startOver: Cat }) {
  const { meta } = useApp()
  const st = useApi<{ credentials: { tokens_saved: boolean }; last_success_at: string | null }>('/strava/status')
  const backups = useApi<{ backups: { name: string }[] }>('/backups')
  const status: Partial<Record<Section, string>> = {
    general: `${LANGS.find((l) => l.code === lang)?.name ?? lang} · ${meta.settings.timezone}`,
    rides: st.data ? (st.data.credentials.tokens_saved ? (st.data.last_success_at ? tr('Strava connected · last sync {when}', { when: when(st.data.last_success_at) }) : tr('Strava connected')) : tr('Strava not connected')) : '',
    maintenance: tr('Service intervals and wheel defaults'),
    workshop: tr('Spares to keep · names in dropdowns'),
    backup: backups.data?.backups[0] ? tr('Last backup {when}', { when: backupWhen(backups.data.backups[0].name) }) : tr('Back up now, restore'),
    transfer: tr('Full export · ride CSV'),
    diagnostics: tr('Log, warnings and errors'),
    about: `Bike Log ${meta.full_version}`,
  }
  return (
    <>
      <ul className="set-list" aria-label={tr('Settings categories')}>
        {cats.map((c) => (
          <li key={c.code}>
            <Link to={`/settings/${c.code}`}>
              <span className="set-list-text">
                <b>{c.label}</b>
                <span>{status[c.code]}</span>
              </span>
              <Icon name="chevronRight" size={18} />
            </Link>
          </li>
        ))}
      </ul>
      <ul className="set-list set-list-danger">
        <li>
          <Link to="/settings/start-over">
            <span className="set-list-text">
              <b>{startOver.label}</b>
              <span>{tr('Empty database, backup first')}</span>
            </span>
            <Icon name="chevronRight" size={18} />
          </Link>
        </li>
      </ul>
    </>
  )
}

function Category({ code }: { code: Section }) {
  switch (code) {
    case 'general':
      return (
        <>
          <LanguageCard />
          <SettingsForm id="general" title={tr('Time')} keys={['timezone']}>
            {(d) => <TimezoneField value={d.values.timezone} onChange={(v) => d.set('timezone', v)} />}
          </SettingsForm>
        </>
      )
    case 'rides':
      return <RidesCategory />
    case 'maintenance':
      return (
        <>
          <ServiceIntervals />
          <WheelDefaults />
        </>
      )
    case 'workshop':
      return (
        <>
          <SpareMinimums />
          <PickLists />
        </>
      )
    case 'backup':
      return <BackupCategory />
    case 'transfer':
      return <TransferCategory />
    case 'diagnostics':
      return <Diagnostics />
    case 'about':
      return <AboutCategory />
    case 'start-over':
      return <FreshStart onChanged={() => undefined} />
  }
}

// ---------------------------------------------------------------- forms with a save bar

/** A card of app settings saved together with one save bar. Only changed keys are sent. */
function SettingsForm({ id, title, keys, children, validate, after }: { id: string; title: string; keys: string[]; children: (d: ReturnType<typeof useDraft>) => ReactNode; validate?: (v: Values) => string | null; after?: ReactNode }) {
  const { meta, reloadMeta, toast } = useApp()
  const base = useMemo(() => Object.fromEntries(keys.map((k) => [k, meta.settings[k] ?? ''])), [keys, meta.settings])
  const d = useDraft(id, base)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  async function save() {
    const changed = d.changed()
    const problem = validate?.(d.values) ?? null
    if (problem) return setErr(problem)
    setBusy(true)
    setErr(null)
    try {
      await api.patch('/settings', changed)
      d.saved(changed)
      reloadMeta()
      toast(tr('Settings saved.'))
    } catch (e) {
      setErr((e as Error).message)          // what was typed stays
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card title={title}>
      <div className="form" data-form={id}>
        {children(d)}
      </div>
      {after}
      <SaveBar dirty={d.dirty} busy={busy} error={err} onSave={save} onDiscard={() => { d.discard(); setErr(null) }} />
    </Card>
  )
}

/** Searchable list of the time zones this browser knows (IANA), no extra library; the server checks too. */
function TimezoneField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const zones = useMemo(() => {
    try {
      return (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? []
    } catch {
      return []
    }
  }, [])
  const known = !zones.length || zones.includes(value) || value === 'UTC'
  return (
    <Field label={tr('Time zone')} hint={known ? tr('Dates and times are shown in this time zone. Type to search, e.g. Berlin.') : <span className="form-error-text">{tr('Pick a time zone from the list, e.g. Europe/Berlin.')}</span>}>
      <input list="tz-list" value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" spellCheck={false} aria-invalid={!known} />
      <datalist id="tz-list">
        {zones.map((z) => (
          <option key={z} value={z} />
        ))}
      </datalist>
    </Field>
  )
}

// Language applies at once (the page is drawn again in the new language); unsaved values of the other
// forms are kept in the session and come back after that reload.
function LanguageCard() {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  async function change(to: Lang) {
    if (to === lang) return
    setBusy(true)
    setErr(null)
    try {
      await api.patch('/settings', { language: to })
      reloadingOnPurpose()
      switchLanguage(to)
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <Card title={tr('Language')}>
      <div className="form">
        <Field label={tr('Language of the app')} hint={tr('Applies at once. Names and notes you typed stay as they are.')}>
          <select aria-label="Language / Sprache" value={lang} disabled={busy} onChange={(e) => change(e.target.value as Lang)}>
            {LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <FormError error={err} />
      </div>
    </Card>
  )
}

function RidesCategory() {
  const { meta } = useApp()
  const trainers = meta.profiles.filter((p) => p.kind === 'TRAINER')
  return (
    <>
      <StravaSettings />
      <SettingsForm
        id="rides"
        title={tr('Which rides come in')}
        keys={['import_start_date', 'trainer_profile_for_virtual', 'strava_known_bikes_only']}
        after={
          <details className="set-more">
            <summary className="small">{tr('What the indoor setups leave out')}</summary>
            {trainers.map((p) => (
              <p key={p.code} className="small muted">
                {p.name}
                {tr(': excludes')} {[...p.excluded_slots, ...p.excluded_types].map((s) => codeText(s)).join(', ')}. {p.notes}
              </p>
            ))}
          </details>
        }
      >
        {(d) => (
          <>
            <Field label={tr('Import start date')} hint={tr('Rides before this date are skipped, from Strava and from CSV files. Empty = import everything.')}>
              <input type="date" value={d.values.import_start_date} onChange={(e) => d.set('import_start_date', e.target.value)} />
            </Field>
            <Field label={tr('Setup for indoor (Virtual) rides')}>
              <select value={d.values.trainer_profile_for_virtual} onChange={(e) => d.set('trainer_profile_for_virtual', e.target.value)}>
                <option value="">{tr('Treat like outdoor')}</option>
                {trainers.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <label className="switch-row">
              <input type="checkbox" aria-label={tr('Import only rides with known bikes')} checked={d.values.strava_known_bikes_only === '1'} onChange={(e) => d.set('strava_known_bikes_only', e.target.checked ? '1' : '0')} />{' '}
              <span>
                <strong>{tr('Import only rides with known bikes')}</strong>
                <span className="small muted">
                  {' '}
                  {d.values.strava_known_bikes_only === '1'
                    ? tr('On: a ride whose Strava bike is not in Bike Log (or that has no bike) is skipped and no bike is created. Rides already here stay. Add the bike later with the same name as on Strava (or its Strava gear id) and press "Re-read all since start date" to bring its rides in.')
                    : tr('Off: a ride with an unknown Strava bike links to the bike with the same name here, or creates that bike.')}
                </span>
              </span>
            </label>
          </>
        )}
      </SettingsForm>
    </>
  )
}

function WheelDefaults() {
  const { meta } = useApp()
  return (
    <SettingsForm
      id="wheels"
      title={tr('Wheel and tire defaults')}
      keys={['default_tire_setup', 'spoke_relace_after']}
      validate={(v) => (/^\d+$/.test(v.spoke_relace_after) && +v.spoke_relace_after >= 1 && +v.spoke_relace_after <= 20 ? null : tr('Re-lace after: a whole number of broken spokes from 1 to 20'))}
    >
      {(d) => (
        <>
          <Field label={tr('Default tire setup')} hint={tr('Used for wheels where tube or tubeless is not set, so tubeless reminders (sealant, valves) stay off for tubes.')}>
            <select aria-label={tr('Default tire setup')} value={d.values.default_tire_setup || 'TUBE'} onChange={(e) => d.set('default_tire_setup', e.target.value)}>
              {meta.tire_setups.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tr('Replace or re-lace a wheel after this many broken spokes')} hint={tr('Broken spokes on one wheel since it was laced. A new wheel, a re-lace or a new spoke set starts again.')}>
            <input inputMode="numeric" className="input-short" aria-label={tr('Re-lace after broken spokes')} value={d.values.spoke_relace_after || '3'} onChange={(e) => d.set('spoke_relace_after', e.target.value)} />
          </Field>
        </>
      )}
    </SettingsForm>
  )
}

// ---------------------------------------------------------------- spares to keep

/** How many spares of a part type to keep (default 2 tubes, 1 tire); below that the type goes on the
 * shopping list. Saved with the save bar like the other forms (it is one setting, spare_minimums). */
function SpareMinimums() {
  const { meta } = useApp()
  const shop = useApi<{ shopping_list: { component_type?: string | null; source?: string; suggested_qty?: number | null }[] }>('/inventory')
  const products = useApi<{ min_spares: number | null }[]>('/products')
  const stock = useApi<{ min_stock: number | null; kind: string }[]>('/consumables')
  const name = (code: string) => meta.component_types.find((t) => t.code === code)?.name ?? code
  const parse = (raw: string | undefined): Record<string, number> => {
    try {
      return JSON.parse(raw || '{}') as Record<string, number>
    } catch {
      return {}
    }
  }
  const saved = parse(meta.settings.spare_minimums)
  const base = useMemo(() => Object.fromEntries(Object.entries(parse(meta.settings.spare_minimums)).map(([k, v]) => [k, String(v)])), [meta.settings.spare_minimums])
  const d = useDraft('spares', base)
  const { reloadMeta, toast } = useApp()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [add, setAdd] = useState('')
  const rows = Object.keys(d.values)
  const needOf = (code: string) => shop.data?.shopping_list.find((r) => r.component_type === code && r.source === 'TYPE')?.suggested_qty ?? 0
  async function save() {
    setErr(null)
    const data: Record<string, number> = {}
    for (const k of rows) {
      const v = d.values[k]
      const n = Number(v || '0')
      if (!Number.isInteger(n) || n < 0) return setErr(tr('Enter a whole number for {name}.', { name: name(k) }))
      data[k] = n
    }
    setBusy(true)
    try {
      await api.patch('/settings', { spare_minimums: JSON.stringify(data) })
      d.saved(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])))
      reloadMeta()
      shop.reload()
      toast(tr('Spares to keep saved.'))
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const nProducts = products.data?.filter((p) => p.min_spares).length ?? 0
  const nStock = stock.data?.filter((c) => c.min_stock !== null && c.min_stock !== undefined).length ?? 0
  return (
    <Card title={tr('Spares to keep, per part type')}>
      <p className="small muted card-intro">
        {tr('Below this number the part type goes on the shopping list. 0 turns the check off.')}{' '}
        <Help>
          <p>{tr('Three kinds of minimum work together; each need appears once on the shopping list:')}</p>
          <ul>
            <li>{tr('Part type (here): counts every ready spare of that type.')}</li>
            <li>{tr('Product (on the product page): counts only spares of that product. Its need is taken out of the part type, so nothing is bought twice.')}</li>
            <li>{tr('Counted stock (on each stock line): a number of pieces, e.g. 50 zip ties.')}</li>
          </ul>
          <p>{tr('Only ready spares count: not installed, not away for repair, not retired.')}</p>
        </Help>
      </p>
      <table className="table set-table">
        <thead>
          <tr>
            <th>{tr('Part type')}</th>
            <th>{tr('Keep at least')}</th>
            <th>{tr('Now')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((k) => {
            const need = needOf(k)
            const keep = Number(saved[k] ?? 0)
            return (
              <tr key={k}>
                <td>{name(k)}</td>
                <td>
                  <input inputMode="numeric" className="input-short" aria-label={tr('Spares to keep: {name}', { name: name(k) })} value={d.values[k]} onChange={(e) => d.set(k, e.target.value)} />
                </td>
                <td className="small">
                  {!keep ? <span className="muted">{tr('check off')}</span> : need > 0 ? <Tag tone="warn">{trn('buy {n}', 'buy {n}', need)}</Tag> : <Tag tone="good">{tr('enough')}</Tag>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="form-actions form-actions-start">
        <select
          aria-label={tr('Add a part type')}
          value={add}
          onChange={(e) => {
            if (e.target.value) d.set(e.target.value, '1')
            setAdd('')
          }}
        >
          <option value="">{tr('Add a part type…')}</option>
          {meta.component_types
            .filter((t) => !rows.includes(t.code))
            .map((t) => (
              <option key={t.code} value={t.code}>
                {t.name}
              </option>
            ))}
        </select>
      </div>
      <p className="small muted">
        {tr('Also set elsewhere:')}{' '}
        <Link to="/inventory?tab=records">{trn('{n} product with its own minimum', '{n} products with their own minimum', nProducts)}</Link>
        {' · '}
        <Link to="/inventory?tab=consumables">{trn('{n} stock line with a minimum', '{n} stock lines with a minimum', nStock)}</Link>
      </p>
      <SaveBar dirty={d.dirty} busy={busy} error={err} onSave={save} onDiscard={() => { d.discard(); setErr(null) }} />
    </Card>
  )
}

// ---------------------------------------------------------------- backup, import and export

interface BackupsInfo {
  directory: string
  backup_dir: string
  backups: { name: string; size: number; kept: boolean }[]
  exports: { name: string; size: number; uploaded?: boolean }[]
}

/** "bikelog-20261207T103722Z-daily.db" → a local date and time. */
function backupWhen(name: string): string {
  const m = /(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/.exec(name)
  return m ? when(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`) : name
}

function backupWhy(name: string): string {
  if (/kept-before-reset/.test(name)) return tr('Before Start over')
  if (/kept-before-restore/.test(name)) return tr('Before a restore')
  if (/kept-before-import/.test(name)) return tr('Before an import')
  const up = /pre-upgrade-([^-]+)-to-([^.]+)\.db$/.exec(name)
  if (up) return tr('Before the upgrade (schema {from} → {to})', { from: up[1], to: up[2] })
  if (/-daily\.db$/.test(name)) return tr('Daily')
  if (/-manual\.db$/.test(name)) return tr('Back up now')
  if (/-uploaded\.db$/.test(name)) return tr('Uploaded from another computer')
  return ''
}

const kb = (n: number) => `${Math.max(1, Math.round(n / 1024)).toLocaleString()} KB`

function useBackups() {
  return useApi<BackupsInfo>('/backups')
}

async function downloadExport(toast: (m: string) => void, reload: () => void) {
  try {
    const r = await api.post<{ name: string }>('/exports')
    toast(tr('{x} written: {name}', { x: tr('Export'), name: r.name }))
    window.location.assign(`./api/exports/${encodeURIComponent(r.name)}`) // straight to Downloads
    reload()
  } catch (e) {
    toast((e as Error).message)
  }
}

function BackupCategory() {
  const { meta, reloadMeta, toast } = useApp()
  const backups = useBackups()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  async function backupNow() {
    try {
      const r = await api.post<{ name: string }>('/backups')
      toast(tr('{x} written: {name}', { x: tr('Backup'), name: r.name }))
      backups.reload()
    } catch (e) {
      toast((e as Error).message)
    }
  }
  async function restore(name: string) {
    if (!(await confirmAction({ title: tr('Replace all current data with the backup from {when}?', { when: backupWhen(name) }), message: tr('A backup of the current data is made first, so this can be undone. Photo files are not part of a database backup; they stay as they are.'), confirmLabel: tr('Restore backup'), danger: true }))) return
    try {
      await api.post(`/backups/${encodeURIComponent(name)}/restore`)
      toast(tr('Restored {name}.', { name }))
      reloadMeta()
      backups.reload()
    } catch (e) {
      toast((e as Error).message)
    }
  }
  async function upload() {
    const file = fileRef.current?.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const r = await api.upload<{ name: string }>(`/backups/upload?file_name=${encodeURIComponent(file.name)}`, file, 'application/octet-stream')
      toast(tr('Uploaded as {name}. Click Restore next to it to use it.', { name: r.name }))
      if (fileRef.current) fileRef.current.value = ''
      backups.reload()
    } catch (e) {
      toast((e as Error).message)
    } finally {
      setUploading(false)
    }
  }
  if (backups.loading && !backups.data) return <Loading />
  if (backups.error && !backups.data) return <ErrorBox error={backups.error} onRetry={backups.reload} />
  const b = backups.data!
  const list = b.backups.filter((x, i) => i < 8 || x.kept)
  return (
    <>
      <Card title={tr('Database backups')}>
        <p className="card-intro">
          {tr('Made automatically once a day and before every upgrade.')} {b.backups[0] && tr('Last backup: {when}.', { when: backupWhen(b.backups[0].name) })}
        </p>
        <div className="form-actions form-actions-start">
          <button className="btn btn-primary" onClick={backupNow}>
            {tr('Back up now')}
          </button>
        </div>
        {list.length === 0 ? (
          <p className="small muted">{tr('No backups yet.')}</p>
        ) : (
          <table className="table set-table backup-table">
            <thead>
              <tr>
                <th>{tr('When')}</th>
                <th>{tr('Why')}</th>
                <th className="hide-phone">{tr('Size')}</th>
                <th>
                  <span className="sr-only">{tr('Actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.name} data-backup={x.name}>
                  <td>{backupWhen(x.name)}</td>
                  <td>
                    {backupWhy(x.name)} {x.kept && <Tag>{tr('kept')}</Tag>}
                  </td>
                  <td className="hide-phone">{kb(x.size)}</td>
                  <td className="cell-actions">
                    <MoreMenu label={tr('Actions for the backup from {when}', { when: backupWhen(x.name) })}>
                      <a role="menuitem" href={`./api/backups/${encodeURIComponent(x.name)}/download`} download data-no-guard>
                        {tr('Download')}
                      </a>
                      <button type="button" role="menuitem" aria-label={tr('Restore {name}', { name: x.name })} onClick={() => restore(x.name)}>
                        {tr('Restore…')}
                      </button>
                    </MoreMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <details className="set-more">
          <summary>{tr('Bring a backup from another computer')}</summary>
          <p className="small">{tr('On the other Bike Log: Backup and restore → ⋯ → Download next to a backup. Upload that file here; it joins the list, then choose Restore.')}</p>
          <div className="form-actions form-actions-start">
            <input ref={fileRef} type="file" accept=".db" aria-label={tr('Backup file')} />
            <button className="btn" disabled={uploading} onClick={upload}>
              {uploading ? tr('Uploading…') : tr('Upload backup')}
            </button>
          </div>
        </details>
      </Card>
      <Card title={tr('What a database backup holds')}>
        <ul className="set-facts">
          <li>{tr('Every record: bikes, parts, rides, work done, stock, shopping list, rules and settings, receipt references included (they are text, not files).')}</li>
          <li>
            <strong>{tr('Not the attachment files (bike photos).')}</strong> {tr('Restored on this computer, photos show again because their files are still here. On another computer, or after the data folder is lost, a database backup cannot bring them back.')}
          </li>
          <li>{tr('Not the Strava login: connect Strava again after a recovery on another computer.')}</li>
        </ul>
      </Card>
      <Card title={tr('For a lost or new computer: full export')}>
        <p className="card-intro">{tr('A full export holds every record (the database), the attachment files such as bike photos, and a readable copy of every table. It does not hold the Strava login. Keep it somewhere else than this computer, e.g. a USB stick or cloud storage.')}</p>
        <div className="form-actions form-actions-start">
          <button className="btn" onClick={() => downloadExport(toast, backups.reload)}>
            {tr('Full export (zip)')}
          </button>
          <Link className="btn btn-ghost" to="/settings/transfer">
            {tr('Import a full export…')}
          </Link>
        </div>
      </Card>
      <p className="small muted">
        {meta.server ? tr('Your data is stored on your Bike Log server in') : tr('Your data is stored in')} <code>{b.directory}</code>.
      </p>
    </>
  )
}

interface ImportResult {
  batch_id: number
  source_kind: string
  resumed: boolean
  rows: number
  counts: Record<string, number>
  errors: { row: number; error: string }[]
  unknown_bikes?: Record<string, number>
}

interface Batch {
  id: number
  source_kind: string
  file_name: string | null
  status: string
  rows_total: number | null
  cursor_row: number
  started_at: string
}

function TransferCategory() {
  const { toast } = useApp()
  const backups = useBackups()
  return (
    <>
      <Card title={tr('Full export')}>
        <p className="card-intro">{tr('One zip with every record (the database), the attachment files such as bike photos, and a readable CSV copy of every table. Use it to move to another computer or to keep a copy elsewhere. Keep it private: it holds prices, serial numbers and receipt references. The Strava login is not in it.')}</p>
        <div className="form-actions form-actions-start">
          <button className="btn btn-primary" onClick={() => downloadExport(toast, backups.reload)}>
            {tr('Full export (zip)')}
          </button>
        </div>
        {!!backups.data?.exports.length && (
          <ul className="list small">
            {backups.data.exports.slice(0, 3).map((e) => (
              <li key={e.name}>
                <a href={`./api/exports/${encodeURIComponent(e.name)}`} data-no-guard>
                  {e.name}
                </a>{' '}
                <span className="muted">
                  ({kb(e.size)}
                  {e.uploaded ? tr(', imported file') : ''})
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title={tr('Import a full export')}>
        <ImportExport plain onChanged={backups.reload} />
      </Card>
      <RideCsvImport />
      <Card title={tr('Products')}>
        <p className="small">
          {tr('Product JSON import and export are in')} <Link to="/inventory?tab=products">{tr('Inventory › Products and records')}</Link>
          {tr('. They hold product definitions only, not your parts, spares or minimums.')}
        </p>
      </Card>
    </>
  )
}

function RideCsvImport() {
  const batches = useApi<Batch[]>('/imports')
  const fileRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [importErr, setImportErr] = useState<string | null>(null)
  async function upload() {
    const file = fileRef.current?.files?.[0]
    if (!file) return setImportErr(tr('Choose a CSV file first.'))
    setImporting(true)
    setImportErr(null)
    setResult(null)
    try {
      setResult(await api.upload<ImportResult>(`/imports/csv?file_name=${encodeURIComponent(file.name)}`, file))
    } catch (e) {
      setImportErr((e as Error).message)
    } finally {
      setImporting(false)
      batches.reload()
    }
  }
  return (
    <Card title={tr('Import rides (CSV)')}>
      <p className="small card-intro">
        {tr('Bike Log CSV or Strava’s activities.csv. Importing the same file again never duplicates rides; your corrections and removals are kept.')} <a href="./api/imports/template" data-no-guard>{tr('Download a template')}</a>
      </p>
      <details className="set-more">
        <summary className="small">{tr('Columns')}</summary>
        <p className="small">
          {tr('Bike Log CSV: columns')} <code>{tr('source_id, date, distance_km')}</code> {tr('(or')} <code>{tr('distance_mi')}</code>{tr('), optional')} <code>{tr('duration_min, name, bike, sport_type, trainer')}</code>. {tr('Strava’s file: Strava → Settings → My account →')} <em>{tr('Download your data → activities.csv')}</em>.
        </p>
      </details>
      <div className="form-actions form-actions-start">
        <input ref={fileRef} type="file" accept=".csv,text/csv" aria-label={tr('CSV file')} />
        <button className="btn btn-primary" disabled={importing} onClick={upload}>
          {importing ? tr('Importing…') : tr('Import')}
        </button>
      </div>
      <FormError error={importErr} form={false} />
      {result && (
        <div className="notice" role="status">
          {result.resumed && tr('Resumed an interrupted import. ')}
          {Object.entries(result.counts)
            .map(([k, v]) => `${v} ${codeText(k)}`)
            .join(', ') || tr('Nothing to import.')}
          {Object.keys(result.unknown_bikes ?? {}).length > 0 && (
            <p>
              {tr('No bike with this name, so these rides have no bike yet (the name is kept on each ride; add the bike or assign the rides on the Rides page):')}{' '}
              {Object.entries(result.unknown_bikes ?? {})
                .map(([name, n]) => `${name} (${trn('{n} ride', '{n} rides', n)})`)
                .join(', ')}
            </p>
          )}
          {result.errors.length > 0 && (
            <ul>
              {result.errors.slice(0, 10).map((e) => (
                <li key={e.row}>
                  {tr('Row')} {e.row}: {e.error}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {batches.data && batches.data.length > 0 && (
        <details className="set-more">
          <summary className="small">{tr('Earlier imports ({n})', { n: batches.data.length })}</summary>
          <ul className="list">
            {batches.data.map((b) => (
              <li key={b.id}>
                <span>{when(b.started_at)}</span>
                <span>{b.file_name ?? b.source_kind}</span>
                <Tag tone={b.status === 'COMPLETED' ? 'good' : b.status === 'FAILED' ? 'bad' : 'warn'}>{codeText(b.status)}</Tag>
                <span className="small muted">
                  {b.cursor_row}/{b.rows_total ?? '?'} {tr('rows')}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  )
}

function AboutCategory() {
  const { meta } = useApp()
  const backups = useBackups()
  return (
    <>
      <Card title="Bike Log">
        <VersionInfo />
        {backups.data && (
          <p className="small">
            {tr('Data folder:')} <code>{backups.data.directory}</code>
          </p>
        )}
      </Card>
      {meta.server && <AccountCard server={meta.server} />}
    </>
  )
}

function AccountCard({ server }: { server: NonNullable<Meta['server']> }) {
  return (
    <Card title={tr('Account')}>
      <p>
        {tr('Signed in with Google as')} <strong>{server.user}</strong>.{' '}
        <a href="/auth/logout" data-no-guard>
          {tr('Sign out')}
        </a>
      </p>
    </Card>
  )
}

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, newOpId } from "../api";
import { IncidentList, RideIncidents } from "../components/Incidents";
import Punctures from "../components/Punctures";
import FilterBar from "../components/FilterBar";
import { countsText, type StravaStatus } from "../strava";
import {
  ChangeNotice,
  Empty,
  ErrorBox,
  Field,
  FormError,
  Icon,
  Loading,
  Sheet,
  Tag,
} from "../components/ui";
import { useApp } from "../context";
import { clock, dayShort, duration, hm, km, monthTitle, slotName, today, when } from "../format";
import { useApi, useMedia } from "../hooks";
import type {
  Bike,
  Change,
  ComponentSummary,
  OpResult,
  RideDetail,
  RideRow,
} from "../types";
import { tr, codeText, trn } from '../i18n'

interface FormState {
  bike_id: string;
  date: string;
  time: string;
  distance: string;
  unit: "km" | "mi";
  minutes: string;
  name: string;
  sport_type: string;
  usage_profile_code: string;
  assignment_uncertain: boolean;
  uncertainty_note: string;
}

const empty = (bikeId?: number | null): FormState => ({
  bike_id: bikeId ? String(bikeId) : "",
  date: today(),
  time: "",
  distance: "",
  unit: "km",
  minutes: "",
  name: "",
  sport_type: tr('Ride'),
  usage_profile_code: "",
  assignment_uncertain: false,
  uncertainty_note: "",
});

function fromRide(r: RideRow): FormState {
  let time = "";
  if (r.start_time_utc) {
    const d = new Date(r.start_time_utc);
    time = d.toTimeString().slice(0, 5);
  }
  return {
    bike_id: r.bike_id ? String(r.bike_id) : "",
    date: r.ride_date,
    time,
    distance:
      r.distance_km !== null
        ? String(Math.round(r.distance_km * 1000) / 1000)
        : "",
    unit: "km",
    minutes: r.duration_s ? String(Math.round(r.duration_s / 60)) : "",
    name: r.name ?? "",
    sport_type: r.sport_type,
    usage_profile_code: r.usage_profile ?? "",
    assignment_uncertain: r.assignment_uncertain,
    uncertainty_note: r.uncertainty_note ?? "",
  };
}

/** Add or edit a ride. Bike + date + distance is enough. Entries survive a failed save. */
export function RideForm({
  ride,
  onSaved,
}: {
  ride?: RideRow;
  onSaved: (c: Change) => void;
}) {
  const { meta } = useApp();
  const bikes = useApi<Bike[]>("/bikes");
  const [f, setF] = useState<FormState>(() =>
    ride ? fromRide(ride) : empty(),
  );
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Change | null>(null);
  const [busy, setBusy] = useState(false);
  const [opId] = useState(newOpId);
  useEffect(() => {
    if (!ride && !f.bike_id && bikes.data?.length)
      setF((x) => ({
        ...x,
        bike_id: String(
          bikes.data!.find((b) => b.status === "ACTIVE")?.id ?? "",
        ),
      }));
  }, [bikes.data, ride, f.bike_id]);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setF((x) => ({ ...x, [k]: v }));

  function body(): Record<string, unknown> {
    const whenValue = f.time ? `${f.date}T${f.time}` : f.date;
    const dist =
      f.distance.trim() === "" ? null : Number(f.distance.replace(",", "."));
    const common = {
      bike_id: f.bike_id ? Number(f.bike_id) : null,
      when: whenValue,
      duration_s: f.minutes ? Math.round(Number(f.minutes) * 60) : null,
      name: f.name || null,
      sport_type: f.sport_type,
      usage_profile_code: f.usage_profile_code || null,
      assignment_uncertain: f.assignment_uncertain,
      uncertainty_note: f.uncertainty_note || null,
    };
    return ride
      ? { ...common, distance_km: dist, unit: f.unit }
      : { ...common, distance: dist, unit: f.unit };
  }
  async function save(dry: boolean) {
    setBusy(true);
    setError(null);
    try {
      const r = ride
        ? await api.patch<OpResult<RideRow>>(
            `/rides/${ride.id}${dry ? "?dry_run=true" : ""}`,
            body(),
            dry ? undefined : opId,
          )
        : await api.post<OpResult<RideRow>>("/rides", body(), opId);
      if (dry) setPreview(r.change);
      else onSaved(r.change);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="form">
      <Field label={tr('Bike')}>
        <select
          value={f.bike_id}
          onChange={(e) => set("bike_id", e.target.value)}
        >
          <option value="">{tr('Unknown bike')}</option>
          {bikes.data?.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="row">
        <Field label={tr('Date')}>
          <input
            type="date"
            value={f.date}
            onChange={(e) => set("date", e.target.value)}
          />
        </Field>
        <Field
          label={tr('Start time (optional)')}
          hint={tr('Leave empty if you don\'t know it.')}
        >
          <input
            type="time"
            value={f.time}
            onChange={(e) => set("time", e.target.value)}
          />
        </Field>
      </div>
      <div className="row">
        <Field label={tr('Distance')} hint={tr('Empty = unknown (not zero).')}>
          <input
            inputMode="decimal"
            value={f.distance}
            onChange={(e) => set("distance", e.target.value)}
            placeholder="42"
          />
        </Field>
        <Field label={tr('Unit')}>
          <select
            value={f.unit}
            onChange={(e) => set("unit", e.target.value as "km" | "mi")}
          >
            <option value="km">{tr('km')}</option>
            <option value="mi">{tr('mi')}</option>
          </select>
        </Field>
        <Field label={tr('Minutes (optional)')}>
          <input
            inputMode="numeric"
            value={f.minutes}
            onChange={(e) => set("minutes", e.target.value)}
          />
        </Field>
      </div>
      <Field label={tr('Name (optional)')}>
        <input value={f.name} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <div className="row">
        <Field label={tr('Type')}>
          <select
            value={f.sport_type}
            onChange={(e) => set("sport_type", e.target.value)}
          >
            <option value="Ride">{tr('Outdoor ride')}</option>
            <option value="VirtualRide">{tr('Indoor / Zwift')}</option>
            <option value="GravelRide">{tr('Gravel')}</option>
          </select>
        </Field>
        <Field
          label={tr('Setup')}
          hint={tr('A trainer setup leaves removed parts (wheels, tires, pads) out.')}
        >
          <select
            value={f.usage_profile_code}
            onChange={(e) => set("usage_profile_code", e.target.value)}
          >
            <option value="">
              {f.sport_type === "VirtualRide" && !ride
                ? tr('Default trainer setup')
                : tr('Normal (outdoor)')}
            </option>
            {meta.profiles
              .filter((p) => p.kind === "TRAINER")
              .map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
          </select>
        </Field>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={f.assignment_uncertain}
          onChange={(e) => set("assignment_uncertain", e.target.checked)}
        />{" "}
        {tr('I\'m not sure about the bike or equipment')}
      </label>
      {f.assignment_uncertain && (
        <Field label={tr('What is uncertain?')}>
          <input
            value={f.uncertainty_note}
            onChange={(e) => set("uncertainty_note", e.target.value)}
            placeholder={tr('BMC or TIME?')}
          />
        </Field>
      )}
      <ChangeNotice change={preview} />
      <FormError error={error} />
      <div className="form-actions">
        {ride && (
          <button className="btn" disabled={busy} onClick={() => save(true)}>
            {tr('Preview mileage impact')}
          </button>
        )}
        <button
          className="btn btn-primary"
          disabled={busy}
          onClick={() => save(false)}
        >
          {busy ? tr('Saving…') : ride ? tr('Save changes') : tr('Add ride')}
        </button>
      </div>
    </div>
  );
}

function hours(h: number | null | undefined): string {
  if (h === null || h === undefined) return "—";
  return h ? duration(h * 3600) : "0 h";
}

// This ride, and its bike in total, this year and this month (km and recorded ride time).
function RideSummaryStats({ summary }: { summary: RideDetail["summary"] }) {
  const b = summary.bike;
  return (
    <div className="ride-stats">
      <div>
        <span className="muted small">{tr('This ride')}</span>
        <span className="stat">{km(summary.km)}</span>
        <span className="small">
          {summary.hours ? hours(summary.hours) : tr('no time recorded')}
        </span>
      </div>
      {b && (
        <>
          <div>
            <span className="muted small">{b.name} {tr('in total')}</span>
            <span className="stat">
              {b.starting_is_estimate ? "≈ " : ""}
              {km(b.total_km, 0)}
            </span>
            <span className="small" title={tr('Recorded ride time; km from before tracking have no hours')}>
              {hours(b.total_hours)}
            </span>
          </div>
          {[b.year, b.month].map((p) => (
            <div key={p.label}>
              <span className="muted small">{p.label}</span>
              <span className="stat">{km(p.km, 0)}</span>
              <span className="small">
                {hours(p.hours)} · {trn('{n} ride', '{n} rides', p.rides)}
              </span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

const NOTES_MAX = 2000;

// Free-text notes on a ride (up to 2000 characters). Never set or changed by a Strava or CSV import.
function RideNotes({
  id,
  notes,
  onSaved,
}: {
  id: number;
  notes: string | null;
  onSaved: () => void;
}) {
  const { toast } = useApp();
  const [text, setText] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    if (text === null) return;
    setErr(null);
    setBusy(true);
    try {
      await api.patch(`/rides/${id}`, { notes: text.trim() || null });
      toast(tr('Notes saved.'));
      setText(null);
      onSaved();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ride-section ride-notes">
      <div className="ride-section-head">
        <h3>{tr('Notes')}</h3>
        {text === null && (
          <button className="btn btn-small" onClick={() => setText(notes ?? "")}>
            {notes ? tr('Edit notes') : tr('Add notes')}
          </button>
        )}
      </div>
      {text === null ? (
        notes ? (
          <p className="ride-notes-text">{notes}</p>
        ) : (
          <p className="small muted">{tr('None yet.')}</p>
        )
      ) : (
        <div className="form">
          <Field
            label={tr('Notes')}
            hint={`${text.length} / ${NOTES_MAX} characters. Kept when Strava syncs again.`}
          >
            <textarea
              aria-label={tr('Ride notes')}
              rows={6}
              maxLength={NOTES_MAX}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={tr('How it went, route, weather, what to check on the bike ...')}
              autoFocus
            />
          </Field>
          <FormError error={err} />
          <div className="form-actions">
            <button className="btn btn-primary" disabled={busy} onClick={save}>
              {tr('Save notes')}
            </button>
            <button className="btn" onClick={() => setText(null)}>
              {tr('Cancel')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export function RideDetailView({
  id,
  onChanged,
}: {
  id: number;
  onChanged: (c: Change | null) => void;
}) {
  const { meta } = useApp();
  const { data, error, loading, reload } = useApi<RideDetail>(`/rides/${id}`);
  const comps = useApi<ComponentSummary[]>("/components");
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [equip, setEquip] = useState({ slot: "CHAIN", component_id: "" });
  const [showParts, setShowParts] = useState(false);
  if (loading && !data) return <Loading />;
  if (error || !data)
    return <ErrorBox error={error ?? tr('not found')} onRetry={reload} />;
  if (editing)
    return (
      <RideForm
        ride={data}
        onSaved={(c) => {
          setEditing(false);
          reload();
          onChanged(c);
        }}
      />
    );
  async function act(
    path: string,
    body?: unknown,
    method: "post" | "put" | "del" = "post",
  ) {
    setErr(null);
    try {
      const r =
        method === "put"
          ? await api.put<OpResult<unknown>>(path, body)
          : method === "del"
            ? await api.del<OpResult<unknown>>(path)
            : await api.post<OpResult<unknown>>(path, body);
      reload();
      onChanged(r.change);
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  async function setConditions(conditions: RideRow["conditions"]) {
    setErr(null);
    try {
      await api.patch(`/rides/${id}`, { conditions });
      reload();
      onChanged(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  const slots = [
    ...new Set(
      data.equipment
        .map((e) => e.slot)
        .concat(["CHAIN", "REAR_WHEEL", "FRONT_WHEEL"]),
    ),
  ];
  return (
    <div className="form ride-view">
      <header className="ride-summary">
        <p>
          <strong>{data.name || tr('Ride')}</strong> ·{" "}
          {when(data.start_time_utc ?? data.ride_date)}
          {data.date_only && (
            <Tag title={tr('No start time recorded')}>{tr('date only')}</Tag>
          )}{" "}
          · {km(data.distance_km)} · {duration(data.duration_s)} ·{" "}
          {data.bike ?? <Tag tone="warn">{tr('no bike')}</Tag>}
        </p>
        <p className="small muted">
          {tr('Source:')} {data.source_kind.toLowerCase()}
          {data.overridden_fields.length > 0 &&
            tr(' · locally corrected: {join}', { join: data.overridden_fields.join(", ") })}
          {data.usage_profile_name && tr(' · setup: {usage_profile_name}', { usage_profile_name: data.usage_profile_name })}
        </p>
        {data.inclusion === "EXCLUDED" && (
          <div className="notice">
            {tr('Removed (')}{data.exclusion_reason}{tr('). It counts no km and is never imported again from Strava or CSV. Restore it to count it again.')}
          </div>
        )}
        {data.flags.map((f, i) => (
          <div key={i} className="flag">
            <Tag tone="warn">{codeText(f.code)}</Tag>{" "}
            {f.detail}
          </div>
        ))}
      </header>
      <section className="ride-section">
        <div className="ride-section-head">
          <h3>{tr('Conditions')}</h3>
        </div>
        <div className="row conditions" role="group" aria-label={tr('Conditions')}>
          {[{ code: null, label: tr('not set') }, ...meta.ride_conditions].map(
            (c) => (
              <button
                key={c.code ?? "none"}
                className={`btn btn-small ${data.conditions === c.code ? "btn-primary" : ""}`}
                aria-pressed={data.conditions === c.code}
                onClick={() => setConditions(c.code as RideRow["conditions"])}
              >
                {c.label}
              </button>
            ),
          )}
        </div>
      </section>
      <RideNotes
        id={id}
        notes={data.notes}
        onSaved={() => {
          reload();
          onChanged(null);
        }}
      />
      <RideIncidents
        ride={data}
        onChanged={() => {
          reload();
          onChanged(null);
        }}
      />
      <section className="ride-section">
        <div className="ride-section-head">
          <h3>{tr('Distance and time')}</h3>
          <button
            className="btn btn-small"
            aria-expanded={showParts}
            onClick={() => setShowParts(!showParts)}
          >
            {showParts ? tr('Hide details') : tr('Show details')}
          </button>
        </div>
        <RideSummaryStats summary={data.summary} />
        {data.counting_note && <p className="notice">{data.counting_note}</p>}
        {showParts && (
          <div className="ride-parts">
            <h4>{tr('Distance and time given to parts')}</h4>
            {data.equipment.length === 0 ? (
              <p className="muted">{tr('No parts received mileage from this ride.')}</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>{tr('Part')}</th>
                    <th>{tr('Slot')}</th>
                    <th>{tr('km')}</th>
                    <th>{tr('Hours')}</th>
                    <th>{tr('Basis')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.equipment.map((e) => (
                    <tr key={e.component_id}>
                      <td>
                        <Link to={`/inventory/${e.component_id}`}>{e.label}</Link>
                      </td>
                      <td>{slotName(e.slot)}</td>
                      <td>
                        {e.state === "COUNTED" ? (
                          km(e.km)
                        ) : (
                          <span className="muted">{tr('inside starting value')}</span>
                        )}
                      </td>
                      <td>{e.state === "COUNTED" ? hours(e.hours) : "—"}</td>
                      <td>
                        {e.basis === "EXPLICIT"
                          ? "confirmed"
                          : tr('installation history')}
                        {!e.certain && <Tag tone="warn">{tr('uncertain')}</Tag>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <details>
              <summary>{tr('Confirm which part was used')}</summary>
              <div className="row">
                <Field label={tr('Slot')}>
                  <select
                    value={equip.slot}
                    onChange={(e) => setEquip({ ...equip, slot: e.target.value })}
                  >
                    {slots.map((s) => (
                      <option key={s} value={s}>
                        {slotName(s)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={tr('Part')}>
                  <select
                    value={equip.component_id}
                    onChange={(e) =>
                      setEquip({ ...equip, component_id: e.target.value })
                    }
                  >
                    <option value="">{tr('None used')}</option>
                    {comps.data
                      ?.filter((c) => c.status === "ACTIVE")
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label} ({c.type_name})
                        </option>
                      ))}
                  </select>
                </Field>
              </div>
              <div className="form-actions">
                <button
                  className="btn"
                  onClick={() =>
                    act(
                      `/rides/${id}/equipment/${equip.slot}`,
                      {
                        component_id: equip.component_id
                          ? Number(equip.component_id)
                          : null,
                      },
                      "put",
                    )
                  }
                >
                  {tr('Confirm')}
                </button>
                {data.explicit_equipment.map((e) => (
                  <button
                    key={e.slot}
                    className="btn btn-small"
                    onClick={() =>
                      act(`/rides/${id}/equipment/${e.slot}`, undefined, "del")
                    }
                  >
                    {tr('Back to history for')} {slotName(e.slot)}
                  </button>
                ))}
              </div>
            </details>
          </div>
        )}
      </section>
      <FormError error={err} />
      <div className="form-actions ride-actions">
        <button className="btn" onClick={() => setEditing(true)}>
          {tr('Edit ride')}
        </button>
        {data.inclusion === "INCLUDED" ? (
          <button
            className="btn btn-danger"
            title={tr('Moves it to Removed rides: it counts no km and is never imported again. You can restore it.')}
            onClick={() =>
              act(`/rides/${id}/exclude`, { reason: tr('removed by user') })
            }
          >
            {tr('Remove ride')}
          </button>
        ) : (
          <button className="btn" onClick={() => act(`/rides/${id}/restore`)}>
            {tr('Restore')}
          </button>
        )}
      </div>
    </div>
  );
}

const RIDE_TABS: [string, string][] = [
  ["rides", tr('Rides')],
  ["incidents", tr('Incidents')],
  ["punctures", tr('Punctures')],
];

function BikeSelect({
  value,
  bikes,
  onChange,
  label,
  autoFocus,
  onBlur,
}: {
  value: number | null;
  bikes: Bike[];
  onChange: (id: number | null) => void;
  label: string;
  autoFocus?: boolean;
  onBlur?: () => void;
}) {
  return (
    <select
      aria-label={label}
      autoFocus={autoFocus}
      onBlur={onBlur}
      value={value ?? ""}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
    >
      <option value="">{tr('— no bike —')}</option>
      {bikes.map((b) => (
        <option key={b.id} value={b.id}>
          {b.name}
          {b.status === "RETIRED" ? tr(' (retired)') : ""}
        </option>
      ))}
    </select>
  );
}

// Rides → tick rides → Remove rides (Dirk 2026-11-02, DECISIONS 124): the same soft removal as one ride.
// The sheet shows the count, the km and (from a dry run) what that does to each part before you confirm.
function RemoveRides({
  ids,
  rows,
  onClose,
  onDone,
}: {
  ids: number[];
  rows: RideRow[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [opId] = useState(newOpId);
  const total = rows.reduce((a, r) => a + (r.distance_km ?? 0), 0);
  const idKey = ids.join(",");
  useEffect(() => {
    api
      .post<OpResult<unknown>>("/rides/remove?dry_run=true", {
        ride_ids: idKey.split(",").map(Number),
      })
      .then((r) => setPreview(r.change?.notice ?? ""))
      .catch((e) => setErr((e as Error).message));
  }, [idKey]);
  async function go() {
    setBusy(true);
    try {
      const r = await api.post<OpResult<{ removed: number; km: number }>>(
        "/rides/remove",
        { ride_ids: ids, reason: tr('removed by user') },
        opId,
      );
      onDone(
        trn('{n} ride removed ({km}). {x2}', '{n} rides removed ({km}). {x2}', r.result.removed, { km: km(r.result.km), x2: r.change?.notice ?? "" }),
      );
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }
  const n = ids.length;
  return (
    <Sheet title={n === 1 ? tr('Remove 1 ride') : tr('Remove {n} rides', { n })} onClose={onClose}>
      <div className="remove-rides">
        <p>
          <strong>
            {trn('{n} ride', '{n} rides', n)} · {km(total)}
          </strong>
        </p>
        <p className="small muted">
          {tr('They move to Removed rides: they count no km for the bike and its parts and are never imported again from Strava or a CSV file. You can restore them there at any time.')}
        </p>
        {preview === null && !err && <Loading what={tr('Working out the km change')} />}
        {preview && <p className="small remove-preview">{preview.replace(/^Preview: /, "")}</p>}
        <FormError error={err} />
        <div className="form-actions">
          <button className="btn btn-danger" disabled={busy} onClick={go}>
            {n === 1 ? tr('Remove ride') : tr('Remove {n} rides', { n })}
          </button>
          <button className="btn" onClick={onClose}>
            {tr('Cancel')}
          </button>
        </div>
      </div>
    </Sheet>
  );
}


// Rides → "Sync Strava": the same sync as Settings → Strava → Sync now. It runs in the background; the
// button waits for it and then says what came in. Without a Strava connection it says where to connect.
function StravaSyncButton({ onResult }: { onResult: (r: { text: string; error: boolean } | null) => void }) {
  const [busy, setBusy] = useState(false);
  async function waitForSync(): Promise<StravaStatus> {
    for (;;) {
      await new Promise((r) => window.setTimeout(r, 1500));
      const st = await api.get<StravaStatus>("/strava/status");
      if (!st.job.running) return st;
    }
  }
  async function sync() {
    setBusy(true);
    onResult(null);
    try {
      const st = await api.get<StravaStatus>("/strava/status");
      if (!st.credentials.tokens_saved) {
        onResult({ text: tr('Strava is not connected. Connect it under Settings → Rides and Strava; Bike Log works without it too.'), error: true });
        return;
      }
      if (!st.job.running) await api.post("/strava/sync", { rescan: false });
      const done = await waitForSync();
      if (done.job.error) onResult({ text: tr('Strava sync failed: {error}', { error: done.job.error }), error: true });
      else onResult({ text: tr('Strava sync done: {counts}.', { counts: countsText(done.job.counts) }), error: false });
    } catch (e) {
      onResult({ text: (e as Error).message, error: true });
    } finally {
      setBusy(false);
    }
  }
  return (
    <button className="btn" disabled={busy} onClick={sync}>
      {busy ? tr('Syncing Strava…') : tr('Sync Strava')}
    </button>
  );
}

// One ride's tags: indoor/outdoor, wet, incidents, source, flags, removed (same words on phone and desktop).
function RideTags({ r, kind = true }: { r: RideRow; kind?: boolean }) {
  return (
    <>
      {r.removed && (
        <Tag>
          {r.status === "SOURCE_DELETED" ? tr('deleted at source') : tr('removed')}
        </Tag>
      )}
      {kind && r.outdoor && <Tag tone="good">{tr('outdoor')}</Tag>}
      {!r.outdoor && <Tag tone="info">{tr('indoor')}</Tag>}
      {r.conditions === "WET" && <Tag tone="info">{tr('wet')}</Tag>}
      {r.incidents > 0 && (
        <Tag tone="bad">{trn('{n} incident', '{n} incidents', r.incidents)}</Tag>
      )}
      {r.source_kind !== "MANUAL" && <Tag>{r.source_kind.toLowerCase()}</Tag>}
      {r.flags.map((f, i) => (
        <Tag key={i} tone="warn" title={f.detail}>
          {codeText(f.code)}
        </Tag>
      ))}
    </>
  );
}

const rideName = (r: RideRow) => r.name || tr('Ride');
const rideWhen = (r: RideRow) =>
  r.start_time_utc && !r.date_only
    ? `${dayShort(r.start_time_utc, false)} · ${clock(r.start_time_utc)}`
    : dayShort(r.ride_date, true);

/**
 * Phone: an activity list, newest first, grouped by month. A tap opens the ride; in select mode a tap
 * ticks it instead. Nothing is edited in the list itself (bike changes happen in the ride or in the
 * selection bar), so the list never needs to scroll sideways.
 */
function RideList({
  rows,
  selecting,
  selected,
  canSelect,
  onToggle,
  onOpen,
}: {
  rows: RideRow[];
  selecting: boolean;
  selected: Set<number>;
  canSelect: (r: RideRow) => boolean;
  onToggle: (id: number) => void;
  onOpen: (id: number) => void;
}) {
  const months: [string, RideRow[]][] = [];
  for (const r of rows) {
    const k = r.ride_date.slice(0, 7);
    const last = months[months.length - 1];
    if (last && last[0] === k) last[1].push(r);
    else months.push([k, [r]]);
  }
  return (
    <div className="ride-list">
      {months.map(([m, list]) => (
        <section key={m} className="ride-month">
          <h3 className="ride-month-head">{monthTitle(m + "-01")}</h3>
          <ul>
            {list.map((r) => {
              const on = selected.has(r.id);
              const tick = selecting && canSelect(r);
              return (
                <li key={r.id} className={`ride-item ${r.removed ? "excluded" : ""} ${on ? "ride-item-on" : ""}`}>
                  {selecting && (
                    <input
                      type="checkbox"
                      className="ride-check"
                      disabled={!canSelect(r)}
                      aria-label={tr('Select {x} {ride_date}', { x: rideName(r), ride_date: r.ride_date })}
                      checked={on}
                      onChange={() => onToggle(r.id)}
                    />
                  )}
                  <button
                    type="button"
                    className="ride-open"
                    onClick={() => (tick ? onToggle(r.id) : selecting ? undefined : onOpen(r.id))}
                  >
                    <span className={`ride-icon ${r.outdoor ? "ride-icon-out" : ""}`} title={r.outdoor ? tr('outdoor') : tr('indoor')}>
                      <Icon name={r.outdoor ? "bike" : "activity"} label={r.outdoor ? tr('outdoor') : tr('indoor')} />
                    </span>
                    <span className="ride-main">
                      <span className="ride-name">{rideName(r)}</span>
                      <span className="ride-meta">
                        {rideWhen(r)} · {r.bike ?? tr('no bike')}
                      </span>
                      <span className="ride-tags">
                        <RideTags r={r} kind={false} />
                      </span>
                    </span>
                    <span className="ride-num">
                      <strong>{km(r.distance_km)}</strong>
                      <span>{hm(r.duration_s)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

type View = "active" | "review" | "unassigned" | "removed";

export default function RidesPage() {
  const { toast } = useApp();
  // phones and tablets get the activity list; the table needs a computer-wide screen (Dirk 2026-12-06)
  const phone = useMedia("(max-width: 1024px)");
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab") ?? "active";
  // old links keep working: ?tab=unassigned / ?tab=removed are views of the Rides tab
  const section = raw === "incidents" || raw === "punctures" ? raw : "rides";
  const view: View = (["active", "review", "unassigned", "removed"].includes(raw) ? raw : "active") as View;
  const [bike, setBike] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkBike, setBulkBike] = useState<string>("");
  const [removing, setRemoving] = useState<number[] | null>(null);
  const [editBike, setEditBike] = useState<number | null>(null);
  const bikes = useApi<Bike[]>("/bikes");
  const query =
    section !== "rides"
      ? null
      : `/rides?limit=300&view=${view === "removed" ? "removed" : "active"}${view === "unassigned" ? "&unassigned=true" : ""}${bike && view !== "unassigned" ? `&bike_id=${bike}` : ""}${view === "review" ? "&flagged=true" : ""}`;
  const { data, error, loading, reload } = useApi<RideRow[]>(query);
  const [adding, setAdding] = useState(false);
  const open = params.get("open");
  const go = (next: Record<string, string>) =>
    setParams({ ...(raw !== "active" ? { tab: raw } : {}), ...next });
  const close = () => go({});
  const [syncResult, setSyncResult] = useState<{ text: string; error: boolean } | null>(null);
  const changed = (c: Change | null) => {
    if (c?.notice) toast(c.notice);
    reload();
  };
  useEffect(() => {
    setSelected(new Set());
    setSelecting(false);
  }, [query]);
  // phone: while selecting, the selection bar takes the place of the bottom navigation
  useEffect(() => {
    document.body.classList.toggle("selecting", selecting);
    return () => document.body.classList.remove("selecting");
  }, [selecting]);

  async function assign(ids: number[], bikeId: number | null) {
    try {
      const r = await api.post<OpResult<{ changed: number }>>(
        "/rides/assign-bike",
        { ride_ids: ids, bike_id: bikeId },
        newOpId(),
      );
      const name = bikeId
        ? bikes.data?.find((b) => b.id === bikeId)?.name
        : null;
      toast(
        trn('{n} ride {x2}. {x3}', '{n} rides {x2}. {x3}', r.result.changed, { x2: name ? tr('assigned to {name}', { name }) : tr('now without a bike'), x3: r.change?.notice ?? "" }),
      );
      setSelected(new Set());
      reload();
    } catch (e) {
      toast((e as Error).message);
    }
  }
  async function restoreMany(ids: number[]) {
    try {
      const r = await api.post<OpResult<{ restored: number; km: number }>>(
        "/rides/restore",
        { ride_ids: ids },
        newOpId(),
      );
      toast(
        trn('{n} ride restored ({km}). {x2}', '{n} rides restored ({km}). {x2}', r.result.restored, { km: km(r.result.km), x2: r.change?.notice ?? "" }),
      );
      setSelected(new Set());
      reload();
    } catch (e) {
      toast((e as Error).message);
    }
  }
  async function restore(id: number) {
    try {
      const r = await api.post<OpResult<unknown>>(`/rides/${id}/restore`, {});
      toast(r.change?.notice ?? tr('Restored.'));
      reload();
    } catch (e) {
      toast((e as Error).message);
    }
  }
  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };
  const allBikes = bikes.data ?? [];
  // in Removed rides only rides you removed can be ticked (a ride deleted at the source stays out)
  const canSelect = (r: RideRow) => view !== "removed" || r.inclusion === "EXCLUDED";
  const selectable = (data ?? []).filter(canSelect);
  const allTicked = selected.size > 0 && selected.size === selectable.length;
  const tickAll = (on: boolean) => setSelected(on ? new Set(selectable.map((r) => r.id)) : new Set());
  const stopSelecting = () => {
    setSelecting(false);
    setSelected(new Set());
  };
  return (
    <div className="rides-page">
      <div className="page-head">
        <h1 className="page-title">{tr('Rides')}</h1>
        <div className="page-actions">
          {section === "rides" && !!data?.length && (
            <button className={`btn ${selecting ? "btn-ghost" : ""}`} aria-pressed={selecting} onClick={() => (selecting ? stopSelecting() : setSelecting(true))}>
              {selecting ? tr('Done') : tr('Select')}
            </button>
          )}
          <button className="btn btn-primary" onClick={() => setAdding(true)} aria-label={tr('Add ride')} title={tr('Add ride')}>
            <Icon name="plus" /> <span className="hide-phone">{tr('Add ride')}</span>
          </button>
          <StravaSyncButton
            onResult={(r) => {
              setSyncResult(r);
              if (r && !r.error) reload();
            }}
          />
        </div>
      </div>
      {syncResult && (
        <p className={syncResult.error ? "form-error" : "notice"} role="status">
          {syncResult.text}{" "}
          {syncResult.error && <Link to="/settings/rides">{tr('Open Settings')}</Link>}
        </p>
      )}
      <div className="tabs" role="tablist">
        {RIDE_TABS.map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={section === k}
            className={`tab ${section === k ? "tab-on" : ""}`}
            onClick={() => setParams(k === "rides" ? {} : { tab: k })}
          >
            {l}
          </button>
        ))}
      </div>
      {section === "incidents" && <IncidentList bikes={allBikes} />}
      {section === "punctures" && <Punctures />}
      {section === "rides" && (
        <>
          <FilterBar
            groups={[
              ...(view !== "unassigned"
                ? [{ id: "bike", label: tr('Bike'), select: true, value: bike, onChange: setBike, options: [{ key: "", label: tr('All bikes') }, ...allBikes.map((b) => ({ key: String(b.id), label: b.name }))] }]
                : []),
              {
                id: "view",
                label: tr('Show'),
                value: view,
                onChange: (k: string) => setParams(k === "active" ? {} : { tab: k }),
                options: [
                  { key: "active", label: tr('All rides') },
                  { key: "review", label: tr('To review') },
                  { key: "unassigned", label: tr('No bike') },
                  { key: "removed", label: tr('Removed rides') },
                ],
              },
            ]}
          />
          {view === "removed" && (
            <p className="small muted">
              {tr('Removed rides count no kilometres and are never imported again from Strava or a CSV file. Restore one to count it again.')}
            </p>
          )}
          {view === "unassigned" && (
            <p className="small muted">
              {tr('Rides without a bike count for no part. Pick the bike for each ride, or tick several and assign them together.')}
            </p>
          )}
          {selecting && (
            <div className="bulk-bar select-bar" role="region" aria-label={tr('Selected rides')}>
              <label className="check select-all">
                <input type="checkbox" aria-label={tr('Select all rides')} checked={allTicked} onChange={(e) => tickAll(e.target.checked)} />
                <span>{tr('{n} selected', { n: selected.size })}</span>
              </label>
              {view === "removed" ? (
                <button className="btn btn-primary btn-small" disabled={!selected.size} onClick={() => restoreMany([...selected])}>
                  {tr('Restore rides')}
                </button>
              ) : (
                <>
                  <select aria-label={tr('Bike for selected rides')} value={bulkBike} onChange={(e) => setBulkBike(e.target.value)}>
                    <option value="">{tr('Choose a bike…')}</option>
                    {allBikes
                      .filter((b) => b.status === "ACTIVE")
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    <option value="none">{tr('— no bike —')}</option>
                  </select>
                  <button
                    className="btn btn-small btn-primary"
                    disabled={!selected.size || !bulkBike}
                    onClick={() => assign([...selected], bulkBike === "none" ? null : Number(bulkBike))}
                  >
                    {bulkBike === "none" ? tr('Remove bike') : tr('Assign bike')}
                  </button>
                  <button className="btn btn-danger btn-small" disabled={!selected.size} onClick={() => setRemoving([...selected])}>
                    {tr('Remove rides')}
                  </button>
                </>
              )}
            </div>
          )}
          {loading && !data && <Loading what={tr('Loading rides')} />}
          {error && <ErrorBox error={error} onRetry={reload} />}
          {data && data.length === 0 && (
            <Empty
              title={
                view === "removed"
                  ? tr('No removed rides')
                  : view === "unassigned"
                    ? tr('Every ride has a bike')
                    : view === "review"
                      ? tr('No rides need review')
                      : tr('No rides yet')
              }
            >
              {view === "active" &&
                tr('Add a ride (bike, date and distance are enough), import a CSV or connect Strava under Settings.')}
            </Empty>
          )}
          {data && data.length > 0 && phone && (
            <section className="card card-flush">
              <RideList
                rows={data}
                selecting={selecting}
                selected={selected}
                canSelect={canSelect}
                onToggle={toggle}
                onOpen={(id) => go({ open: String(id) })}
              />
            </section>
          )}
          {data && data.length > 0 && !phone && (
            <section className="card card-flush">
            <table className="table rides">
              <thead>
                <tr>
                  {selecting && <th className="col-check" aria-label={tr('Selected')} />}
                  <th>{tr('Ride')}</th>
                  <th>{tr('Date')}</th>
                  <th>{tr('Bike')}</th>
                  <th className="num">{tr('Distance')}</th>
                  <th className="num">{tr('Time')}</th>
                  <th>{tr('Notes')}</th>
                </tr>
              </thead>
              <tbody>
                {data.map((r) => (
                  <tr
                    key={r.id}
                    className={`${r.removed ? "excluded" : ""} ${selected.has(r.id) ? "row-on" : ""}`}
                    onClick={() => (selecting ? canSelect(r) && toggle(r.id) : go({ open: String(r.id) }))}
                  >
                    {selecting && (
                      <td className="col-check" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          disabled={!canSelect(r)}
                          aria-label={tr('Select {x} {ride_date}', { x: r.name || "ride", ride_date: r.ride_date })}
                          checked={selected.has(r.id)}
                          onChange={() => toggle(r.id)}
                        />
                      </td>
                    )}
                    <td>
                      <span className="ride-title-cell">
                        <span className={`ride-icon ride-icon-sm ${r.outdoor ? "ride-icon-out" : ""}`} aria-hidden>
                          <Icon name={r.outdoor ? "bike" : "activity"} size={16} />
                        </span>
                        <button className="linklike">{rideName(r)}</button>
                      </span>
                    </td>
                    <td className="nowrap">{when(r.start_time_utc ?? r.ride_date)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {r.removed ? (
                        (r.bike ?? "—")
                      ) : editBike === r.id ? (
                        <BikeSelect
                          label={tr('Bike for {x} {ride_date}', { x: r.name || "ride", ride_date: r.ride_date })}
                          value={r.bike_id}
                          bikes={allBikes}
                          autoFocus
                          onBlur={() => setEditBike(null)}
                          onChange={(id) => {
                            setEditBike(null);
                            assign([r.id], id);
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          className="bike-cell"
                          aria-label={tr('{bike}: change bike for {x} {ride_date}', { bike: r.bike ?? tr('— no bike —'), x: r.name || tr('ride'), ride_date: r.ride_date })}
                          title={tr('Change bike')}
                          onClick={() => setEditBike(r.id)}
                        >
                          {r.bike ?? <span className="muted">{tr('— no bike —')}</span>}
                          <Icon name="edit" size={14} />
                        </button>
                      )}
                      {r.bike_overridden && (
                        <span
                          className="small muted"
                          title={tr('Your choice is kept when Strava or a CSV import is read again.')}
                        >
                          {" "}
                          {tr('changed by you ·')} {r.source_kind.toLowerCase()}:{" "}
                          {r.source_bike ?? tr('no bike')}
                        </span>
                      )}
                      {!r.bike_id && !r.bike_overridden && r.uncertainty_note && (
                        <span className="small muted"> {r.uncertainty_note}</span>
                      )}
                    </td>
                    <td className="num">{km(r.distance_km)}</td>
                    <td className="num">{hm(r.duration_s)}</td>
                    <td>
                      <div className="ride-notes-cell">
                        <span className="ride-note-badges">
                          <RideTags r={r} />
                          {r.removed && r.inclusion === "EXCLUDED" && (
                            <button
                              className="btn btn-small"
                              onClick={(e) => {
                                e.stopPropagation();
                                restore(r.id);
                              }}
                            >
                              {tr('Restore')}
                            </button>
                          )}
                        </span>
                        {r.notes && (
                          <span className="small muted ride-note-snippet" title={r.notes}>
                            {r.notes.length > 60 ? `${r.notes.slice(0, 60)}…` : r.notes}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </section>
          )}
        </>
      )}
      {removing && (
        <RemoveRides
          ids={removing}
          rows={(data ?? []).filter((r) => removing.includes(r.id))}
          onClose={() => setRemoving(null)}
          onDone={(msg) => {
            setRemoving(null);
            setSelected(new Set());
            toast(msg);
            reload();
          }}
        />
      )}
      {adding && (
        <Sheet title={tr('Add ride')} onClose={() => setAdding(false)}>
          <RideForm
            onSaved={(c) => {
              setAdding(false);
              changed(c);
            }}
          />
        </Sheet>
      )}
      {open && (
        <Sheet title={tr('Ride')} onClose={close} footer="close">
          <RideDetailView id={Number(open)} onChanged={changed} />
        </Sheet>
      )}
    </div>
  );
}

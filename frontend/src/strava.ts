import { tr } from './i18n'

// Strava status as /api/strava/status sends it, and the sync result in words (Settings → Strava, Rides).
export interface StravaStatus {
  connected: boolean
  live_connection_verified: boolean
  last_error: string | null
  last_success_at: string | null
  alternative: string
  callback_domain: string
  server: boolean
  credentials: { client_id: string | null; secret_saved: boolean; tokens_saved: boolean; athlete_id: string | null; scope: string | null; env_file: string }
  job: { running: boolean; rescan?: boolean; page?: number; counts?: Record<string, number>; error?: string | null; finished_at?: string | null }
}

const COUNT_LABEL: Record<string, string> = { CREATED: tr('new'), UPDATED: tr('updated'), UNCHANGED: tr('unchanged'), SKIPPED_NOT_CYCLING: tr('not cycling'), BIKES_CREATED: tr('bikes created'), BIKES_LINKED: tr('bikes linked'), SKIPPED_UNKNOWN_BIKE: tr('skipped (bike not in Bike Log)') }
export const countsText = (c?: Record<string, number>) =>
  Object.entries(c ?? {})
    .map(([k, v]) => `${v} ${COUNT_LABEL[k] ?? k.toLowerCase().replace(/_/g, ' ')}`)
    .join(', ') || tr('nothing new')


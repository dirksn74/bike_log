import { tr } from '../../i18n'
import { FormError } from '../ui'

/**
 * The save bar of a settings category (DECISIONS 168): only there while something is not saved, saving or
 * failed. It sticks to the bottom of the screen (above the phone tab bar); the page keeps room for it, so it
 * never covers the last field.
 */
export function SaveBar({ dirty, busy, error, onSave, onDiscard }: { dirty: boolean; busy: boolean; error: string | null; onSave: () => void; onDiscard: () => void }) {
  if (!dirty && !busy && !error) return null
  return (
    <div className="savebar" role="region" aria-label={tr('Unsaved changes')}>
      {error ? (
        <FormError error={error} />
      ) : (
        <span className="savebar-state" role="status">
          {busy ? tr('Saving…') : tr('Not saved')}
        </span>
      )}
      <button type="button" className="btn" disabled={busy} onClick={onDiscard}>
        {tr('Discard')}
      </button>
      <button type="button" className="btn btn-primary" disabled={busy || !dirty} onClick={onSave}>
        {tr('Save')}
      </button>
    </div>
  )
}

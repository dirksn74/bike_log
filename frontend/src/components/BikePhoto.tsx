import type { Bike } from '../types'
import { tr } from '../i18n'
import { Icon } from './ui/Icon'

/** The bike's photo, or a calm placeholder with the bike icon when there is none. When the database names a
 * photo whose file is not in the data folder (a database-only backup restored on another computer), the
 * placeholder says so instead of showing a broken image (Phase 6, 6.3). */
export function BikePhoto({ bike, className = '' }: { bike: Pick<Bike, 'name' | 'photo_url' | 'photo_missing'>; className?: string }) {
  if (bike.photo_url)
    return <img className={`bike-photo ${className}`} src={`.${bike.photo_url}`} alt={tr('Photo of {name}', { name: bike.name })} loading="lazy" decoding="async" />
  if (bike.photo_missing)
    return (
      <div className={`bike-photo bike-photo-empty bike-photo-missing ${className}`} role="img" aria-label={tr('Photo file missing')} title={tr('The photo file is not in the data folder. Add the photo again, or import a full export that has it.')}>
        <Icon name="bike" size={40} />
        <span className="small">{tr('Photo file missing')}</span>
      </div>
    )
  return (
    <div className={`bike-photo bike-photo-empty ${className}`} aria-hidden>
      <Icon name="bike" size={40} />
    </div>
  )
}

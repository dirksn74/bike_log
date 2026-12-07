import type { Bike } from '../types'
import { tr } from '../i18n'
import { Icon } from './ui/Icon'

/** The bike's photo, or a calm placeholder with the bike icon when there is none. */
export function BikePhoto({ bike, className = '' }: { bike: Pick<Bike, 'name' | 'photo_url'>; className?: string }) {
  return bike.photo_url ? (
    <img className={`bike-photo ${className}`} src={`.${bike.photo_url}`} alt={tr('Photo of {name}', { name: bike.name })} loading="lazy" decoding="async" />
  ) : (
    <div className={`bike-photo bike-photo-empty ${className}`} aria-hidden>
      <Icon name="bike" size={40} />
    </div>
  )
}


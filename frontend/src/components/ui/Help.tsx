import type { ReactNode } from 'react'
import { tr } from '../../i18n'
import { Icon } from './Icon'

/** A small (i) that unfolds an explanation in place (Phase 5b): the distinction stays one tap away instead
 * of a sentence repeated under every list. */
export function Help({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <details className="help-tip">
      <summary aria-label={label ?? tr('What does this mean?')} title={label ?? tr('What does this mean?')}>
        <Icon name="info" size={16} />
      </summary>
      <div className="help-pop">{children}</div>
    </details>
  )
}

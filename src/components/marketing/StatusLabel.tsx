import type { Dictionary, Status } from '@/lib/i18n'
import styles from './landing.module.css'

/**
 * The label every capability and plan carries: "Available now" or "Coming soon". The word says it;
 * the shape only repeats it (filled for what ships, an accent outline for what is coming).
 */
export function StatusLabel({ status, t }: { status: Status; t: Dictionary }) {
  return (
    <span className={status === 'today' ? styles.today : styles.soon} data-status={status}>
      {t.status[status]}
    </span>
  )
}

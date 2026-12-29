import { CircleAlert, CircleCheck, CircleDot, CircleMinus } from 'lucide-react'

const ICONS = { good: CircleCheck, busy: CircleAlert, info: CircleDot, quiet: CircleMinus }

/** A small status label. The icon and words carry the meaning, not only the colour. */
export default function Badge({ tone = 'info', children }) {
  const Icon = ICONS[tone]
  return <span className={`badge ${tone}`}><Icon size={15} aria-hidden="true" />{children}</span>
}

/** Turns a number of rentals per hour into a simple demand level. About a third
 *  of all hours in the dataset fall into each level. */
export function DemandBadge({ rentals }) {
  if (rentals >= 240) return <Badge tone="busy">Busy</Badge>
  if (rentals >= 75) return <Badge tone="info">Moderate</Badge>
  return <Badge tone="quiet">Quiet</Badge>
}

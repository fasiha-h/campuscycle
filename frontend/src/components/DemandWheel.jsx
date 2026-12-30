import { useState } from 'react'
import { clock } from './ChartCard.jsx'
import './DemandWheel.css'

const SIZE = 460
const CENTRE = SIZE / 2
const HUB = 58
const RIM = 166

/** A point on the wheel. Midnight is at the top and hours run clockwise. */
function point(hour, radius) {
  const angle = (hour / 24) * 2 * Math.PI - Math.PI / 2
  return [CENTRE + radius * Math.cos(angle), CENTRE + radius * Math.sin(angle)]
}

/** Average rentals by hour, drawn as the spokes of a bicycle wheel. */
export default function DemandWheel({ hours }) {
  const values = hours.map((row) => row.all ?? 0)
  const highest = Math.max(...values, 1)
  const peak = values.indexOf(highest)
  const [chosen, setChosen] = useState(null)
  const shown = chosen ?? Math.max(peak, 0)

  return (
    <figure className="wheel">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Average rentals by hour. The peak is ${clock(peak)} with ${Math.round(highest)} rentals.`}>
        <circle className="tyre" cx={CENTRE} cy={CENTRE} r={RIM + 10} />
        <circle className="guide" cx={CENTRE} cy={CENTRE} r={(HUB + RIM) / 2} />
        {values.map((value, hour) => {
          const [x1, y1] = point(hour, HUB)
          const [x2, y2] = point(hour, HUB + (value / highest) * (RIM - HUB))
          const [tx, ty] = point(hour, RIM)
          const [lx, ly] = point(hour, RIM + 37)
          return (
            <g key={hour} onMouseEnter={() => setChosen(hour)} onMouseLeave={() => setChosen(null)}>
              <line className="target" x1={x1} y1={y1} x2={tx} y2={ty} />
              <line className="track" x1={x1} y1={y1} x2={tx} y2={ty} />
              {value > 0 && <line className={hour === shown ? 'spoke chosen' : 'spoke'} x1={x1} y1={y1} x2={x2} y2={y2} />}
              {hour % 3 === 0 && <text className="hour" x={lx} y={ly}>{clock(hour)}</text>}
            </g>
          )
        })}
        <circle className="hub" cx={CENTRE} cy={CENTRE} r={HUB - 8} />
        <text className="hub-value" x={CENTRE} y={CENTRE - 4}>{Math.round(values[shown])}</text>
        <text className="hub-label" x={CENTRE} y={CENTRE + 22}>at {clock(shown)}</text>
      </svg>
      <figcaption>Average rentals per hour. Longer spokes mean more rentals.</figcaption>
    </figure>
  )
}

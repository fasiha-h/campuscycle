import { useState } from 'react'
import { clock } from './ChartCard.jsx'
import './Heatmap.css'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SHADES = ['#e6f0fb', '#c3dbf6', '#94bff0', '#5f9fe8', '#257de0', '#1a5fae', '#0f3f78']

/** Average rentals for every weekday and hour. Darker means more rentals. */
export default function Heatmap({ rows }) {
  const [cell, setCell] = useState(null)
  const highest = Math.max(...rows.map((row) => row.average), 1)
  const values = Object.fromEntries(rows.map((row) => [`${row.weekday}${row.hour}`, row.average]))
  const shade = (value) => SHADES[Math.min(Math.floor((value / highest) * SHADES.length), SHADES.length - 1)]

  return (
    <div className="heat">
      <div className="heat-scroll">
        <div className="heat-grid" role="img" aria-label="Average rentals by weekday and hour. The same values are in the table below.">
          <span />
          {Array.from({ length: 24 }, (_, hour) => <span key={hour} className="heat-hour">{hour % 2 === 0 ? hour : ''}</span>)}
          {DAYS.map((day) => [
            <span key={day} className="heat-day">{day}</span>,
            ...Array.from({ length: 24 }, (_, hour) => {
              const value = values[`${day}${hour}`]
              return (
                <span
                  key={`${day}${hour}`}
                  className="heat-cell"
                  style={{ background: value === undefined ? '#fff' : shade(value) }}
                  onMouseEnter={() => setCell({ day, hour, value })}
                  onMouseLeave={() => setCell(null)}
                />
              )
            }),
          ])}
        </div>
      </div>
      <div className="heat-foot">
        <span aria-live="polite">
          {cell ? `${cell.day} at ${clock(cell.hour)}: ${cell.value === undefined ? 'no data' : `${Math.round(cell.value)} rentals`}` : 'Point at a square to see its value.'}
        </span>
        <span className="heat-key">
          0 {SHADES.map((colour) => <i key={colour} style={{ background: colour }} />)} {Math.round(highest)}
        </span>
      </div>
    </div>
  )
}

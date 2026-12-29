import { useApi } from '../api.js'
import { useFilters } from '../filters.jsx'
import Status from './Status.jsx'

export const COLORS = { blue: '#257de0', orange: '#f47230', grid: '#dde4ea', ink: '#13263a', muted: '#566575' }
export const axis = { tickLine: false, axisLine: { stroke: '#b8c4cf' }, tick: { fill: COLORS.muted, fontSize: 13 } }
export const grid = { stroke: COLORS.grid, vertical: false }
export const tooltip = {
  contentStyle: { border: '1px solid #b8c4cf', borderRadius: 6, color: COLORS.ink, fontSize: 14 },
  itemStyle: { color: COLORS.ink },
  cursor: { fill: '#eaf1f8', stroke: '#b8c4cf' },
}
export const clock = (hour) => `${String(hour).padStart(2, '0')}:00`

/** A chart with its title, explanation and the same data as a table.
 *  `columns` maps each field to its table heading. */
export default function ChartCard({ title, note, path, columns, wide, children }) {
  const request = useApi(path, useFilters())
  return (
    <section className={wide ? 'panel wide' : 'panel'}>
      <h2>{title}</h2>
      <Status request={request} height={330}>
        {(rows) => (
          <>
            {children(rows)}
            <p className="note">{note}</p>
            <details>
              <summary>Show as a table</summary>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>{Object.values(columns).map((name) => <th key={name}>{name}</th>)}</tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr key={index}>
                        {Object.keys(columns).map((field) => <td key={field}>{row[field]?.toLocaleString() ?? 'No data'}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
      </Status>
    </section>
  )
}

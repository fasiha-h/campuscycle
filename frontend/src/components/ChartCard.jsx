import { useApi } from '../api.js'
import { useFilters } from '../filters.jsx'
import Status from './Status.jsx'

export const COLORS = { berry: '#a8324a', matcha: '#7a9c3f', pink: '#f4a3b1', grid: '#e4edca', ink: '#3f4f2a', line: '#7f9456' }
export const axis = { tickLine: false, axisLine: { stroke: COLORS.line }, tick: { fill: COLORS.ink, fontSize: 13 } }
export const grid = { stroke: COLORS.grid, strokeDasharray: '4 5', vertical: false }
export const tooltip = {
  contentStyle: { border: `2px dashed ${COLORS.line}`, borderRadius: 16, background: '#fffdf6', color: COLORS.ink, fontSize: 14, fontWeight: 500 },
  itemStyle: { color: COLORS.ink },
  cursor: { fill: '#ffeef0', stroke: COLORS.line },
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

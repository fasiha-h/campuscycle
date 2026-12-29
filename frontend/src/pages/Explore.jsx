import { SearchX, Table2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApi } from '../api.js'
import { DemandBadge } from '../components/Badge.jsx'
import Status from '../components/Status.jsx'
import { FilterBar, useFilters } from '../filters.jsx'

export const page = { path: '/explore', label: 'Explore data', icon: Table2, order: 3 }

const PAGE_SIZE = 15
// field, heading, can it be sorted?
const COLUMNS = [
  ['datetime', 'Date and hour', true],
  ['season_name', 'Season', false],
  ['weather_name', 'Weather', false],
  ['workingday', 'Day type', false],
  ['temp', 'Temp °C', true],
  ['humidity', 'Humidity %', true],
  ['windspeed', 'Wind speed', true],
  ['casual', 'Casual', true],
  ['registered', 'Registered', true],
  ['count', 'Rentals', true],
  ['level', 'Demand', false],
]
const DEFINITIONS = [
  ['Casual', 'Rentals by people without a registration.'],
  ['Registered', 'Rentals by registered users.'],
  ['Rentals', 'Casual and registered added together. This is what the model predicts.'],
  ['Demand', 'Quiet is below 75 rentals an hour and busy is 240 or more. About a third of all hours fall into each level.'],
  ['Season', 'Follows the dataset, where spring means January to March.'],
  ['Working day', 'Not a weekend and not a public holiday.'],
]

function cell(field, row) {
  if (field === 'workingday') return row.workingday ? 'Working day' : 'Day off'
  if (field === 'level') return <DemandBadge rentals={row.count} />
  return row[field]
}

export default function Explore() {
  const filters = useFilters()
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState({ sort: 'datetime', descending: false })
  const [number, setNumber] = useState(1)
  const request = useApi('/records', { ...filters, ...order, search, page: number, size: PAGE_SIZE })

  // Wait until typing pauses, so that each letter does not send a request.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text), 350)
    return () => clearTimeout(timer)
  }, [text])

  // A new filter or search always starts from the first page.
  useEffect(() => setNumber(1), [filters, search, order])

  const sortBy = (field) =>
    setOrder((old) => ({ sort: field, descending: old.sort === field ? !old.descending : field !== 'datetime' }))

  return (
    <>
      <div className="intro">
        <h1>Look through every hourly record</h1>
        <p>Select a column heading to sort. Select it again to reverse the order.</p>
      </div>
      <section className="panel"><FilterBar /></section>
      <section className="panel">
        <label style={{ maxWidth: 380 }}>
          Search by date, season or weather
          <input type="search" value={text} maxLength={50} placeholder="For example 2012-06-13" onChange={(event) => setText(event.target.value)} />
        </label>
        <Status request={request} height={620}>
          {({ total, rows }) => {
            const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE))
            if (!total) return <div className="empty"><SearchX size={34} aria-hidden="true" /><p>No records contain “{search}”. Try a date such as 2012-06-13.</p></div>
            return (
              <>
                <div className="scroll full">
                  <table>
                    <thead>
                      <tr>
                        {COLUMNS.map(([field, heading, sortable]) => {
                          const active = order.sort === field
                          return (
                            <th key={field} aria-sort={active ? (order.descending ? 'descending' : 'ascending') : undefined}>
                              {sortable ? (
                                <button type="button" onClick={() => sortBy(field)}>
                                  {heading}{active ? (order.descending ? ' ▼' : ' ▲') : ''}
                                </button>
                              ) : heading}
                            </th>
                          )
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.datetime}>
                          {COLUMNS.map(([field]) => <td key={field}>{cell(field, row)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="row" style={{ marginTop: 14 }}>
                  <span>{total.toLocaleString()} records, page {number} of {lastPage.toLocaleString()}</span>
                  <span className="row">
                    <button type="button" className="quiet" disabled={number <= 1} onClick={() => setNumber(number - 1)}>Previous</button>
                    <button type="button" className="quiet" disabled={number >= lastPage} onClick={() => setNumber(number + 1)}>Next</button>
                  </span>
                </div>
              </>
            )
          }}
        </Status>
      </section>
      <section className="panel">
        <h2>What the columns mean</h2>
        <table>
          <tbody>
            {DEFINITIONS.map(([name, meaning]) => (
              <tr key={name}><th scope="row">{name}</th><td style={{ whiteSpace: 'normal' }}>{meaning}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}

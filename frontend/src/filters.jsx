import { createContext, useContext, useState } from 'react'

export const FIRST_DAY = '2011-01-01'
export const LAST_DAY = '2012-12-19'
export const SEASONS = { 1: 'Spring (Jan to Mar)', 2: 'Summer (Apr to Jun)', 3: 'Fall (Jul to Sep)', 4: 'Winter (Oct to Dec)' }
export const WEATHER = { 1: 'Clear', 2: 'Mist', 3: 'Light rain or snow', 4: 'Heavy rain or snow' }

const EMPTY = { start: '', end: '', season: '', weather: '', workingday: '' }
const FilterContext = createContext(null)

/** Shares one set of filters between all pages. */
export function FilterProvider({ children }) {
  const [filters, setFilters] = useState(EMPTY)
  return <FilterContext.Provider value={{ filters, setFilters }}>{children}</FilterContext.Provider>
}

export const useFilters = () => useContext(FilterContext).filters

export function FilterBar() {
  const { filters, setFilters } = useContext(FilterContext)
  const change = (event) => setFilters({ ...filters, [event.target.name]: event.target.value })
  const active = Object.values(filters).some(Boolean)

  return (
    <form className="filters" aria-label="Filters" onSubmit={(event) => event.preventDefault()}>
      <label>
        From
        <input type="date" name="start" min={FIRST_DAY} max={filters.end || LAST_DAY} value={filters.start} onChange={change} />
      </label>
      <label>
        To
        <input type="date" name="end" min={filters.start || FIRST_DAY} max={LAST_DAY} value={filters.end} onChange={change} />
      </label>
      <label>
        Season
        <select name="season" value={filters.season} onChange={change}>
          <option value="">All seasons</option>
          {Object.entries(SEASONS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
      <label>
        Weather
        <select name="weather" value={filters.weather} onChange={change}>
          <option value="">All weather</option>
          {Object.entries(WEATHER).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
      <label>
        Day type
        <select name="workingday" value={filters.workingday} onChange={change}>
          <option value="">All days</option>
          <option value="1">Working days</option>
          <option value="0">Weekends and holidays</option>
        </select>
      </label>
      <button type="button" className="quiet" disabled={!active} onClick={() => setFilters(EMPTY)}>Clear filters</button>
      {active && <p className="filter-note">Headings describe the full dataset. The numbers and charts follow your filters.</p>}
    </form>
  )
}

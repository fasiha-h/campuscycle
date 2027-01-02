import { Bike, CalendarDays, Clock, CloudRain, Gauge, IdCard, LayoutDashboard, Route, Sun, TrendingUp } from 'lucide-react'
import { useApi } from '../api.js'
import { clock } from '../components/ChartCard.jsx'
import DemandWheel from '../components/DemandWheel.jsx'
import Status from '../components/Status.jsx'
import { FilterBar, useFilters } from '../filters.jsx'
import './Overview.css'

export const page = { path: '/', label: 'Overview', icon: LayoutDashboard, order: 1 }

const FINDINGS = [
  [Route, 'Office days', 'Rentals peak at 08:00 and again at 17:00 to 18:00.'],
  [Sun, 'Days off', 'Demand builds slowly and is highest from about 12:00 to 16:00.'],
  [CloudRain, 'Rainy days', 'Light rain or snow has 42% fewer rentals per hour than clear weather.'],
  [TrendingUp, 'Growing up', 'Average hourly rentals rose by about 65% from 2011 to 2012.'],
]
const DAY_NAMES = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }
const longDate = (text) => new Date(`${text}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function SummaryCards({ data }) {
  const cards = [
    [Bike, 'Total rentals', data.total_rentals.toLocaleString(), `${data.days} days of data`],
    [Gauge, 'Average per hour', data.average_per_hour.toLocaleString(), `${Math.round(data.average_per_day).toLocaleString()} per day`],
    [Clock, 'Peak hour', clock(data.peak_hour), `${Math.round(data.peak_hour_average)} rentals on average`],
    [CalendarDays, 'Busiest weekday', DAY_NAMES[data.busiest_weekday], 'By average rentals per hour'],
    [IdCard, 'Registered riders', `${data.registered_share}%`, 'Share of all rentals'],
  ]
  return (
    <>
      <dl className="stickies">
        {cards.map(([Icon, name, value, detail]) => (
          <div key={name} className="sticky">
            <dt><Icon size={20} aria-hidden="true" />{name}</dt>
            <dd className="sticky-value">{value}</dd>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <p className="note">
        {data.records.toLocaleString()} hourly records from {longDate(data.first_day)} to {longDate(data.last_day)}. The dataset only holds
        days 1 to 19 of each month, so totals are lower than the real ones.
      </p>
    </>
  )
}

export default function Overview() {
  const filters = useFilters()
  const kpis = useApi('/kpis', filters)
  const hours = useApi('/trends/hourly', filters)

  return (
    <>
      <div className="intro">
        <h1>When does the city ride?</h1>
        <p>Our little bike diary, Washington, D.C. 2011 to 2012</p>
      </div>
      <Status request={kpis} height={190}>{(data) => <SummaryCards data={data} />}</Status>
      <section className="panel"><FilterBar /></section>
      <div className="diary">
        <section className="panel">
          <h2>A day on the wheel</h2>
          <p>Each spoke is one hour. A longer spoke means more rentals. Point at a spoke to read it.</p>
          <Status request={hours} height={400}>{(rows) => <DemandWheel hours={rows} />}</Status>
        </section>
        <section className="panel">
          <h2>What we found in the full dataset</h2>
          <ul className="findings">
            {FINDINGS.map(([Icon, title, text]) => (
              <li key={title}>
                <Icon size={26} aria-hidden="true" />
                <div><h3>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

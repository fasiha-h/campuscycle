import { Bike, CircleParking, Info, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { callApi, useApi } from '../api.js'
import Badge, { DemandBadge } from '../components/Badge.jsx'
import Status from '../components/Status.jsx'
import './RideDesk.css'

export const page = { path: '/rides', label: 'Ride desk', icon: Bike, order: 2 }

const STEPS = ['reserved', 'active', 'returned']
const STEP_NAMES = { reserved: 'Reserved', active: 'Riding', returned: 'Returned' }

// The browser remembers only the ride number, so a refresh does not lose the ride.
const memory = {
  read: () => { try { return localStorage.getItem('ride') } catch { return null } },
  write: (id) => { try { id ? localStorage.setItem('ride', id) : localStorage.removeItem('ride') } catch { /* storage is blocked */ } },
}

const timer = (seconds) => {
  const pad = (n) => String(Math.floor(n)).padStart(2, '0')
  return `${seconds >= 3600 ? `${pad(seconds / 3600)}:` : ''}${pad((seconds % 3600) / 60)}:${pad(seconds % 60)}`
}

/** Counts up from the time that the server reported. */
function useSeconds(ride) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  if (!ride) return 0
  if (ride.status === 'returned') return ride.seconds
  return ride.seconds + Math.max(0, Math.floor((now - ride.receivedAt) / 1000))
}

function Tracker({ ride, stations, busy, act, close }) {
  const [destination, setDestination] = useState('')
  const seconds = useSeconds(ride)

  if (!ride) {
    return (
      <section className="tracker idle">
        <Bike size={44} aria-hidden="true" />
        <h2>No active ride</h2>
        <p>Reserve a bike at any station. Your ride and its timer will appear here.</p>
      </section>
    )
  }
  const step = STEPS.indexOf(ride.status)
  const left = Math.max(0, ride.hold_seconds - seconds)
  return (
    <section className="tracker" aria-label="Your ride">
      <div className="row">
        <h2>Bike {ride.bike}</h2>
        <Badge tone={ride.status === 'reserved' ? 'info' : 'good'}>{STEP_NAMES[ride.status]}</Badge>
      </div>
      <p className="timer" role="timer">{timer(ride.status === 'reserved' ? left : seconds)}</p>
      <p>
        {ride.status === 'reserved' && `Held for you at ${ride.origin}. Start before the time runs out.`}
        {ride.status === 'active' && `Riding since you left ${ride.origin}.`}
        {ride.status === 'returned' && `From ${ride.origin} to ${ride.destination ?? ride.origin}.`}
      </p>
      <ol className="steps">
        {STEPS.map((name, index) => (
          <li key={name} className={index <= step ? 'done' : ''} aria-current={index === step ? 'step' : undefined}>{STEP_NAMES[name]}</li>
        ))}
      </ol>
      {ride.status === 'reserved' && (
        <div className="actions">
          <button type="button" disabled={busy} onClick={() => act('start')}>Start ride</button>
          <button type="button" className="ghost" disabled={busy} onClick={() => act('cancel')}>Cancel reservation</button>
        </div>
      )}
      {ride.status === 'active' && (
        <form className="actions" onSubmit={(event) => { event.preventDefault(); act('return', { station: destination }) }}>
          <label>
            Return to
            <select required value={destination} onChange={(event) => setDestination(event.target.value)}>
              <option value="">Choose a station</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id} disabled={s.bikes >= s.docks}>{s.name} ({s.docks - s.bikes} free docks)</option>
              ))}
            </select>
          </label>
          <button disabled={busy}>Return bike</button>
        </form>
      )}
      {ride.status === 'returned' && <div className="actions"><button type="button" onClick={close}>Close</button></div>}
    </section>
  )
}

function Station({ station, disabled, reserve }) {
  const { id, name, bikes, docks } = station
  return (
    <article className="station">
      <div className="row">
        <h3><MapPin size={18} aria-hidden="true" /> {name}</h3>
        {bikes === 0 ? <Badge tone="quiet">Empty</Badge> : bikes <= 2 ? <Badge tone="busy">Few left</Badge> : <Badge tone="good">Available</Badge>}
      </div>
      <div className="docks" aria-hidden="true">
        {Array.from({ length: docks }, (_, index) => <i key={index} className={index < bikes ? 'full' : ''} />)}
      </div>
      <div className="row">
        <span><strong>{bikes}</strong> bikes, {docks - bikes} free docks</span>
        <button type="button" className="quiet" disabled={disabled || bikes === 0} onClick={() => reserve(id)}>
          Reserve<span className="hidden"> at {name}</span>
        </button>
      </div>
    </article>
  )
}

export default function RideDesk() {
  const stations = useApi('/stations')
  const hours = useApi('/trends/hourly')
  const [ride, setRide] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const hour = new Date().getHours()
  const riding = ride && ride.status !== 'returned'

  const accept = (reply) => {
    const keep = reply.status !== 'cancelled'
    setRide(keep ? { ...reply, receivedAt: Date.now() } : null)
    memory.write(keep && reply.status !== 'returned' ? reply.id : null)
  }

  // Continue a ride after the page was refreshed.
  useEffect(() => {
    const id = memory.read()
    if (id) callApi(`/rides/${id}`).then(accept).catch(() => memory.write(null))
  }, [])

  const send = async (path, body = {}) => {
    setBusy(true)
    setError(null)
    try {
      accept(await callApi(path, { body }))
    } catch (problem) {
      setError(problem.message)
    }
    setBusy(false)
    stations.retry() // Show the new number of bikes
  }

  return (
    <>
      <div className="intro">
        <h1>Reserve a bike and track the ride</h1>
        <p className="demo"><Info size={18} aria-hidden="true" /> Demo fleet. These stations and bikes are examples and are not part of the Kaggle dataset.</p>
      </div>
      <div className="desk">
        <div className="desk-main">
          {error && <p className="problem" role="alert">{error}</p>}
          <Status request={stations} height={420}>
            {(rows) => (
              <>
                <div className="totals">
                  <p><Bike size={22} aria-hidden="true" /> <strong>{rows.reduce((sum, s) => sum + s.bikes, 0)}</strong> bikes available</p>
                  <p><CircleParking size={22} aria-hidden="true" /> <strong>{rows.reduce((sum, s) => sum + s.docks - s.bikes, 0)}</strong> free docks</p>
                </div>
                <div className="stations">
                  {rows.map((station) => <Station key={station.id} station={station} disabled={busy || riding} reserve={(id) => send('/rides', { station: id })} />)}
                </div>
              </>
            )}
          </Status>
        </div>
        <aside>
          <Tracker ride={ride} stations={stations.data ?? []} busy={busy} act={(action, body) => send(`/rides/${ride.id}/${action}`, body)} close={() => setRide(null)} />
          <section className="panel">
            <h2>Typical demand at {String(hour).padStart(2, '0')}:00</h2>
            <Status request={hours} height={70}>
              {(rows) => (
                <>
                  <p className="row"><span><strong className="figure">{Math.round(rows[hour].all)}</strong> rentals an hour</span><DemandBadge rentals={rows[hour].all} /></p>
                  <p className="note">The average for this hour in the Washington, D.C. dataset.</p>
                </>
              )}
            </Status>
          </section>
        </aside>
      </div>
    </>
  )
}

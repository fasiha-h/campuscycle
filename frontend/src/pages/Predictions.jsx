import { TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { callApi, useApi } from '../api.js'
import { DemandBadge } from '../components/Badge.jsx'
import { COLORS, axis, clock, grid, tooltip } from '../components/ChartCard.jsx'
import Status from '../components/Status.jsx'
import { WEATHER } from '../filters.jsx'
import './Predictions.css'

export const page = { path: '/predictions', label: 'Predictions', icon: TrendingUp, order: 6 }

const START = { day: '2012-06-13', hour: 17, weather: 1, temp: 26, humidity: 50, windspeed: 10, holiday: false }
const legend = (name) => <span style={{ color: COLORS.ink }}>{name}</span>

function ScenarioForm({ name, value, onChange, showHour }) {
  const change = (field, convert = Number) => (event) => onChange({ ...value, [field]: convert(event.target.value) })
  const slider = (field, label, unit, min, max) => (
    <label>
      <span>{label}: <strong>{value[field]}{unit}</strong></span>
      <input type="range" min={min} max={max} value={value[field]} onChange={change(field)} />
    </label>
  )
  return (
    <fieldset>
      <legend>{name}</legend>
      <label>
        Date
        <input type="date" required min="2011-01-01" max="2012-12-31" value={value.day} onChange={change('day', String)} />
      </label>
      {showHour && slider('hour', 'Hour', ':00', 0, 23)}
      <label>
        Weather
        <select value={value.weather} onChange={change('weather')}>
          {Object.entries(WEATHER).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      {slider('temp', 'Temperature', ' °C', 0, 41)}
      {slider('humidity', 'Humidity', '%', 10, 100)}
      {slider('windspeed', 'Wind speed', '', 0, 57)}
      <label className="check">
        <input type="checkbox" checked={value.holiday} onChange={(event) => onChange({ ...value, holiday: event.target.checked })} />
        Public holiday
      </label>
    </fieldset>
  )
}

/** Sends a form to the API and keeps the result, error and waiting state. */
function useSubmit(path) {
  const [state, setState] = useState({ result: null, error: null, busy: false })
  const submit = async (event, body) => {
    event.preventDefault()
    setState((old) => ({ ...old, error: null, busy: true }))
    try {
      setState({ result: await callApi(path, { body }), error: null, busy: false })
    } catch (error) {
      setState({ result: null, error: error.message, busy: false })
    }
  }
  return { ...state, submit }
}

function Predictor() {
  const [scenario, setScenario] = useState(START)
  const { result, error, busy, submit } = useSubmit('/predict')
  return (
    <section className="panel">
      <h2>Estimate one hour</h2>
      <form className="workspace" onSubmit={(event) => submit(event, scenario)}>
        <div className="stack">
          <ScenarioForm name="Conditions" value={scenario} onChange={setScenario} showHour />
          <button disabled={busy}>{busy ? 'Estimating…' : 'Estimate demand'}</button>
        </div>
        <div className="result" aria-live="polite">
          {error && <p role="alert">{error}</p>}
          {!result && !error && <TrendingUp size={40} aria-hidden="true" />}
          {!result && !error && <p>Set the conditions, then choose Estimate demand.</p>}
          {result && (
            <>
              <div className="big">{result.prediction} <span>rentals</span></div>
              <div><DemandBadge rentals={result.prediction} /></div>
              <p>Typical range {result.low} to {result.high}, using the model's average error.</p>
              <p>{result.day_type}. The past average for this hour is {Math.round(result.past_average)}.</p>
              <p className="note">{result.note}</p>
            </>
          )}
        </div>
      </form>
    </section>
  )
}

function Simulator() {
  const [a, setA] = useState(START)
  const [b, setB] = useState({ ...START, weather: 3, temp: 18, humidity: 85 })
  const { result, error, busy, submit } = useSubmit('/simulate')
  const change = result?.change_percent
  return (
    <section className="panel">
      <h2>Compare two scenarios over a full day</h2>
      <p className="note">The same weather is used for all 24 hours, so this shows the effect of a condition and does not replace a forecast.</p>
      <form className="stack" onSubmit={(event) => submit(event, { a, b })}>
        <div className="pair">
          <ScenarioForm name="Scenario A" value={a} onChange={setA} />
          <ScenarioForm name="Scenario B" value={b} onChange={setB} />
        </div>
        <button disabled={busy}>{busy ? 'Comparing…' : 'Compare scenarios'}</button>
      </form>
      <div aria-live="polite">
        {error && <p role="alert">{error}</p>}
        {result && (
          <p className="verdict">
            Scenario A: {result.total_a.toLocaleString()} rentals. Scenario B: {result.total_b.toLocaleString()} rentals
            {change == null ? '.' : change === 0 ? ', the same.' : `, ${Math.abs(change)}% ${change < 0 ? 'fewer' : 'more'}.`}
          </p>
        )}
      </div>
      {result && (
        <ResponsiveContainer width="100%" height={310}>
          <LineChart data={result.hours} margin={{ top: 8, right: 16, left: -8 }}>
            <CartesianGrid {...grid} />
            <XAxis dataKey="hour" tickFormatter={clock} interval={2} {...axis} />
            <YAxis {...axis} />
            <Tooltip {...tooltip} labelFormatter={clock} />
            <Legend itemSorter={null} formatter={legend} />
            <Line name="Scenario A" dataKey="a" stroke={COLORS.blue} strokeWidth={2.5} dot={false} />
            <Line name="Scenario B" dataKey="b" stroke={COLORS.orange} strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </section>
  )
}

function ModelQuality() {
  const request = useApi('/model/metrics')
  return (
    <section className="panel">
      <h2>How far can you trust it?</h2>
      <Status request={request}>
        {(m) => (
          <div className="quality">
            <div className="stack">
              <div className="scroll">
                <table>
                  <thead><tr><th>Scored on unseen days</th><th>MAE</th><th>RMSE</th><th>R²</th></tr></thead>
                  <tbody>
                    <tr><td>{m.model}</td><td>{m.test.mae}</td><td>{m.test.rmse}</td><td>{m.test.r2}</td></tr>
                    <tr><td>Baseline (past average)</td><td>{m.baseline.mae}</td><td>{m.baseline.rmse}</td><td>{m.baseline.r2}</td></tr>
                  </tbody>
                </table>
              </div>
              <p>The model learned from {m.train_period[0]} to {m.train_period[1]} and was tested on {m.test_period[0]} to {m.test_period[1]}. For MAE and RMSE, lower is better.</p>
              <p>On average it is wrong by about {Math.round(m.test.mae)} rentals an hour. A straight-line model adds each effect separately, so it misses some of the highest peaks and cannot know about events or broken bikes.</p>
            </div>
            <ResponsiveContainer width="100%" height={290}>
              <LineChart data={m.by_hour} margin={{ top: 8, right: 16, left: -8 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="hour" tickFormatter={clock} interval={3} {...axis} />
                <YAxis {...axis} />
                <Tooltip {...tooltip} labelFormatter={clock} />
                <Legend itemSorter={null} formatter={legend} />
                <Line name="Actual average" dataKey="actual" stroke={COLORS.blue} strokeWidth={2.5} dot={false} />
                <Line name="Predicted average" dataKey="predicted" stroke={COLORS.orange} strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Status>
    </section>
  )
}

export default function Predictions() {
  return (
    <>
      <div className="intro">
        <h1>Estimate demand for a date and its weather</h1>
        <p>These are model estimates based on 2011 and 2012, not a live forecast.</p>
      </div>
      <Predictor />
      <Simulator />
      <ModelQuality />
    </>
  )
}

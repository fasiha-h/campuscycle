import { CloudSun } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartCard, { COLORS, axis, grid, tooltip } from '../components/ChartCard.jsx'
import { FilterBar } from '../filters.jsx'

export const page = { path: '/weather', label: 'Weather', icon: CloudSun, order: 5 }

const FEATURE_NAMES = { temp: 'Temperature', atemp: 'Feels like', humidity: 'Humidity', windspeed: 'Wind speed' }

/** The same simple bar chart is used for every weather reading. */
function AverageBars({ rows, field }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={rows} margin={{ top: 22, right: 12, left: -8 }} barCategoryGap="22%">
        <CartesianGrid {...grid} />
        <XAxis dataKey={field} interval={rows.length <= 4 ? 0 : 'preserveEnd'} tickFormatter={(name) => name.replace(' or snow', '')} {...axis} />
        <YAxis {...axis} />
        <Tooltip {...tooltip} />
        <Bar name="Average rentals per hour" dataKey="average" fill={COLORS.berry} radius={[12, 12, 0, 0]} maxBarSize={64}>
          {rows.length <= 4 && <LabelList dataKey="average" position="top" fill={COLORS.ink} formatter={Math.round} />}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

const columnsFor = (field, name) => ({ [field]: name, average: 'Average rentals per hour', hours: 'Hours in the data' })

export default function WeatherImpact() {
  return (
    <>
      <div className="intro">
        <h1>How weather changes demand</h1>
        <p>These charts show patterns that occur together. They do not prove that weather alone is the cause.</p>
      </div>
      <section className="panel"><FilterBar /></section>
      <div className="grid">
        <ChartCard title="Clear hours are the busiest" note="The rain bars include snow. Heavy rain or snow has only one hour in the data, so its bar tells us nothing reliable." path="/weather/conditions" columns={columnsFor('condition', 'Weather')}>
          {(rows) => <AverageBars rows={rows} field="condition" />}
        </ChartCard>
        <ChartCard title="Demand is lowest from January to March" note="The dataset calls these months spring. Fall means July to September." path="/weather/seasons" columns={columnsFor('season', 'Season')}>
          {(rows) => <AverageBars rows={rows} field="season" />}
        </ChartCard>
        <ChartCard title="Warmer hours bring more riders" note="The rise stops at about 30 °C. Bands with fewer than 20 hours are hidden." path="/weather/temperature" columns={columnsFor('band', 'Temperature')}>
          {(rows) => <AverageBars rows={rows} field="band" />}
        </ChartCard>
        <ChartCard title="Humid hours are quieter" note="Part of this comes from the time of day: humidity is high at night, when few people ride." path="/weather/humidity" columns={columnsFor('band', 'Humidity')}>
          {(rows) => <AverageBars rows={rows} field="band" />}
        </ChartCard>
        <ChartCard title="Wind matters less" note="A reading of zero may mean calm air or a sensor that did not record the wind." path="/weather/wind" columns={columnsFor('band', 'Wind speed')}>
          {(rows) => <AverageBars rows={rows} field="band" />}
        </ChartCard>
        <ChartCard title="Temperature has the strongest link with rentals" note="Correlation runs from -1 to 1. Zero means no straight-line link." path="/weather/correlation" columns={{ feature: 'Reading', correlation: 'Correlation with rentals' }}>
          {(rows) => (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={rows.map((row) => ({ ...row, feature: FEATURE_NAMES[row.feature] }))} layout="vertical" margin={{ left: 22, right: 40 }} barCategoryGap="34%">
                <XAxis type="number" domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} {...axis} />
                <YAxis type="category" dataKey="feature" width={92} {...axis} axisLine={false} />
                <Tooltip {...tooltip} />
                <ReferenceLine x={0} stroke={COLORS.line} />
                <Bar name="Correlation" dataKey="correlation" fill={COLORS.berry}>
                  <LabelList dataKey="correlation" position="right" fill={COLORS.ink} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </>
  )
}

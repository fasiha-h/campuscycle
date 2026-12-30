import { ChartLine } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartCard, { COLORS, axis, clock, grid, tooltip } from '../components/ChartCard.jsx'
import Heatmap from '../components/Heatmap.jsx'
import { FilterBar } from '../filters.jsx'

export const page = { path: '/time', label: 'Time patterns', icon: ChartLine, order: 4 }

export default function TimePatterns() {
  return (
    <>
      <div className="intro">
        <h1>Demand by hour, day and month</h1>
        <p>All values are average rentals per hour.</p>
      </div>
      <section className="panel"><FilterBar /></section>
      <div className="grid">
        <ChartCard
          wide
          title="Working days have two rush hours, days off have one long afternoon"
          note="Averages for the whole day look almost equal. The hourly shape is where the two kinds of day differ."
          path="/trends/hourly"
          columns={{ hour: 'Hour', working: 'Working days', non_working: 'Weekends and holidays', all: 'All days' }}
        >
          {(rows) => (
            <ResponsiveContainer width="100%" height={330}>
              <LineChart data={rows} margin={{ top: 8, right: 16, left: -8 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="hour" tickFormatter={clock} interval={2} {...axis} />
                <YAxis {...axis} />
                <Tooltip {...tooltip} labelFormatter={clock} />
                <Legend itemSorter={null} formatter={(name) => <span style={{ color: COLORS.ink }}>{name}</span>} />
                <Line name="Working days" dataKey="working" stroke={COLORS.blue} strokeWidth={2.5} dot={false} />
                <Line name="Weekends and holidays" dataKey="non_working" stroke={COLORS.orange} strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          wide
          title="The busiest hours of the week"
          note="On working days the dark squares line up at commuting times. On Saturday and Sunday they move to the afternoon."
          path="/trends/heatmap"
          columns={{ weekday: 'Day', hour: 'Hour', average: 'Average rentals' }}
        >
          {(rows) => <Heatmap rows={rows} />}
        </ChartCard>

        <ChartCard
          title="Demand grew from 2011 to 2012"
          note="Demand drops each winter, but 2012 stays above the same months of 2011."
          path="/trends/monthly"
          columns={{ month: 'Month', average: 'Average per hour', total: 'Rentals in days 1 to 19' }}
        >
          {(rows) => (
            <ResponsiveContainer width="100%" height={290}>
              <LineChart data={rows} margin={{ top: 8, right: 16, left: -8 }}>
                <CartesianGrid {...grid} />
                <XAxis dataKey="month" minTickGap={28} {...axis} />
                <YAxis {...axis} />
                <Tooltip {...tooltip} />
                <Line name="Average per hour" dataKey="average" stroke={COLORS.blue} strokeWidth={2.5} dot={rows.length < 3} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard
          title="Casual riders prefer the weekend"
          note="Registered riders use the service more from Monday to Friday, which fits commuting."
          path="/trends/weekday"
          columns={{ weekday: 'Day', registered: 'Registered', casual: 'Casual', average: 'All riders' }}
        >
          {(rows) => (
            <ResponsiveContainer width="100%" height={290}>
              <BarChart data={rows} margin={{ top: 8, right: 16, left: -8 }} barCategoryGap="28%">
                <CartesianGrid {...grid} />
                <XAxis dataKey="weekday" {...axis} />
                <YAxis {...axis} />
                <Tooltip {...tooltip} />
                <Legend itemSorter={null} formatter={(name) => <span style={{ color: COLORS.ink }}>{name}</span>} />
                <Bar name="Registered" dataKey="registered" stackId="riders" fill={COLORS.blue} stroke="#fff" />
                <Bar name="Casual" dataKey="casual" stackId="riders" fill={COLORS.orange} stroke="#fff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </>
  )
}

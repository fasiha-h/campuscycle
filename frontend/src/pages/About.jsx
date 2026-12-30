import { Info } from 'lucide-react'
export const page = { path: '/about', label: 'About', icon: Info, order: 8 }

const STEPS = [
  ['Data', "Kaggle's Bike Sharing Demand training file: 10,886 hourly records with no missing values or duplicates. It covers days 1 to 19 of each month."],
  ['Cleaning', 'We repaired 22 humidity readings of 0% and 24 feels-like temperatures from one faulty day. High rental counts were kept because they are real peaks.'],
  ['Features', 'We added the year, month, hour and weekday. The model joins the hour with the day type, because 08:00 on Monday and 08:00 on Sunday are very different.'],
  ['Model', 'Linear Regression, compared with the past average for the same hour and day type. It learned from earlier dates and was tested on later ones.'],
  ['Assistant', 'LangChain splits our documents into short passages and FAISS finds the closest ones. Exact figures are calculated with Pandas instead.'],
  ['Ride desk', 'A working demo of reserving, riding and returning a bike. Its stations are examples and never affect the analysis.'],
]
const LIMITS = [
  'The data describes one city in 2011 and 2012. Other places and years may behave differently.',
  'Casual and registered counts are not used for predictions, because they add up to the answer.',
  'The model does not know about events, prices, station capacity or broken bikes.',
  'Patterns between weather and rentals do not prove cause and effect.',
]

export default function About() {
  return (
    <>
      <div className="intro">
        <h1>How CampusCycle works</h1>
        <p>CampusCycle helps bike-share operators understand when people ride, and how weather is linked to demand.</p>
      </div>
      <section className="panel">
        <h2>From raw data to answers</h2>
        <table>
          <tbody>
            {STEPS.map(([name, text]) => (
              <tr key={name}><th scope="row">{name}</th><td style={{ whiteSpace: 'normal' }}>{text}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel">
        <h2>Limitations</h2>
        <ul style={{ margin: 0, paddingLeft: 20 }}>{LIMITS.map((text) => <li key={text}>{text}</li>)}</ul>
      </section>
      <section className="panel">
        <h2>Source and team</h2>
        <p>Dataset: <a href="https://www.kaggle.com/c/bike-sharing-demand" target="_blank" rel="noreferrer">Bike Sharing Demand on Kaggle</a>.</p>
        <p>Built by Fasiha and Ayesha for Introduction to Data Science.</p>
      </section>
    </>
  )
}

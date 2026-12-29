import { CloudOff } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Shows a placeholder while loading, a message after an error, and otherwise
 *  the content. `height` keeps the page from jumping when data arrives. */
export default function Status({ request, height = 220, children }) {
  const { data, error, loading, retry } = request
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    if (!loading) return setSlow(false)
    const timer = setTimeout(() => setSlow(true), 4000)
    return () => clearTimeout(timer)
  }, [loading])

  if (error) {
    return (
      <div className="empty" role="alert">
        <CloudOff size={34} aria-hidden="true" />
        <p>{error}</p>
        <button type="button" onClick={retry}>Try again</button>
      </div>
    )
  }
  if (!data) {
    return (
      <div className="skeleton" style={{ height }} role="status">
        <span>{slow ? 'The free server is waking up. This can take about a minute.' : 'Loading'}</span>
      </div>
    )
  }
  return <div className={loading ? 'loaded updating' : 'loaded'}>{children(data)}</div>
}

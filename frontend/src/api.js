import { useCallback, useEffect, useState } from 'react'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')

/** Call the FastAPI backend and return its JSON, or throw a readable error. */
export async function callApi(path, { params = {}, body, signal } = {}) {
  const filled = Object.entries(params).filter(([, value]) => value !== '' && value != null)
  const query = new URLSearchParams(filled).toString()
  let response
  try {
    response = await fetch(`${API_URL}${path}${query ? `?${query}` : ''}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('The data service cannot be reached. Check that the backend is running, then try again.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = data?.detail
    throw new Error(typeof detail === 'string' ? detail : 'Some values are outside the allowed range. Check them and try again.')
  }
  return data
}

/** Load data for a page, and load it again whenever the filters change. */
export function useApi(path, params) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [attempt, setAttempt] = useState(0)
  const key = JSON.stringify(params ?? {})

  useEffect(() => {
    const controller = new AbortController() // Cancels a request that is out of date
    setState((old) => ({ ...old, loading: true, error: null }))
    callApi(path, { params: JSON.parse(key), signal: controller.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ data: null, error: error.message, loading: false })
      })
    return () => controller.abort()
  }, [path, key, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { ...state, retry }
}

import { useEffect } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useApi } from './api.js'
import Badge from './components/Badge.jsx'
import { FilterProvider } from './filters.jsx'

// Every file in src/pages is added to the menu automatically. Each page exports
// `page` with its address, menu label, icon and position, so two people can add
// pages without both editing this file. TypeScript pages (.tsx) work too.
const modules = import.meta.glob('./pages/*.{jsx,tsx}', { eager: true })
const pages = Object.values(modules)
  .map((module) => ({ ...module.page, Component: module.default }))
  .sort((a, b) => a.order - b.order)

function ServiceStatus() {
  const { data, error } = useApi('/health')
  if (error) return <Badge tone="busy">Data offline</Badge>
  return data ? <Badge tone="good">Data online</Badge> : <Badge tone="info">Connecting</Badge>
}

function NoPage() {
  return (
    <section className="panel">
      <h1>Page not found</h1>
      <p>Choose a page from the menu.</p>
    </section>
  )
}

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0) // Each page opens at its top
    // On phones, slide the menu so that the current page is visible.
    document.querySelector('.sign nav a.active')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [pathname])

  return (
    <FilterProvider>
      <div className="layout">
        <header className="sign">
          <div className="sign-inner">
            <NavLink to="/" className="brand">
              <img src="/wheel.svg" alt="" width="36" height="36" />
              CampusCycle
            </NavLink>
            <nav aria-label="Main">
              {pages.map(({ path, label, icon: Icon }) => (
                <NavLink key={path} to={path} end>
                  <Icon size={20} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </nav>
            <ServiceStatus />
          </div>
        </header>
        <div className="content">
          <main>
            <Routes>
              {pages.map(({ path, Component }) => (
                <Route key={path} path={path} element={<Component />} />
              ))}
              <Route path="*" element={<NoPage />} />
            </Routes>
          </main>
          <footer>
            Capital Bikeshare data for Washington, D.C., 2011 to 2012, from Kaggle. A student project by Fasiha and Ayesha.
          </footer>
        </div>
      </div>
    </FilterProvider>
  )
}

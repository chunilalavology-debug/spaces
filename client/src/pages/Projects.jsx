import { useEffect, useState } from 'react'
import PageHero from '../components/PageHero.jsx'
import { mapPublicProjects } from '../lib/projects.js'
import { Link, useRouter } from '../lib/router.jsx'
import { ArrowIcon } from '../components/Icons.jsx'
import useReveal from '../hooks/useReveal.js'

const FILTERS = [
  { id: 'all', label: 'All projects' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'launching', label: 'Launching soon' },
  { id: 'completed', label: 'Completed' }
]

export default function Projects() {
  const { path } = useRouter()
  const [filter, setFilter] = useState('all')
  const [cmsProjects, setCmsProjects] = useState(() => {
    try {
      const cached = localStorage.getItem('46spaces_public_projects')
        || sessionStorage.getItem('46spaces_public_projects')
      return cached ? mapPublicProjects(JSON.parse(cached)) : []
    } catch {
      return []
    }
  })
  const [hasCachedProjects] = useState(() => {
    try {
      return Boolean(
        localStorage.getItem('46spaces_public_projects')
        || sessionStorage.getItem('46spaces_public_projects')
      )
    } catch {
      return false
    }
  })
  const [loading, setLoading] = useState(() => !hasCachedProjects)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadProjects() {
      // Keep cached projects visible. Only show the loading state on a
      // genuinely empty first visit; refresh silently in the background.
      if (!hasCachedProjects) setLoading(true)
      setLoadError('')

      try {
        // The API sends public cache headers, so the browser can reuse
        // the response instead of forcing a fresh request on every visit.
        const response = await fetch('/api/projects', {
          signal: controller.signal
        })

        if (!response.ok) {
          throw new Error('Projects could not be loaded. Please try again later.')
        }

        const rows = await response.json()
        const safeRows = Array.isArray(rows) ? rows : []
        setCmsProjects(mapPublicProjects(safeRows))
        try {
          const serialized = JSON.stringify(safeRows)
          localStorage.setItem('46spaces_public_projects', serialized)
          sessionStorage.setItem('46spaces_public_projects', serialized)
        } catch { /* Storage is optional. */ }
      } catch (error) {
        if (error.name !== 'AbortError' && !hasCachedProjects) {
          setLoadError(error.message || 'Projects could not be loaded.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadProjects()

    return () => controller.abort()
  }, [])

  useReveal(path)

  const visibleProjects = cmsProjects.filter(
    (project) => filter === 'all' || project.status === filter
  )

  return (
    <main>
      <PageHero
        eyebrow="Projects — 02"
        title="Where things stand, right now."
        lede="Selected land and living opportunities. Status labels and descriptions below are dummy placeholders — replace them with live project details when you have them."
      />

      <section className="section projects-section">
        <div className="container">
          <div className="section-topline reveal">
            <div>
              <h2 className="section-heading">A considered shortlist.</h2>
            </div>

            <div
              className="project-filters"
              role="group"
              aria-label="Filter projects"
            >
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  className={`filter-btn ${
                    filter === item.id ? 'is-active' : ''
                  }`}
                  type="button"
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="projects-loading" role="status" aria-live="polite">
              Loading projects...
            </p>
          ) : loadError ? (
            <p className="projects-error" role="alert">
              {loadError}
            </p>
          ) : visibleProjects.length ? (
            <div className="projects-grid">
              {visibleProjects.map((project) => (
                <Link
                  className="project-card reveal"
                  to={`/projects/${project.slug}`}
                  key={project.slug}
                >
                  <div className="media project-image">
                    <img
                      src={project.image}
                      alt={project.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>

                  <div className="project-meta">
                    <div>
                      <h3 className="project-title">{project.title}</h3>
                      <p className="project-location">{project.location}</p>
                    </div>

                    <span className="project-status">{project.label}</span>

                    <span className="project-arrow" aria-hidden="true">
                      <ArrowIcon />
                    </span>
                    {project.summary ? (
                      <p className="project-card-summary">{project.summary}</p>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="projects-empty" role="status">
              No projects found in this category.
            </p>
          )}

          <div className="mt-10 reveal">
            <Link className="button" to="/contact">
              Discuss a project
              <span className="button-arrow" aria-hidden="true">
                <ArrowIcon />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}

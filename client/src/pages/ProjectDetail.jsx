
import { useEffect, useState } from 'react'
import ContactSection from '../components/ContactSection.jsx'
import { ArrowIcon } from '../components/Icons.jsx'
import { mapPublicProject } from '../lib/projects.js'
import { useRouter } from '../lib/router.jsx'

function projectImages(project) {
  const gallery = Array.isArray(project.gallery) ? project.gallery : []
  const cover = project.image || project.coverImage
  return [...new Set([cover, ...gallery].filter(Boolean))]
}

function websiteHref(value) {
  const website = String(value || '').trim()
  if (!website) return ''
  return /^https?:\/\//i.test(website) ? website : `https://${website}`
}

export default function ProjectDetail() {
  const { path, navigate } = useRouter()
  const slug = path.split('/')[2]

  const [cmsProjects, setCmsProjects] = useState(null)
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [siteSettings, setSiteSettings] = useState({})

  useEffect(() => {
    let isMounted = true

    fetch('/api/projects', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : []))
      .then((rows) => {
        if (isMounted) {
          setCmsProjects(Array.isArray(rows) ? rows : [])
        }
      })
      .catch(() => {
        if (isMounted) {
          setCmsProjects([])
        }
      })
      .finally(() => {
        if (isMounted) setProjectsLoading(false)
      })

    fetch('/api/settings', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (isMounted && data) setSiteSettings(data)
      })
      .catch(() => {})

    return () => {
      isMounted = false
    }
  }, [])

  const cmsProject = Array.isArray(cmsProjects)
    ? cmsProjects.find((item) => item.slug === slug)
    : null

  const project = mapPublicProject(cmsProject)

  useEffect(() => {
    if (!project) {
      document.title = 'Project Not Found | 46Spaces'
      return
    }

    document.title = `${project.title} | 46Spaces`

    let meta = document.querySelector('meta[name="description"]')

    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }

    meta.content = project.summary || project.description || ''
  }, [project])

  if (projectsLoading || cmsProjects === null) {
    return (
      <main className="project-detail">
        <section className="section project-detail-main">
          <div className="container">
            <p className="body-copy">Loading project…</p>
          </div>
        </section>
      </main>
    )
  }

  if (!project) {
    return (
      <main className="blog-not-found">
        <p className="eyebrow">404 — PROJECT NOT FOUND</p>
        <h1>This project isn’t here.</h1>
        <button className="page-back" type="button" onClick={() => navigate('/#projects')}>
          Return to projects
        </button>
      </main>
    )
  }

  const summary = project.summary || ''
  const description = project.description || ''
  const images = projectImages(project)
  const website = websiteHref(project.websiteUrl)

  function goBack() {
    if (window.history.length > 1) {
      window.history.back()
      return
    }
    navigate('/#projects')
  }

  function showProjectContact() {
    const section = document.getElementById('project-contact')
    if (!section) return
    section.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <main className="project-detail">
      <section className="section project-detail-main">
        <div className="container">
          <button className="page-back" type="button" onClick={goBack}>
            ← Back
          </button>

          <header className="project-detail-header">
            <h1>{project.title}</h1>
            {project.location ? (
              <p className="project-detail-location">{project.location}</p>
            ) : null}
          </header>

          {images.length > 0 && (
            <div
              className={`project-gallery${
                images.length === 1 ? ' project-gallery--single' : ''
              }${
                project.status === 'completed' ? ' project-gallery--render' : ''
              }`}
              aria-label="Project images"
            >
              {images.map((src) => (
                <img key={src} src={src} alt={project.alt || project.title} />
              ))}
            </div>
          )}

          {summary ? <p className="project-detail-summary">{summary}</p> : null}
          {description && description !== summary ? (
            <p className="project-detail-description">{description}</p>
          ) : null}
          {website ? (
            <p className="project-detail-website">
              <a href={website} target="_blank" rel="noreferrer">
                {String(project.websiteUrl).replace(/^https?:\/\//i, '')}
              </a>
            </p>
          ) : null}

          <div className="project-detail-end">
            <button className="button" type="button" onClick={showProjectContact}>
              Enquire about this project
              <span className="button-arrow" aria-hidden="true">
                <ArrowIcon />
              </span>
            </button>
          </div>
        </div>
      </section>

      <ContactSection
        id="project-contact"
        siteSettings={siteSettings}
        formType="Project enquiry"
        heading="Let’s talk about this project."
        lede={`Have a question about ${project.title}, or want to explore it further? Tell us a little about it — the note will come through with this project attached.`}
        topicValue="Project enquiry"
        extras={
          <input type="hidden" name="project" value={project.title} />
        }
      />
    </main>
  )
}

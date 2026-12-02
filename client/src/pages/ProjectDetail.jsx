
import { useEffect, useState } from 'react'
import { useRouter } from '../lib/router.jsx'
import { PROJECTS } from './projectData.js'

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

    return () => {
      isMounted = false
    }
  }, [])

  const cmsProject = Array.isArray(cmsProjects)
    ? cmsProjects.find((item) => item.slug === slug)
    : null

  const project =
    cmsProjects === null
      ? PROJECTS.find((item) => item.slug === slug)
      : cmsProject
        ? {
            ...cmsProject,
            image: cmsProject.coverImage || cmsProject.image,
            alt: cmsProject.title,
            label:
              cmsProject.statusLabel ||
              cmsProject.status ||
              'Project',
          }
        : PROJECTS.find((item) => item.slug === slug)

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

  return (
    <main className="project-detail">
      <div className="project-detail-inner">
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
          <button className="page-back" type="button" onClick={() => navigate('/contact')}>
            Contact about this project
          </button>
        </div>
      </div>
    </main>
  )
}

export const PROJECT_STATUS_LABELS = {
  launching: 'Launching soon',
  ongoing: 'Ongoing',
  completed: 'Completed',
  draft: 'Draft'
}

export function mapPublicProject(project) {
  if (!project) return null

  return {
    ...project,
    image: project.coverImage || project.image || '',
    alt: project.alt || project.title,
    label:
      project.statusLabel ||
      PROJECT_STATUS_LABELS[project.status] ||
      project.status ||
      'Project'
  }
}

export function mapPublicProjects(rows) {
  return Array.isArray(rows) ? rows.map(mapPublicProject).filter(Boolean) : []
}

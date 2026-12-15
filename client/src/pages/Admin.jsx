import {
  UserRound,
  Eye,
  EyeOff,
  Mail,
  MailOpen,
  Phone,
  Pencil,
  Trash2,
  Reply,
  Inbox,
  Search,
  ArrowLeft,
  MapPin
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import FormBuilder from '../components/admin/FormBuilder'
import MenuEditor from '../components/admin/MenuEditor'
import '../admin.css'

const defaults = {
  siteName: '46Spaces',
  tagline: 'Land. Ideas. Possibility.',
  description: '',
  contactEmail: 'hello@46spaces.com',
  contactPhone: '',
  address: '',
  instagram: '',
  linkedin: '',
  facebook: '',
  blogSectionTitle: 'Notes & perspectives',
  blogSectionDescription: 'Ideas, insights and stories from 46Spaces.',
  postsPerPage: 6,
  showBlogSection: false,
  seoTitle: '46Spaces — Land. Ideas. Possibility.',
  seoDescription: '',
  seoKeywords: '',
  maintenanceMode: false
}

let sessionCsrf = ''
let sessionToken = ''

const CSRF_SKIP = ['/admin/login', '/admin/forgot-password', '/admin/reset-password']

function readCsrfCookie() {
  const match = document.cookie.match(/(?:^|;\s*)spaces_csrf=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : ''
}

function readStoredSessionToken() {
  try {
    return sessionStorage.getItem('spaces_admin_token') || ''
  } catch {
    return ''
  }
}

sessionToken = readStoredSessionToken()

function resolveCsrfToken() {
  return sessionCsrf || readCsrfCookie()
}

function storeCsrfToken(token) {
  if (token) sessionCsrf = token
}

function storeSessionToken(token) {
  sessionToken = token || ''
  try {
    if (token) sessionStorage.setItem('spaces_admin_token', token)
    else sessionStorage.removeItem('spaces_admin_token')
  } catch {
    // Ignore storage failures in private mode.
  }
}

async function api(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(method)
  const skipCsrf =
    options.skipCsrf ||
    CSRF_SKIP.some((path) => url === path || url.startsWith(`${path}?`))

  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers
  }

  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`
  }

  if (mutating && !skipCsrf) {
    const token = resolveCsrfToken()
    if (token) headers['x-csrf-token'] = token
  }

  const response = await fetch(`/api${url}`, {
    credentials: 'include',
    cache: 'no-store',
    ...options,
    headers
  })

  const data =
    response.status === 204
      ? {}
      : await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }

  return data
}

function RowActions({ onEdit, onDelete }) {
  return (
    <div className="admin-row-actions">
      {onEdit ? (
        <button
          type="button"
          className="admin-action-btn"
          onClick={onEdit}
        >
          <Pencil size={14} strokeWidth={2} />
          Edit
        </button>
      ) : null}
      {onDelete ? (
        <button
          type="button"
          className="admin-action-btn admin-action-btn--danger"
          onClick={onDelete}
        >
          <Trash2 size={14} strokeWidth={2} />
          Delete
        </button>
      ) : null}
    </div>
  )
}

async function refreshCsrf() {
  try {
    const data = await api('/admin/csrf', { skipCsrf: true })
    storeCsrfToken(data.csrfToken)
    return data.csrfToken
  } catch {
    return resolveCsrfToken()
  }
}

const defaultSmtp = {
  host: '',
  port: 587,
  username: '',
  passwordSet: false,
  encryption: 'tls',
  fromEmail: '',
  fromName: '',
  replyTo: '',
  notificationsEnabled: false
}

const GMAIL_SMTP = {
  host: 'smtp.gmail.com',
  port: 587,
  encryption: 'tls',
  fromName: '46Spaces'
}

const emptyProfile = {
  name: '',
  email: '',
  phone: '',
  additionalContact: '',
  avatar: '',
  username: ''
}

function isResetPasswordPath() {
  return window.location.pathname.replace(/\/+$/, '') === '/admin/reset-password'
}

function resetTokenFromUrl() {
  return new URLSearchParams(window.location.search).get('token') || ''
}

const dateLabel = value =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '—'

function inboxDate(value) {
  if (!value) return ''
  const date = new Date(value)
  const now = new Date()
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  }
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

function enquiryIsUnread(item) {
  return !item?.readAt
}

function enquirySnippet(item) {
  const text = String(item?.message || item?.topic || item?.type || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return '(No message)'
  return text.length > 92 ? `${text.slice(0, 92)}…` : text
}

function enquiryInitial(name) {
  const letter = String(name || '?').trim().charAt(0)
  return letter ? letter.toUpperCase() : '?'
}

function extraEnquiryFields(item) {
  if (!item?.fields || typeof item.fields !== 'object' || Array.isArray(item.fields)) {
    return []
  }

  return Object.entries(item.fields).filter(([key, value]) => {
    if (['name', 'email', 'phone', 'message', 'consent'].includes(key)) return false
    return value != null && String(value).trim() !== ''
  })
}

function normalizeEnquiryList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.enquiries)) return data.enquiries
  return []
}

function mergeEnquiryLists(current, incoming) {
  const currentById = new Map(
    (Array.isArray(current) ? current : []).map((item) => [item.id, item])
  )

  return incoming.map((item) => {
    const local = currentById.get(item.id)
    if (local?.readAt && !item.readAt) {
      return { ...item, readAt: local.readAt }
    }
    return item
  })
}

export default function Admin() {
  const [authenticated, setAuthenticated] = useState(false)
  const [checking, setChecking] = useState(true)

  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [authScreen, setAuthScreen] = useState(() =>
    isResetPasswordPath() ? 'reset' : 'login'
  )
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotNotice, setForgotNotice] = useState('')
  const [resetToken] = useState(() => resetTokenFromUrl())
  const [resetPassword, setResetPassword] = useState('')
  const [resetConfirm, setResetConfirm] = useState('')
  const [showResetPassword, setShowResetPassword] = useState(false)

  const [error, setError] = useState('')
  const [section, setSection] = useState('overview')
  const [loadWarnings, setLoadWarnings] = useState([])
  const [projectsLoaded, setProjectsLoaded] = useState(() => {
    try { return Boolean(sessionStorage.getItem('46spaces_admin_projects')) }
    catch { return false }
  })
  const [visitorPeriod, setVisitorPeriod] = useState('week')
  const [visitorStartDate, setVisitorStartDate] = useState('')
  const [visitorEndDate, setVisitorEndDate] = useState('')
  const [visitorAnalytics, setVisitorAnalytics] = useState(null)
  const [visitorAnalyticsLoading, setVisitorAnalyticsLoading] = useState(false)
  const [visitorAnalyticsError, setVisitorAnalyticsError] = useState('')

  const [enquiries, setEnquiries] = useState([])
  const [openEnquiryId, setOpenEnquiryId] = useState('')
  const [enquiryQuery, setEnquiryQuery] = useState('')
  const knownEnquiryIdsRef = useRef(new Set())
  const enquiryPollRef = useRef(false)
  const [settings, setSettings] = useState(defaults)

  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const projectsRequestRef = useRef(null)
  const [projects, setProjects] = useState(() => {
    try {
      const cached = sessionStorage.getItem('46spaces_admin_projects')
      return cached ? JSON.parse(cached) : []
    } catch { return [] }
  })
  const [projectEditor, setProjectEditor] = useState(null)
const [menus, setMenus] = useState({ header: [], footer: [] })
const [forms, setForms] = useState([])
const [selectedFormId, setSelectedFormId] = useState('')
  const [media, setMedia] = useState([])
  const [profile, setProfile] = useState(emptyProfile)
  const [profileMessage, setProfileMessage] = useState('')
  const [smtp, setSmtp] = useState(defaultSmtp)
  const [smtpPassword, setSmtpPassword] = useState('')
  const [smtpTestEmail, setSmtpTestEmail] = useState('')
  const [smtpMessage, setSmtpMessage] = useState('')
  const [emailTemplates, setEmailTemplates] = useState([])
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [templateMessage, setTemplateMessage] = useState('')

  function applySessionPayload(data) {
    storeCsrfToken(data?.csrfToken)
    if (data?.token) storeSessionToken(data.token)
    const nextProfile = {
      ...emptyProfile,
      ...(data?.profile || {})
    }
    if (data?.username) nextProfile.username = data.username
    setProfile(nextProfile)
    setLoginId(data?.username || nextProfile.username || '')
  }

  // Load dashboard data in the background after session verification.
  // The session payload is already available, so do not request it twice.
  async function loadData() {
    const labels = [
      'settings',
      'enquiries',
      'menus',
      'forms',
      'media',
      'smtp',
      'email-templates'
    ]

    const results = await Promise.allSettled([
      api('/admin/settings'),
      api('/admin/enquiries'),
      api('/menus'),
      api('/forms'),
      api('/admin/media'),
      api('/admin/smtp'),
      api('/admin/email-templates')
    ])

    const warnings = []
    const pick = (index, fallback) => {
      const result = results[index]
      if (result.status === 'fulfilled') return result.value
      warnings.push(`${labels[index]}: ${result.reason?.message || 'failed'}`)
      return fallback
    }

    const settingsData = pick(0, {})
    const enquiryData = pick(1, [])
    const menuData = pick(2, { header: [], footer: [] })
    const formData = pick(3, [])
    const mediaData = pick(4, [])
    const smtpData = pick(5, defaultSmtp)
    const templatesData = pick(6, [])

    const safeEnquiries = Array.isArray(enquiryData)
      ? enquiryData
      : Array.isArray(enquiryData?.enquiries)
        ? enquiryData.enquiries
        : []

    const safeSettings =
      settingsData &&
      typeof settingsData === 'object' &&
      !Array.isArray(settingsData)
        ? settingsData
        : {}

    setEnquiries(safeEnquiries)
    knownEnquiryIdsRef.current = new Set(
      safeEnquiries.map((item) => item.id).filter(Boolean)
    )
    setSettings({ ...defaults, ...safeSettings })
    setMenus({
      header: Array.isArray(menuData?.header) ? menuData.header : [],
      footer: Array.isArray(menuData?.footer) ? menuData.footer : []
    })

    const loadedForms = Array.isArray(formData)
      ? formData
      : Array.isArray(formData?.value)
        ? formData.value
        : []

    setForms(loadedForms)
    setSelectedFormId((current) => current || loadedForms[0]?.id || '')

    let nextMedia = Array.isArray(mediaData) ? mediaData : []
    if (!Array.isArray(nextMedia)) nextMedia = []
    setMedia(nextMedia)
    setSmtp({ ...defaultSmtp, ...(smtpData && typeof smtpData === 'object' ? smtpData : {}) })
    setSmtpPassword('')

    const templates = Array.isArray(templatesData) ? templatesData : []
    setEmailTemplates(templates)
    setSelectedTemplateId((current) => {
      if (current && templates.some((t) => t.id === current)) return current
      return templates[0]?.id || ''
    })

    setLoadWarnings(warnings)
  }

  async function loadProjects(force = false) {
    // Use the session cache immediately, then refresh once in the background.
    if (projectsLoaded && !force) return projectsRequestRef.current
    if (projectsRequestRef.current) return projectsRequestRef.current

    const request = (async () => {
      try {
        const data = await api('/admin/projects')
        const rows = Array.isArray(data)
          ? data
          : Array.isArray(data?.projects)
            ? data.projects
            : []
        setProjects(rows)
        setProjectsLoaded(true)
        try { sessionStorage.setItem('46spaces_admin_projects', JSON.stringify(rows)) } catch { /* Storage is optional. */ }
      } catch (e) {
        if (!projectsLoaded) setError(e.message || 'Projects could not be loaded.')
      } finally {
        projectsRequestRef.current = null
      }
    })()

    projectsRequestRef.current = request
    return request
  }

  // Verify the session first, then show the dashboard immediately.
  // Secondary dashboard requests continue in the background.
  useEffect(() => {
    let cancelled = false

    api('/admin/session')
      .then((data) => {
        if (cancelled) return

        applySessionPayload(data)
        setAuthenticated(true)
        setChecking(false)

        // Prefetch projects as soon as the admin session is verified, not
        // only after the user clicks the Projects navigation item.
        loadProjects(true)

        loadData().catch((e) => {
          if (!cancelled) setError(e.message || 'Dashboard data could not be loaded.')
        })
      })
      .catch(async () => {
        if (cancelled) return

        storeSessionToken('')
        if (!resolveCsrfToken()) await refreshCsrf().catch(() => {})
      })
      .finally(() => {
        if (!cancelled) setChecking(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (authenticated && section === 'projects') {
      loadProjects()
    }
  }, [authenticated, section])

  useEffect(() => {
    if (!authenticated || section !== 'overview') return undefined

    let cancelled = false
    const controller = new AbortController()

    async function loadVisitorAnalytics() {
      setVisitorAnalyticsLoading(true)
      setVisitorAnalyticsError('')

      const periodDays = { day: 1, week: 7, month: 30, year: 90 }
      let days = periodDays[visitorPeriod] || 30
      if (visitorPeriod === 'custom' && visitorStartDate && visitorEndDate) {
        const start = new Date(`${visitorStartDate}T00:00:00`)
        const end = new Date(`${visitorEndDate}T00:00:00`)
        days = Math.max(1, Math.min(90, Math.floor((end - start) / 86400000) + 1))
      }

      try {
        const result = await api(`/admin/analytics?days=${days}`, {
          signal: controller.signal
        })
        const series = Array.isArray(result?.visitors) ? result.visitors : []
        const today = new Date().toISOString().slice(0, 10)
        const totalVisitors = Number(result?.totalVisitors || 0)
        if (!cancelled) setVisitorAnalytics({
          totalVisitors,
          pageViews: totalVisitors,
          todayVisitors: Number(series.find((item) => item.date === today)?.visitors || 0),
          averagePerDay: Math.round(totalVisitors / days),
          series
        })
      } catch (e) {
        if (!cancelled && e.name !== 'AbortError') {
          setVisitorAnalytics(null)
          setVisitorAnalyticsError(
            e.message || 'Visitor analytics are not available yet.'
          )
        }
      } finally {
        if (!cancelled) setVisitorAnalyticsLoading(false)
      }
    }

    loadVisitorAnalytics()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [authenticated, section, visitorPeriod, visitorStartDate, visitorEndDate])

  async function refreshEnquiries() {
    if (enquiryPollRef.current) return
    enquiryPollRef.current = true

    try {
      const incoming = normalizeEnquiryList(await api('/admin/enquiries'))
      setEnquiries((current) => mergeEnquiryLists(current, incoming))

      const known = knownEnquiryIdsRef.current
      const isFirstSync = known.size === 0
      const newItems = incoming.filter((item) => item?.id && !known.has(item.id))
      knownEnquiryIdsRef.current = new Set(
        incoming.map((item) => item.id).filter(Boolean)
      )

      if (!isFirstSync && newItems.length) {
        const newest = newItems[0]
        setNotice(
          newItems.length === 1
            ? `New enquiry from ${newest.name || 'a visitor'}.`
            : `${newItems.length} new enquiries received.`
        )
      }
    } catch {
      // Keep the current inbox if a background refresh fails.
    } finally {
      enquiryPollRef.current = false
    }
  }

  useEffect(() => {
    if (!authenticated) return undefined

    let cancelled = false
    const tick = () => {
      if (!cancelled && document.visibilityState !== 'hidden') {
        refreshEnquiries()
      }
    }

    tick()
    const timer = window.setInterval(
      tick,
      section === 'enquiries' ? 4000 : 8000
    )

    const onVisible = () => {
      if (document.visibilityState === 'visible') tick()
    }

    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener('focus', onVisible)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [authenticated, section])

  // Admin login
  async function login(event) {
    event.preventDefault()
    setError('')

    try {
      const data = await api('/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          username: loginId.trim(),
          password,
          rememberMe
        })
      })

      applySessionPayload(data)
      setAuthenticated(true)
      setAuthScreen('login')
      loadData().catch((e) => setError(e.message))
    } catch (e) {
      setError(e.message)
    }
  }

  async function submitForgotPassword(event) {
    event.preventDefault()
    setError('')
    setForgotNotice('')

    try {
      const data = await api('/admin/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail })
      })
      setForgotNotice(
        data.message ||
          'If that email matches an admin account, a reset link has been sent.'
      )
    } catch (e) {
      setError(e.message)
    }
  }

  async function submitResetPassword(event) {
    event.preventDefault()
    setError('')

    if (resetPassword.length < 12) {
      setError('Choose a new password with at least 12 characters.')
      return
    }

    if (resetPassword !== resetConfirm) {
      setError('Passwords do not match.')
      return
    }

    if (!resetToken) {
      setError('Reset token is missing from the link. Request a new reset email.')
      return
    }

    try {
      const data = await api('/admin/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword: resetPassword })
      })
      setForgotNotice(data.message || 'Password updated. You can sign in now.')
      setResetPassword('')
      setResetConfirm('')
      setAuthScreen('login')
      if (window.history.replaceState) {
        window.history.replaceState({}, '', '/admin')
      }
    } catch (e) {
      setError(e.message)
    }
  }

  // Admin logout
  async function logout() {
    try {
      await api('/admin/logout', { method: 'POST' })
      sessionCsrf = ''
      storeSessionToken('')
      setAuthenticated(false)
      knownEnquiryIdsRef.current = new Set()
      setEnquiries([])
      setPassword('')
      setSection('overview')
      setProjectEditor(null)
      setNotice('')
    } catch (e) {
      setError(e.message)
    }
  }

  // Save website settings
  async function saveSettings(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      const saved = await api('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      })

      setSettings({
        ...defaults,
        ...(saved && typeof saved === 'object' ? saved : {})
      })

      setNotice('Settings updated successfully.')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  // Change admin password
  async function changePassword() {
    setSaving(true)
    setPasswordMessage('')
    setError('')

    try {
      const passwordData = await api('/admin/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      })
      applySessionPayload(passwordData)

      setCurrentPassword('')
      setNewPassword('')
      setPasswordMessage('Password updated successfully.')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }


  async function saveProject(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = {
        title: projectEditor.title,
        slug: projectEditor.slug,
        category: projectEditor.category,
        location: projectEditor.location,
        summary: projectEditor.summary,
        description: projectEditor.description,
        coverImage: projectEditor.coverImage,
        gallery: Array.isArray(projectEditor.gallery) ? projectEditor.gallery : [],
        websiteUrl: projectEditor.websiteUrl,
        status: projectEditor.status || 'launching',
        featured: Boolean(projectEditor.featured),
        statusLabel: projectEditor.statusLabel,
        sortOrder: Number(projectEditor.sortOrder || 0)
      }
      const saved = await api(
        projectEditor.id ? `/admin/projects/${projectEditor.id}` : '/admin/projects',
        {
          method: projectEditor.id ? 'PUT' : 'POST',
          body: JSON.stringify(payload)
        }
      )
      setProjectsLoaded(true)
      const nextProjects = projectEditor.id
        ? projects.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...projects]
      setProjects(nextProjects)
      try { sessionStorage.setItem('46spaces_admin_projects', JSON.stringify(nextProjects)) } catch { /* Storage is optional. */ }
      setProjectEditor(null)
      setNotice('Project saved. Refresh the website to see the update.')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }
  async function deleteProject(item) {
    if (!confirm(`Delete "${item.title}"?`)) return
    try {
      await api(`/admin/projects/${item.id}`, { method: 'DELETE' })
      setProjectsLoaded(true)
      const nextProjects = projects.filter((project) => project.id !== item.id)
      setProjects(nextProjects)
      try { sessionStorage.setItem('46spaces_admin_projects', JSON.stringify(nextProjects)) } catch { /* Storage is optional. */ }
      setNotice('Project deleted.')
    }
    catch (e) { setError(e.message) }
  }
async function saveMenus(event) {
  event.preventDefault()
  setSaving(true)
  setError('')

  try {
    const saved = await api('/admin/menus', {
      method: 'PUT',
      body: JSON.stringify({
        header: menus.header,
        footer: menus.footer
      })
    })

    setMenus({
      header: Array.isArray(saved?.header) ? saved.header : menus.header,
      footer: Array.isArray(saved?.footer) ? saved.footer : menus.footer
    })

    setNotice('Navigation menus saved successfully.')
  } catch (e) {
    setError(e.message)
  } finally {
    setSaving(false)
  }
}

async function saveForms(event) {
  event.preventDefault()
  setSaving(true)
  setError('')

  try {
    const saved = await api('/admin/forms', {
      method: 'PUT',
      body: JSON.stringify(forms)
    })

    const updatedForms = Array.isArray(saved)
      ? saved
      : Array.isArray(saved?.value)
        ? saved.value
        : forms

    setForms(updatedForms)
    setNotice('Form definitions saved successfully.')
  } catch (e) {
    setError(e.message)
  } finally {
    setSaving(false)
  }
}
  async function saveProfile(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setProfileMessage('')

    try {
      const saved = await api('/admin/profile', {
        method: 'PUT',
        body: JSON.stringify(profile)
      })
      applySessionPayload({ profile: saved, username: profile.username || loginId })
      setProfileMessage('Profile updated successfully.')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  function applyGmailDefaults() {
    setSmtp((current) => ({
      ...current,
      ...GMAIL_SMTP,
      fromName: current.fromName || GMAIL_SMTP.fromName,
      fromEmail: current.fromEmail || current.username || '',
      replyTo: current.replyTo || current.fromEmail || current.username || '',
      notificationsEnabled: true
    }))
    setSmtpMessage(
      'Gmail values filled. Enter your Gmail address, App Password, then save.'
    )
    setError('')
  }

  async function saveSmtp(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSmtpMessage('')

    try {
      const payload = {
        host: smtp.host,
        port: Number(smtp.port) || 587,
        username: smtp.username,
        encryption: smtp.encryption,
        fromEmail: smtp.fromEmail || smtp.username,
        fromName: smtp.fromName || '46Spaces',
        replyTo: smtp.replyTo || smtp.fromEmail || smtp.username,
        notificationsEnabled: smtp.notificationsEnabled
      }
      if (smtpPassword) payload.password = smtpPassword

      const saved = await api('/admin/smtp', {
        method: 'PUT',
        body: JSON.stringify(payload)
      })
      setSmtp({ ...defaultSmtp, ...saved })
      setSmtpPassword('')
      setSmtpMessage('SMTP settings saved.')
      setNotice('SMTP settings updated.')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function testSmtpConnection() {
    setSaving(true)
    setError('')
    setSmtpMessage('')

    try {
      const data = await api('/admin/smtp/test', {
        method: 'POST',
        body: JSON.stringify({
          email: smtpTestEmail.trim() || undefined
        })
      })
      setSmtpMessage(data.message || 'SMTP connection verified.')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function saveEmailTemplate(event) {
    event.preventDefault()
    const template = emailTemplates.find((t) => t.id === selectedTemplateId)
    if (!template) return

    setSaving(true)
    setError('')
    setTemplateMessage('')

    try {
      const saved = await api(`/admin/email-templates/${template.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: template.name,
          subject: template.subject,
          bodyHtml: template.bodyHtml,
          enabled: template.enabled
        })
      })
      setEmailTemplates((list) =>
        list.map((item) => (item.id === saved.id ? saved : item))
      )
      setTemplateMessage('Template saved.')
      setNotice('Email template updated.')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  function updateSelectedTemplate(patch) {
    setEmailTemplates((list) =>
      list.map((item) =>
        item.id === selectedTemplateId ? { ...item, ...patch } : item
      )
    )
  }

  async function markEnquiryRead(item) {
    if (!item?.id || item.readAt) return

    setEnquiries((list) =>
      list.map((entry) =>
        entry.id === item.id
          ? { ...entry, readAt: entry.readAt || new Date().toISOString() }
          : entry
      )
    )

    try {
      const updated = await api(`/admin/enquiries/${item.id}/read`, {
        method: 'POST'
      })
      if (updated?.readAt) {
        setEnquiries((list) =>
          list.map((entry) =>
            entry.id === item.id ? { ...entry, readAt: updated.readAt } : entry
          )
        )
      }
    } catch {
      // Keep the optimistic read state so the inbox still feels Gmail-like.
    }
  }

  function openEnquiry(item) {
    setOpenEnquiryId(item.id)
    markEnquiryRead(item)
  }

  async function deleteEnquiry(item) {
    if (
      !window.confirm(
        `Delete enquiry from "${item.name || 'visitor'}"? This cannot be undone.`
      )
    ) {
      return
    }

    try {
      await api(`/admin/enquiries/${item.id}`, { method: 'DELETE' })
      setEnquiries((list) => list.filter((entry) => entry.id !== item.id))
      knownEnquiryIdsRef.current.delete(item.id)
      if (openEnquiryId === item.id) setOpenEnquiryId('')
      setNotice('Enquiry deleted.')
    } catch (e) {
      setError(e.message)
    }
  }

  async function deleteMediaItem(item) {
    const label = item.filename || item.name || item.id
    if (
      !window.confirm(`Delete "${label}" from the media library? This cannot be undone.`)
    ) {
      return
    }

    try {
      await api(`/admin/media/${item.id}`, { method: 'DELETE' })
      setMedia((list) => list.filter((entry) => entry.id !== item.id))
      setNotice('Media deleted.')
    } catch (e) {
      setError(e.message)
    }
  }
  async function uploadImage(event, target) {
    const file = event.target.files?.[0]; if (!file) return
    if (file.size > 8 * 1024 * 1024) { setError('Please choose an image smaller than 8 MB.'); return }
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const uploaded = await api('/admin/uploads', { method: 'POST', body: JSON.stringify({ data: reader.result, filename: file.name.replace(/\.[^.]+$/, '') }) })
        if (target === 'logoUrl' || target === 'faviconUrl') setSettings(v => ({ ...v, [target]: uploaded.url }))
        if (target === 'avatar') setProfile(v => ({ ...v, avatar: uploaded.url }))
        if (target === 'projectCoverImage') setProjectEditor(v => ({ ...v, coverImage: uploaded.url }))
        if (target === 'projectGallery') setProjectEditor(v => ({ ...v, gallery: [...(Array.isArray(v.gallery) ? v.gallery : []), uploaded.url] }))
        try {
          const latest = await api('/admin/media')
          if (Array.isArray(latest)) setMedia(latest)
          else {
            setMedia((v) => [
              {
                id: uploaded.id || uploaded.filename,
                filename: uploaded.filename,
                name: uploaded.filename,
                url: uploaded.url,
                storage: uploaded.storage
              },
              ...v
            ])
          }
        } catch {
          setMedia((v) => [
            {
              id: uploaded.id || uploaded.filename,
              filename: uploaded.filename,
              name: uploaded.filename,
              url: uploaded.url,
              storage: uploaded.storage
            },
            ...v
          ])
        }
        setNotice('Image uploaded.')
      } catch (e) { setError(e.message) }
    }
    reader.readAsDataURL(file)
  }

  const safeEnquiryList = Array.isArray(enquiries)
    ? enquiries
    : []

  const unreadEnquiryCount = safeEnquiryList.filter(enquiryIsUnread).length

  const filteredEnquiries = useMemo(() => {
    const query = enquiryQuery.trim().toLowerCase()
    const list = Array.isArray(enquiries) ? enquiries : []
    if (!query) return list

    return list.filter((item) =>
      `${item.name || ''} ${item.email || ''} ${item.phone || ''} ${item.type || ''} ${item.message || ''}`
        .toLowerCase()
        .includes(query)
    )
  }, [enquiries, enquiryQuery])

  const selectedEnquiry =
    filteredEnquiries.find((item) => item.id === openEnquiryId) ||
    safeEnquiryList.find((item) => item.id === openEnquiryId)

  const projectList = Array.isArray(projects) ? projects : []
  const liveProjects = projectList.filter(
    (item) => item.status && item.status !== 'draft'
  )
  const draftProjects = projectList.filter((item) => item.status === 'draft')

  const selectedTemplate = useMemo(
    () => emailTemplates.find((t) => t.id === selectedTemplateId) || null,
    [emailTemplates, selectedTemplateId]
  )

  if (checking) {
    return (
      <div className="admin-loading">
        Loading admin workspace…
      </div>
    )
  }

  // Login / forgot / reset screens
  if (!authenticated) {
  const authTitle =
    authScreen === 'reset'
      ? 'Set a new password'
      : authScreen === 'forgot'
        ? 'Forgot password'
        : 'Welcome back.'

  const authSubtitle =
    authScreen === 'reset'
      ? 'Choose a strong password with at least 12 characters.'
      : authScreen === 'forgot'
        ? 'Enter the email on your admin account and we will send a reset link.'
        : 'Sign in to manage your website.'

    return (
      <main className="admin-login-shell">
        <form
          className="admin-login-card"
          onSubmit={
            authScreen === 'reset'
              ? submitResetPassword
              : authScreen === 'forgot'
                ? submitForgotPassword
                : login
          }
        >
          <a
            className="admin-login-logo"
            href="/"
            aria-label="46Spaces home"
          >
            <img src="/assets/logo.png" alt="46Spaces" />
          </a>

          <p className="admin-eyebrow">CONTENT MANAGEMENT</p>

          <h1>{authTitle}</h1>

          <p className="admin-muted">{authSubtitle}</p>

          {error && <div className="admin-alert">{error}</div>}
          {forgotNotice && (
            <div className="admin-notice" style={{ marginBottom: 16 }}>
              {forgotNotice}
            </div>
          )}

          {authScreen === 'login' && (
            <>
              <label>
                Username or email
                <input
                    autoComplete="username"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    required
                    autoCapitalize="none"
                    spellCheck="false"
                />
              </label>

              <label>
                Password
                <div className="admin-password-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="admin-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </label>

              <label className="admin-login-remember">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me on this device</span>
              </label>

              <button className="admin-primary" type="submit">
                Sign in <span>→</span>
              </button>

              <button
                type="button"
                className="admin-text-button admin-forgot-trigger"
                onClick={() => {
                  setError('')
                  setForgotNotice('')
                  setAuthScreen('forgot')
                }}
              >
                Forgot password?
              </button>
            </>
          )}

          {authScreen === 'forgot' && (
            <>
              <label>
                Admin email
                <input
                  type="email"
                  autoComplete="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                />
              </label>

              <button className="admin-primary" type="submit">
                Send reset link <span>→</span>
              </button>

              <button
                type="button"
                className="admin-text-button admin-forgot-trigger"
                onClick={() => {
                  setError('')
                  setForgotNotice('')
                  setAuthScreen('login')
                }}
              >
                ← Back to sign in
              </button>
            </>
          )}

          {authScreen === 'reset' && (
            <>
              {!resetToken && (
                <div className="admin-alert">
                  This reset link is invalid. Request a new link from the sign-in page.
                </div>
              )}

              <label>
                New password
                <div className="admin-password-wrap">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={12}
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    required
                    disabled={!resetToken}
                  />
                  <button
                    type="button"
                    className="admin-password-toggle"
                    onClick={() => setShowResetPassword((prev) => !prev)}
                    aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                  >
                    {showResetPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </label>

              <label>
                Confirm new password
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  value={resetConfirm}
                  onChange={(e) => setResetConfirm(e.target.value)}
                  required
                  disabled={!resetToken}
                />
              </label>

              <button
                className="admin-primary"
                type="submit"
                disabled={!resetToken}
              >
                Update password <span>→</span>
              </button>

              <button
                type="button"
                className="admin-text-button admin-forgot-trigger"
                onClick={() => {
                  setError('')
                  setAuthScreen('login')
                  if (window.history.replaceState) {
                    window.history.replaceState({}, '', '/admin')
                  }
                }}
              >
                ← Back to sign in
              </button>
            </>
          )}

          <a className="admin-back-link" href="/">
            ← Back to website
          </a>
        </form>
      </main>
    )
  }

  // Admin dashboard
  return (
    <div className="admin-app">

      {/* Sidebar */}
      <aside className="admin-sidebar">
        <a
          className="admin-login-logo"
          href="/"
          aria-label="46Spaces home"
        >
          <img src="/assets/logo.png" alt="46Spaces" />
        </a>

        <div className="admin-side-label">
          WORKSPACE
        </div>

        <nav>
          {[
            ['overview', '▦', 'Overview'],
            ['projects', '▦', 'Projects'],
            ['menus', '☷', 'Navigation menus'],
            ['forms', '▧', 'Form builder'],
            ['media', '▣', 'Media library'],
            ['settings', '⚙', 'Website settings'],
            ['smtp', '✉', 'Email / SMTP'],
            ['email-templates', '◇', 'Email templates'],
            ['profile', '◉', 'Admin profile'],
            ['enquiries', '✉', 'Enquiries']
          ].map(([id, icon, label]) => (
            <button
              key={id}
              className={section === id ? 'active' : ''}
              onClick={() => {
                setSection(id)
                setError('')
              }}
            >
              <span>{icon}</span>
              {label}
              {id === 'projects' && (
                <small>{projectList.length}</small>
              )}
              {id === 'enquiries' && unreadEnquiryCount > 0 && (
                <small>{unreadEnquiryCount}</small>
              )}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-user-avatar">
            {profile.avatar ? <img src={profile.avatar} alt="" /> : <UserRound size={21} strokeWidth={1.7} />}
          </div>
          <div className="admin-user-meta"><strong>{profile.name || profile.username || loginId || 'Admin'}</strong><small>{profile.email || 'Administrator'}</small></div>

          <button
            type="button"
            className="admin-logout-button"
            onClick={logout}
          >
            Logout →
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="admin-main">

        <header className="admin-topbar">
          <div>
            <span className="admin-top-kicker">
              46SPACES / ADMIN
            </span>

            <span className="admin-top-title">
              {projectEditor
                ? projectEditor.id
                  ? 'Edit project'
                  : 'New project'
                : {
                    overview: 'Overview',
                    settings: 'Website settings',
                    projects: 'Project management',
                    menus: 'Navigation menus',
                    forms: 'Form builder',
                    media: 'Media library',
                    smtp: 'Email / SMTP',
                    'email-templates': 'Email templates',
                    profile: 'Admin profile',
                    enquiries: 'Enquiries'
                  }[section]}
            </span>
          </div>

          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="admin-view-site"
          >
            View website →
          </a>
        </header>

        <div className="admin-content">

          {notice && (
            <div className="admin-notice">
              {notice}
              <button onClick={() => setNotice('')}>
                ×
              </button>
            </div>
          )}

          {error && (
            <div className="admin-alert">
              {error}
              <button onClick={() => setError('')}>
                ×
              </button>
            </div>
          )}

          {!!loadWarnings.length && (section === 'overview' || section === 'media') && (
            <div className="admin-alert admin-alert-soft">
              Some dashboard data could not be loaded: {loadWarnings.join(' · ')}
            </div>
          )}

          {/* OVERVIEW */}
          {section === 'overview' && (
            <>
              <div className="admin-page-intro">
                <div>
                  <p className="admin-eyebrow">YOUR WEBSITE AT A GLANCE</p>
                  <h1>
                    Good to see you
                    {profile.name || profile.username
                      ? `, ${profile.name || profile.username}`
                      : ''}.
                  </h1>
                  <p className="admin-muted">
                    Monitor website traffic and visitor activity.
                  </p>
                </div>
              </div>

              <section className="admin-panel" style={{ marginBottom: 22 }}>
                <div className="admin-panel-heading" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <div>
                    <p className="admin-eyebrow">WEBSITE ANALYTICS</p>
                    <h2>Visitors overview</h2>
                    <p className="admin-muted">Track visits over time and compare selected date ranges.</p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {[
                      ['day', 'Daily'],
                      ['week', 'Weekly'],
                      ['month', 'Monthly'],
                      ['year', 'Yearly'],
                      ['custom', 'Custom']
                    ].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={visitorPeriod === value ? 'admin-primary compact' : 'admin-secondary'}
                        onClick={() => setVisitorPeriod(value)}
                        aria-pressed={visitorPeriod === value}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {visitorPeriod === 'custom' && (
                  <div className="admin-form-grid" style={{ margin: '18px 0' }}>
                    <label>
                      Start date
                      <input
                        type="date"
                        value={visitorStartDate}
                        onChange={(e) => setVisitorStartDate(e.target.value)}
                      />
                    </label>
                    <label>
                      End date
                      <input
                        type="date"
                        value={visitorEndDate}
                        min={visitorStartDate || undefined}
                        onChange={(e) => setVisitorEndDate(e.target.value)}
                      />
                    </label>
                  </div>
                )}

                {visitorAnalyticsLoading ? (
                  <div className="admin-empty">Loading visitor analytics…</div>
                ) : visitorAnalyticsError ? (
                  <div className="admin-alert admin-alert-soft">
                    {visitorAnalyticsError}
                    <p style={{ margin: '8px 0 0' }}>
                      Visitor activity will appear after the website starts recording page visits.
                    </p>
                  </div>
                ) : visitorAnalytics ? (
                  <>
                    <div className="admin-stats" style={{ marginTop: 20 }}>
                      <article>
                        <span>Total visitors</span>
                        <strong>{Number(visitorAnalytics.totalVisitors || 0).toLocaleString('en-IN')}</strong>
                        <small>Selected period</small>
                      </article>
                      <article>
                        <span>Page views</span>
                        <strong>{Number(visitorAnalytics.pageViews || 0).toLocaleString('en-IN')}</strong>
                        <small>Total page visits</small>
                      </article>
                      <article>
                        <span>Today</span>
                        <strong>{Number(visitorAnalytics.todayVisitors || 0).toLocaleString('en-IN')}</strong>
                        <small>Visitors today</small>
                      </article>
                      <article>
                        <span>Average per day</span>
                        <strong>{Number(visitorAnalytics.averagePerDay || 0).toLocaleString('en-IN')}</strong>
                        <small>Selected period</small>
                      </article>
                    </div>
                    <VisitorAnalyticsChart data={visitorAnalytics.series || []} />
                  </>
                ) : (
                  <div className="admin-empty">
                    Visitor analytics will appear here once the tracking API is connected.
                  </div>
                )}
              </section>

              <div className="admin-quick-grid">
                <button onClick={() => setSection('enquiries')}>
                  <span>✉</span>
                  <strong>View enquiries</strong>
                  <small>{unreadEnquiryCount} unread · {safeEnquiryList.length} total submissions</small>
                </button>
                <button onClick={() => setSection('settings')}>
                  <span>⚙</span>
                  <strong>Configure website</strong>
                  <small>Update SEO and site details</small>
                </button>
              </div>
            </>
          )}

          {/* WEBSITE SETTINGS */}
          {section === 'settings' && (
            <form
              onSubmit={saveSettings}
              className="admin-settings-grid"
            >
              <div className="admin-page-intro">
                <div>
                  <p className="admin-eyebrow">CONFIGURATION</p>
                  <h1>Website settings</h1>
                  <p className="admin-muted">
                    Manage your site identity, contact details and SEO.
                  </p>
                </div>
              </div>

              <div className="admin-panel">
                <h2>Brand identity</h2>
                <p className="admin-muted">Upload the logo and browser favicon used across the website.</p>
                <div className="admin-form-grid">
                  <label>Website logo <input type="file" accept="image/*" onChange={e => uploadImage(e, 'logoUrl')} />{settings.logoUrl && <img src={settings.logoUrl} alt="Current logo" style={{maxWidth:180,maxHeight:65,objectFit:'contain',marginTop:10}} />}</label>
                  <label>Favicon <input type="file" accept="image/*" onChange={e => uploadImage(e, 'faviconUrl')} />{settings.faviconUrl && <img src={settings.faviconUrl} alt="Current favicon" style={{width:40,height:40,objectFit:'contain',marginTop:10}} />}</label>
                </div>
                <SettingField label="Logo URL" value={settings.logoUrl} onChange={v => setSettings(s => ({...s, logoUrl:v}))} />
                <SettingField label="Favicon URL" value={settings.faviconUrl} onChange={v => setSettings(s => ({...s, faviconUrl:v}))} />
              </div>

              <div className="admin-panel">
                <h2>General information</h2>
                <p className="admin-muted">
                  Your brand details and website identity.
                </p>

                <div className="admin-form-grid">
                  <SettingField
                    label="Website name"
                    value={settings.siteName}
                    onChange={v =>
                      setSettings(s => ({ ...s, siteName: v }))
                    }
                  />

                  <SettingField
                    label="Tagline"
                    value={settings.tagline}
                    onChange={v =>
                      setSettings(s => ({ ...s, tagline: v }))
                    }
                  />

                  <SettingField
                    label="Contact email"
                    value={settings.contactEmail}
                    onChange={v =>
                      setSettings(s => ({ ...s, contactEmail: v }))
                    }
                  />

                  <SettingField
                    label="Contact phone"
                    value={settings.contactPhone}
                    onChange={v =>
                      setSettings(s => ({ ...s, contactPhone: v }))
                    }
                  />

                  <SettingField
                    label="Instagram URL"
                    value={settings.instagram}
                    onChange={v =>
                      setSettings(s => ({ ...s, instagram: v }))
                    }
                  />

                  <SettingField
                    label="LinkedIn URL"
                    value={settings.linkedin}
                    onChange={v =>
                      setSettings(s => ({ ...s, linkedin: v }))
                    }
                  />

                  <SettingField
                    label="Facebook URL"
                    value={settings.facebook}
                    onChange={v =>
                      setSettings(s => ({ ...s, facebook: v }))
                    }
                  />

                  <SettingField
                    label="Office address"
                    value={settings.address}
                    onChange={v =>
                      setSettings(s => ({ ...s, address: v }))
                    }
                  />
                </div>

                <label>
                  Website description
                  <textarea
                    rows="3"
                    value={settings.description}
                    onChange={e =>
                      setSettings(s => ({
                        ...s,
                        description: e.target.value
                      }))
                    }
                  />
                </label>
              </div>

              <div className="admin-panel">
                <h2>SEO settings</h2>
                <p className="admin-muted">
                  Default metadata for search engines.
                </p>

                <label>
                  SEO title
                  <input
                    value={settings.seoTitle}
                    onChange={e =>
                      setSettings(s => ({
                        ...s,
                        seoTitle: e.target.value
                      }))
                    }
                  />
                </label>

                <label>
                  SEO description
                  <textarea
                    rows="3"
                    value={settings.seoDescription}
                    onChange={e =>
                      setSettings(s => ({
                        ...s,
                        seoDescription: e.target.value
                      }))
                    }
                  />
                </label>

                <label>
                  SEO keywords
                  <input
                    value={settings.seoKeywords}
                    onChange={e =>
                      setSettings(s => ({
                        ...s,
                        seoKeywords: e.target.value
                      }))
                    }
                  />
                </label>
              </div>

              <div className="admin-panel">
                <h2>Advanced</h2>
                <p className="admin-muted">
                  Additional website controls.
                </p>

                <Toggle
                  label="Maintenance mode (configuration only)"
                  checked={settings.maintenanceMode}
                  onChange={v =>
                    setSettings(s => ({
                      ...s,
                      maintenanceMode: v
                    }))
                  }
                />

                <p className="admin-field-hint">
                  Maintenance mode is stored as a setting; public traffic is not blocked by this switch yet.
                </p>
              </div>

              <div className="admin-panel">
                <PasswordChangePanel
                  currentPassword={currentPassword}
                  setCurrentPassword={setCurrentPassword}
                  newPassword={newPassword}
                  setNewPassword={setNewPassword}
                  passwordMessage={passwordMessage}
                  saving={saving}
                  onSubmit={changePassword}
                />
              </div>

              <div className="admin-settings-save">
                <button
                  className="admin-primary"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? 'Saving…' : 'Save all settings'}
                </button>
              </div>
            </form>
          )}


          {section === 'projects' && (
            <>
              <div className="admin-page-intro"><div><p className="admin-eyebrow">PORTFOLIO</p><h1>Projects</h1><p className="admin-muted">Create and maintain the projects displayed on the website.</p></div><button className="admin-primary" onClick={() => setProjectEditor({ title:'', slug:'', category:'Residential', location:'', summary:'', description:'', coverImage:'', gallery:[], websiteUrl:'', status:'launching', featured:false })}>＋ Add project</button></div>
              {projectEditor ? (
                <form className="admin-panel admin-project-editor" onSubmit={saveProject}>
                  <div className="admin-form-grid">
                    <label>
                      <span>Project title</span>
                      <input
                        value={projectEditor.title || ''}
                        onChange={(e) => setProjectEditor((v) => ({ ...v, title: e.target.value }))}
                        required
                      />
                    </label>
                    <label>
                      <span>URL slug</span>
                      <input
                        value={projectEditor.slug || ''}
                        onChange={(e) => setProjectEditor((v) => ({ ...v, slug: e.target.value }))}
                      />
                    </label>
                    <label>
                      <span>Category</span>
                      <input
                        value={projectEditor.category || ''}
                        onChange={(e) => setProjectEditor((v) => ({ ...v, category: e.target.value }))}
                      />
                    </label>
                    <label>
                      <span>Location</span>
                      <input
                        value={projectEditor.location || ''}
                        onChange={(e) => setProjectEditor((v) => ({ ...v, location: e.target.value }))}
                      />
                    </label>
                    <label>
                      <span>Cover image URL</span>
                      <input
                        value={projectEditor.coverImage || ''}
                        onChange={(e) => setProjectEditor((v) => ({ ...v, coverImage: e.target.value }))}
                      />
                    </label>
                    {projectEditor.coverImage ? (
                      <div className="admin-cover-preview">
                        <span>Cover preview</span>
                        <img src={projectEditor.coverImage} alt="" />
                      </div>
                    ) : null}
                    <label>
                      <span>Website</span>
                      <input
                        value={projectEditor.websiteUrl || ''}
                        onChange={(e) => setProjectEditor((v) => ({ ...v, websiteUrl: e.target.value }))}
                        placeholder="https://"
                      />
                    </label>
                    <label>
                      <span>Upload cover image</span>
                      <input type="file" accept="image/*" onChange={(e) => uploadImage(e, 'projectCoverImage')} />
                      <small className="admin-field-hint">Upload then click Save project to publish it on the website.</small>
                    </label>
                    <label>
                      <span>Upload more images</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) =>
                          Array.from(e.target.files || []).forEach((file) =>
                            uploadImage({ target: { files: [file] } }, 'projectGallery')
                          )
                        }
                      />
                    </label>
                    <label>
                      <span>Status</span>
                      <select
                        value={projectEditor.status || 'launching'}
                        onChange={(e) => {
                          const status = e.target.value
                          const labels = {
                            launching: 'Launching soon',
                            ongoing: 'Ongoing',
                            completed: 'Completed',
                            draft: 'Draft'
                          }
                          setProjectEditor((v) => ({
                            ...v,
                            status,
                            statusLabel: labels[status] || status
                          }))
                        }}
                      >
                        <option value="launching">Launching soon</option>
                        <option value="ongoing">Ongoing</option>
                        <option value="completed">Completed</option>
                        <option value="draft">Draft</option>
                      </select>
                    </label>
                    <label>
                      <span>Featured</span>
                      <select
                        value={String(!!projectEditor.featured)}
                        onChange={(e) =>
                          setProjectEditor((v) => ({ ...v, featured: e.target.value === 'true' }))
                        }
                      >
                        <option value="false">No</option>
                        <option value="true">Yes</option>
                      </select>
                    </label>
                  </div>
                  {Array.isArray(projectEditor.gallery) && projectEditor.gallery.length > 0 && (
                    <div className="admin-gallery-list">
                      {projectEditor.gallery.map((url) => (
                        <div key={url}>
                          <img src={url} alt="" />
                          <button
                            type="button"
                            className="admin-action-btn admin-action-btn--danger"
                            onClick={() =>
                              setProjectEditor((v) => ({
                                ...v,
                                gallery: v.gallery.filter((item) => item !== url)
                              }))
                            }
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <label>
                    <span>Short summary</span>
                    <textarea
                      rows="3"
                      value={projectEditor.summary || ''}
                      onChange={(e) => setProjectEditor((v) => ({ ...v, summary: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span>Project description</span>
                    <textarea
                      rows="7"
                      value={projectEditor.description || ''}
                      onChange={(e) =>
                        setProjectEditor((v) => ({ ...v, description: e.target.value }))
                      }
                    />
                  </label>
                  <div className="admin-form-actions">
                    <button type="submit" className="admin-primary" disabled={saving}>
                      {saving ? 'Saving…' : 'Save project'}
                    </button>
                    <button
                      type="button"
                      className="admin-secondary"
                      onClick={() => setProjectEditor(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="admin-panel">
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>PROJECT</th>
                          <th>CATEGORY</th>
                          <th>STATUS</th>
                          <th>ACTIONS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {projects.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <strong>{item.title}</strong>
                              <small>{item.location}</small>
                            </td>
                            <td>{item.category}</td>
                            <td>{item.status}</td>
                            <td>
                              <RowActions
                                onEdit={() =>
                                  setProjectEditor({
                                    ...item,
                                    gallery: Array.isArray(item.gallery) ? item.gallery : []
                                  })
                                }
                                onDelete={() => deleteProject(item)}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!projects.length && (
                      <p className="admin-empty">No projects added yet. Add your first project.</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

{section === 'menus' && (
  <form className="admin-panel" onSubmit={saveMenus}>
    <p className="admin-eyebrow">APPEARANCE / MENUS</p>
    <h1>Navigation menus</h1>
    <p className="admin-muted">
      Manage your website header, footer and dropdown navigation links.
    </p>

    <MenuEditor menus={menus} setMenus={setMenus} />

    <button className="admin-primary" disabled={saving}>
      {saving ? 'Saving...' : 'Save navigation'}
    </button>
  </form>
)}

{section === 'forms' && (
  <form className="admin-panel" onSubmit={saveForms}>
    <p className="admin-eyebrow">LEAD CAPTURE</p>
    <h1>Form builder</h1>
    <p className="admin-muted">
      Create and manage the forms displayed on your website.
      Existing submissions remain available in Enquiries.
    </p>

    <FormBuilder
      forms={forms}
      setForms={setForms}
      selectedFormId={selectedFormId}
      setSelectedFormId={setSelectedFormId}
    />

    <button
      className="admin-primary"
      disabled={saving}
      style={{ marginTop: 24 }}
    >
      {saving ? 'Saving...' : 'Save all forms'}
    </button>
  </form>
)}

          {section === 'smtp' && (
            <form className="admin-smtp-layout" onSubmit={saveSmtp}>
              <div className="admin-page-intro">
                <div>
                  <p className="admin-eyebrow">EMAIL DELIVERY</p>
                  <h1>SMTP settings</h1>
                  <p className="admin-muted">
                    Configure outgoing mail for enquiry notifications and password resets.
                  </p>
                </div>
              </div>

              <div className="admin-panel">
                <p className="admin-muted" style={{ marginBottom: 18 }}>
                  For Gmail: turn on 2-Step Verification, then create an
                  <strong> App Password</strong>. Normal Gmail password will not work.
                  Enquiries still appear in the dashboard even if mail fails.
                </p>
                <div className="admin-row-actions" style={{ marginBottom: 18 }}>
                  <button
                    type="button"
                    className="admin-secondary"
                    onClick={applyGmailDefaults}
                  >
                    Use Gmail
                  </button>
                </div>
                <div className="admin-form-grid">
                  <label>
                    SMTP host
                    <input
                      value={smtp.host}
                      onChange={(e) => setSmtp((v) => ({ ...v, host: e.target.value }))}
                      placeholder="smtp.example.com"
                    />
                  </label>
                  <label>
                    Port
                    <input
                      type="number"
                      min="1"
                      max="65535"
                      value={smtp.port}
                      onChange={(e) =>
                        setSmtp((v) => ({ ...v, port: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    Username
                    <input
                      value={smtp.username}
                      onChange={(e) =>
                        setSmtp((v) => ({ ...v, username: e.target.value }))
                      }
                      autoComplete="off"
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      value={smtpPassword}
                      onChange={(e) => setSmtpPassword(e.target.value)}
                      placeholder={
                        smtp.passwordSet
                          ? 'Leave blank to keep current password'
                          : 'Enter SMTP password'
                      }
                      autoComplete="new-password"
                    />
                    {smtp.passwordSet && (
                      <small className="admin-field-hint">
                        A password is stored on the server. Enter a new value only to replace it.
                      </small>
                    )}
                  </label>
                  <label>
                    Encryption
                    <select
                      value={smtp.encryption}
                      onChange={(e) =>
                        setSmtp((v) => ({ ...v, encryption: e.target.value }))
                      }
                    >
                      <option value="tls">TLS</option>
                      <option value="ssl">SSL</option>
                      <option value="none">None</option>
                    </select>
                  </label>
                  <label>
                    From email
                    <input
                      type="email"
                      value={smtp.fromEmail}
                      onChange={(e) =>
                        setSmtp((v) => ({ ...v, fromEmail: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    From name
                    <input
                      value={smtp.fromName}
                      onChange={(e) =>
                        setSmtp((v) => ({ ...v, fromName: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    Reply-to email
                    <input
                      type="email"
                      value={smtp.replyTo}
                      onChange={(e) =>
                        setSmtp((v) => ({ ...v, replyTo: e.target.value }))
                      }
                    />
                  </label>
                </div>

                <Toggle
                  label="Enable email notifications"
                  checked={smtp.notificationsEnabled}
                  onChange={(v) =>
                    setSmtp((s) => ({ ...s, notificationsEnabled: v }))
                  }
                />

                {smtpMessage && (
                  <p className="admin-password-success">{smtpMessage}</p>
                )}

                <div className="admin-row-actions" style={{ marginTop: 20 }}>
                  <button className="admin-primary" type="submit" disabled={saving}>
                    {saving ? 'Saving…' : 'Save SMTP settings'}
                  </button>
                </div>
              </div>

              <div className="admin-panel">
                <h2>Test connection</h2>
                <p className="admin-muted">
                  Verify SMTP credentials. Optionally send a test message to an inbox.
                </p>
                <label>
                  Test recipient (optional)
                  <input
                    type="email"
                    value={smtpTestEmail}
                    onChange={(e) => setSmtpTestEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </label>
                <button
                  type="button"
                  className="admin-secondary"
                  disabled={saving}
                  onClick={testSmtpConnection}
                >
                  {saving ? 'Testing…' : 'Test connection'}
                </button>
              </div>
            </form>
          )}

          {section === 'email-templates' && (
            <form className="admin-templates-layout" onSubmit={saveEmailTemplate}>
              <div className="admin-page-intro">
                <div>
                  <p className="admin-eyebrow">MESSAGING</p>
                  <h1>Email templates</h1>
                  <p className="admin-muted">
                    Edit notification copy sent by the website. Use placeholders like{' '}
                    <code>{'{{name}}'}</code> and <code>{'{{fieldsTable}}'}</code> where noted.
                  </p>
                </div>
              </div>

              <div className="admin-templates-grid">
                <div className="admin-panel admin-template-list">
                  <h2>Templates</h2>
                  {emailTemplates.length ? (
                    <ul className="admin-template-menu">
                      {emailTemplates.map((template) => (
                        <li key={template.id}>
                          <button
                            type="button"
                            className={
                              selectedTemplateId === template.id ? 'is-active' : ''
                            }
                            onClick={() => {
                              setSelectedTemplateId(template.id)
                              setTemplateMessage('')
                            }}
                          >
                            <strong>{template.name}</strong>
                            <small>{template.enabled ? 'Enabled' : 'Disabled'}</small>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="admin-empty">No templates found.</p>
                  )}
                </div>

                <div className="admin-panel">
                  {selectedTemplate ? (
                    <>
                      <label>
                        Template name
                        <input
                          value={selectedTemplate.name || ''}
                          onChange={(e) =>
                            updateSelectedTemplate({ name: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        Email subject
                        <input
                          value={selectedTemplate.subject || ''}
                          onChange={(e) =>
                            updateSelectedTemplate({ subject: e.target.value })
                          }
                          required
                        />
                      </label>
                      <label>
                        Email body
                        <textarea
                          className="admin-template-body"
                          rows="14"
                          value={selectedTemplate.bodyHtml || ''}
                          onChange={(e) =>
                            updateSelectedTemplate({ bodyHtml: e.target.value })
                          }
                          required
                        />
                        <small className="admin-field-hint">
                          HTML is supported. Common placeholders include{' '}
                          <code>{'{{name}}'}</code>, <code>{'{{resetUrl}}'}</code>, and{' '}
                          <code>{'{{fieldsTable}}'}</code> for form submissions.
                        </small>
                      </label>
                      <Toggle
                        label="Template enabled"
                        checked={selectedTemplate.enabled}
                        onChange={(v) => updateSelectedTemplate({ enabled: v })}
                      />
                      {templateMessage && (
                        <p className="admin-password-success">{templateMessage}</p>
                      )}
                      <button
                        className="admin-primary"
                        type="submit"
                        disabled={saving}
                        style={{ marginTop: 16 }}
                      >
                        {saving ? 'Saving…' : 'Save template'}
                      </button>
                    </>
                  ) : (
                    <p className="admin-empty">Select a template to edit.</p>
                  )}
                </div>
              </div>
            </form>
          )}

          {section === 'media' && (
            <div className="admin-panel">
              <p className="admin-eyebrow">ASSET MANAGER</p>
              <h1>Media library</h1>
              <p className="admin-muted">
                Uploaded images can be reused in projects, branding and forms.
              </p>
              <label>
                Upload image
                <input type="file" accept="image/*" onChange={(e) => uploadImage(e, 'media')} />
              </label>
              <div className="admin-media-grid">
                {media.map((item) => (
                  <div key={item.id || item.filename || item.name}>
                    <img
                      src={item.url}
                      alt={item.filename || item.name || 'Media'}
                    />
                    <small>{item.filename || item.name}</small>
                    <div className="admin-row-actions">
                      <button
                        type="button"
                        className="admin-action-btn"
                        onClick={() => navigator.clipboard?.writeText(item.url)}
                      >
                        Copy URL
                      </button>
                      {item.storage === 'site' ? (
                        <span className="admin-media-tag">Website image</span>
                      ) : (
                        <button
                          type="button"
                          className="admin-action-btn admin-action-btn--danger"
                          onClick={() => deleteMediaItem(item)}
                        >
                          <Trash2 size={14} strokeWidth={2} />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {!media.length && (
                <p className="admin-empty">No uploaded media yet.</p>
              )}
            </div>
          )}

          {section === 'profile' && (
            <>
              <form className="admin-panel" onSubmit={saveProfile}>
                <p className="admin-eyebrow">ACCOUNT</p>
                <h1>Admin profile</h1>
                <p className="admin-muted">
                  Update your sign-in identity, contact details, and avatar.
                </p>
                <div className="admin-profile-avatar">
                  {profile.avatar ? (
                    <img src={profile.avatar} alt="Admin profile" />
                  ) : (
                    <UserRound />
                  )}
                </div>
                <label>
                  Profile picture
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => uploadImage(e, 'avatar')}
                  />
                </label>
                <div className="admin-form-grid">
                  <label>
                    Full name
                    <input
                      value={profile.name || ''}
                      onChange={(e) =>
                        setProfile((v) => ({ ...v, name: e.target.value }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Username
                    <input
                      value={profile.username || ''}
                      onChange={(e) =>
                        setProfile((v) => ({ ...v, username: e.target.value }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Email
                    <input
                      type="email"
                      value={profile.email || ''}
                      onChange={(e) =>
                        setProfile((v) => ({ ...v, email: e.target.value }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Phone
                    <input
                      type="tel"
                      value={profile.phone || ''}
                      onChange={(e) =>
                        setProfile((v) => ({ ...v, phone: e.target.value }))
                      }
                    />
                  </label>
                </div>
                <label>
                  Additional contact
                  <textarea
                    rows="2"
                    value={profile.additionalContact || ''}
                    onChange={(e) =>
                      setProfile((v) => ({
                        ...v,
                        additionalContact: e.target.value
                      }))
                    }
                    placeholder="Secondary email, messaging handle, etc."
                  />
                </label>
                {profileMessage && (
                  <p className="admin-password-success">{profileMessage}</p>
                )}
                <div className="admin-form-actions">
                  <button className="admin-primary" type="submit" disabled={saving}>
                    {saving ? 'Saving…' : 'Save profile'}
                  </button>
                </div>
              </form>

              <div className="admin-panel" style={{ marginTop: 20 }}>
                <PasswordChangePanel
                  currentPassword={currentPassword}
                  setCurrentPassword={setCurrentPassword}
                  newPassword={newPassword}
                  setNewPassword={setNewPassword}
                  passwordMessage={passwordMessage}
                  saving={saving}
                  onSubmit={changePassword}
                />
              </div>
            </>
          )}

          {/* ENQUIRIES */}
          {section === 'enquiries' && (
            <>
              <div className="admin-page-intro">
                <div>
                  <p className="admin-eyebrow">INBOX</p>
                  <h1>Website enquiries</h1>
                  <p className="admin-muted">
                    New messages stay bold until you open them.
                  </p>
                </div>
              </div>

              <div className="admin-inbox">
                <div className="admin-inbox-toolbar">
                  <div className="admin-inbox-search">
                    <Search size={16} strokeWidth={1.8} />
                    <input
                      value={enquiryQuery}
                      onChange={(e) => setEnquiryQuery(e.target.value)}
                      placeholder="Search mail"
                      aria-label="Search enquiries"
                    />
                  </div>
                  <span className="admin-inbox-count">
                    {unreadEnquiryCount
                      ? `${unreadEnquiryCount} unread`
                      : `${safeEnquiryList.length} messages`}
                  </span>
                </div>

                {selectedEnquiry ? (
                  <div className="admin-mail">
                    <div className="admin-mail-toolbar">
                      <button
                        type="button"
                        className="admin-mail-icon-btn"
                        onClick={() => setOpenEnquiryId('')}
                      >
                        <ArrowLeft size={18} strokeWidth={1.8} />
                        Back to inbox
                      </button>
                      <div className="admin-mail-toolbar-actions">
                        {selectedEnquiry.email && (
                          <a
                            className="admin-mail-icon-btn"
                            href={`mailto:${selectedEnquiry.email}`}
                          >
                            <Reply size={16} strokeWidth={1.8} />
                            Reply
                          </a>
                        )}
                        <button
                          type="button"
                          className="admin-mail-icon-btn is-danger"
                          onClick={() => deleteEnquiry(selectedEnquiry)}
                        >
                          <Trash2 size={16} strokeWidth={1.8} />
                          Delete
                        </button>
                      </div>
                    </div>

                    <div className="admin-mail-header">
                      <div className="admin-mail-avatar" aria-hidden="true">
                        {enquiryInitial(selectedEnquiry.name)}
                      </div>
                      <div className="admin-mail-heading">
                        <h2>{selectedEnquiry.type || 'Website enquiry'}</h2>
                        <p>
                          <span>{selectedEnquiry.name}</span>
                          {selectedEnquiry.email ? (
                            <>
                              {' <'}
                              <a href={`mailto:${selectedEnquiry.email}`}>
                                {selectedEnquiry.email}
                              </a>
                              {'>'}
                            </>
                          ) : null}
                        </p>
                      </div>
                      <time dateTime={selectedEnquiry.createdAt || ''}>
                        {dateLabel(selectedEnquiry.createdAt)}
                      </time>
                    </div>

                    <div className="admin-mail-meta">
                      {selectedEnquiry.email && (
                        <span>
                          <Mail size={14} strokeWidth={1.8} />
                          {selectedEnquiry.email}
                        </span>
                      )}
                      {selectedEnquiry.phone && (
                        <a href={`tel:${selectedEnquiry.phone}`}>
                          <Phone size={14} strokeWidth={1.8} />
                          {selectedEnquiry.phone}
                        </a>
                      )}
                      {selectedEnquiry.location && (
                        <span>
                          <MapPin size={14} strokeWidth={1.8} />
                          {selectedEnquiry.location}
                        </span>
                      )}
                    </div>

                    <div className="admin-mail-body">
                      {selectedEnquiry.message ? (
                        <p>{selectedEnquiry.message}</p>
                      ) : (
                        <p className="admin-muted">No message was included.</p>
                      )}
                      {extraEnquiryFields(selectedEnquiry).length > 0 && (
                        <dl className="admin-mail-fields">
                          {extraEnquiryFields(selectedEnquiry).map(([key, value]) => (
                            <div key={key}>
                              <dt>{key}</dt>
                              <dd>{String(value)}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                  </div>
                ) : filteredEnquiries.length ? (
                  <div className="admin-inbox-list" role="list">
                    {filteredEnquiries.map((item) => {
                      const unread = enquiryIsUnread(item)
                      const TypeIcon = unread ? Mail : MailOpen
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="listitem"
                          className={`admin-inbox-row ${unread ? 'is-unread' : 'is-read'}`}
                          onClick={() => openEnquiry(item)}
                        >
                          <span className="admin-inbox-avatar" aria-hidden="true">
                            {enquiryInitial(item.name)}
                          </span>
                          <span className="admin-inbox-sender">{item.name || 'Visitor'}</span>
                          <span className="admin-inbox-preview">
                            <span className="admin-inbox-type">
                              <TypeIcon size={13} strokeWidth={2} />
                              {item.type || 'Enquiry'}
                            </span>
                            <span className="admin-inbox-snippet">
                              {enquirySnippet(item)}
                            </span>
                          </span>
                          <time className="admin-inbox-date" dateTime={item.createdAt || ''}>
                            {inboxDate(item.createdAt)}
                          </time>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <div className="admin-empty">
                    <Inbox size={28} strokeWidth={1.5} />
                    <strong>
                      {enquiryQuery ? 'No matching messages.' : 'No enquiries received yet.'}
                    </strong>
                    <p>
                      {enquiryQuery
                        ? 'Try a different name, email or keyword.'
                        : 'Messages from website forms will appear here.'}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}

        </div>
      </main>
    </div>
  )
}

function VisitorAnalyticsChart({ data }) {
  const points = Array.isArray(data)
    ? data.map((item) => ({
        label: item.label || item.date || '',
        value: Math.max(0, Number(item.visitors ?? item.count ?? 0))
      }))
    : []
  const width = 900
  const height = 260
  const padX = 42
  const padY = 24
  const maxValue = Math.max(1, ...points.map((point) => point.value))
  const chartWidth = width - padX * 2
  const chartHeight = height - padY * 2
  const coordinates = points.map((point, index) => ({
    ...point,
    x: points.length <= 1
      ? width / 2
      : padX + (index / (points.length - 1)) * chartWidth,
    y: height - padY - (point.value / maxValue) * chartHeight
  }))
  const line = coordinates.map((point, index) =>
    `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
  ).join(' ')
  const area = coordinates.length
    ? `${line} L ${coordinates[coordinates.length - 1].x} ${height - padY} L ${coordinates[0].x} ${height - padY} Z`
    : ''

  if (!points.length) {
    return <div className="admin-empty">No visitor activity found for this period.</div>
  }

  const labelIndexes = [...new Set([
    0,
    Math.floor((points.length - 1) / 2),
    points.length - 1
  ])]

  return (
    <div style={{ width: '100%', marginTop: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
        <strong style={{ fontSize: 14 }}>Visitor activity</strong>
        <span className="admin-muted" style={{ fontSize: 12 }}>Visitors</span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height + 28}`}
        role="img"
        aria-label="Visitor activity chart"
        style={{ width: '100%', height: 'auto', overflow: 'visible' }}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = padY + fraction * chartHeight
          return (
            <g key={fraction}>
              <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="currentColor" opacity="0.10" strokeDasharray="4 5" />
              <text x={padX - 10} y={y + 4} textAnchor="end" fill="currentColor" opacity="0.55" fontSize="11">
                {Math.round(maxValue * (1 - fraction))}
              </text>
            </g>
          )
        })}
        {area && <path d={area} fill="#6D8F83" opacity="0.16" />}
        {line && <path d={line} fill="none" stroke="#6D8F83" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
        {coordinates.map((point, index) => (
          <circle key={`${point.label}-${index}`} cx={point.x} cy={point.y} r="3.5" fill="#6D8F83" />
        ))}
        {labelIndexes.map((index) => {
          const point = coordinates[index]
          return point ? (
            <text key={`${point.label}-label`} x={point.x} y={height + 16} textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'} fill="currentColor" opacity="0.65" fontSize="11">
              {point.label}
            </text>
          ) : null
        })}
      </svg>
    </div>
  )
}

// Settings field
function SettingField({ label, value, onChange }) {
  return (
    <label>
      {label}
      <input
        value={value || ''}
        onChange={e => onChange(e.target.value)}
      />
    </label>
  )
}

function PasswordChangePanel({
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  passwordMessage,
  saving,
  onSubmit
}) {
  return (
    <>
      <h2>Change admin password</h2>
      <p className="admin-muted">
        Use a unique password with at least 12 characters.
      </p>

      <label>
        Current password
        <input
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault()
          }}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
      </label>

      <label>
        New password
        <input
          type="password"
          autoComplete="new-password"
          minLength={12}
          value={newPassword}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault()
          }}
          onChange={(e) => setNewPassword(e.target.value)}
        />
      </label>

      {passwordMessage && (
        <p className="admin-password-success">{passwordMessage}</p>
      )}

      <button
        type="button"
        className="admin-secondary"
        disabled={saving || !currentPassword || newPassword.length < 12}
        onClick={onSubmit}
        style={{ marginTop: 16 }}
      >
        {saving ? 'Updating…' : 'Update password'}
      </button>
    </>
  )
}

// Toggle component
function Toggle({ label, checked, onChange }) {
  return (
    <label className="admin-toggle">
      <span>{label}</span>

      <input
        type="checkbox"
        checked={!!checked}
        onChange={e => onChange(e.target.checked)}
      />

      <i />
    </label>
  )
}

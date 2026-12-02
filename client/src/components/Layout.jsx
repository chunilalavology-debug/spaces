import { useEffect, useState } from 'react'
import { Link, useRouter } from '../lib/router.jsx'

const FALLBACK_NAV = [
  { id: 'home', url: '/#home', label: 'Home' },
  { id: 'about', url: '/#about', label: 'About' },
  { id: 'projects', url: '/#projects', label: 'Projects' },
  { id: 'opportunities', url: '/#opportunities', label: 'Opportunities' },
  { id: 'contact', url: '/#contact', label: 'Contact' }
]

const FOOTER_DEFAULTS = {
  address:
    '#613, 2nd Floor, 15th Main, 15th Cross Road, 4th Sector,\nHSR Layout, Bangalore, Karnataka, India - 560125',
  phone: '+91 76 76 40 78 15',
  email: 'contact@46spaces.com',
  instagram: '46space'
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="3" />
      <path d="M8 10.2v6.2M8 7.6v.2M12.2 16.4v-3.6c0-1.2.8-2 1.9-2s1.9.8 1.9 2v3.6" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="3" />
      <path d="M13.2 17.5v-4.8h1.6l.3-1.8h-1.9V9.7c0-.5.2-.9.9-.9h1.1V7.2h-1.5c-1.8 0-2.7 1.1-2.7 2.8v1.1H9.4v1.8h1.6v4.8" />
    </svg>
  )
}

function socialHref(value, fallbackHost) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  return `https://${fallbackHost}/${raw.replace(/^@/, '')}`
}

function telHref(phone) {
  return `tel:${String(phone).replace(/[^\d+]/g, '')}`
}

function instagramLink(value) {
  const raw = String(value || '').trim() || FOOTER_DEFAULTS.instagram
  let handle = raw.replace(/^@/, '')

  if (/^https?:/i.test(raw) || /instagram\.com/i.test(raw)) {
    try {
      const url = new URL(raw.startsWith('http') ? raw : `https://${raw}`)
      const slug = url.pathname.split('/').filter(Boolean).pop()
      if (slug) handle = slug
      return { handle, href: url.toString() }
    } catch {
      handle = FOOTER_DEFAULTS.instagram
    }
  }

  return { handle, href: `https://instagram.com/${handle}` }
}

function FooterLines({ value }) {
  return String(value)
    .split('\n')
    .map((line, index) => (
      <span key={`${index}-${line}`}>
        {index > 0 ? <br /> : null}
        {line}
      </span>
    ))
}

function withoutJournal(items) {
  if (!Array.isArray(items)) return []

  return items
    .filter((item) => {
      const label = String(item.label || '').toLowerCase()
      const url = String(item.url || item.to || '').toLowerCase()
      const id = String(item.id || '').toLowerCase()

      return !(
        label === 'journal' ||
        id === 'journal' ||
        url === '/#blogs' ||
        url.endsWith('#blogs') ||
        label === 'approach' ||
        id === 'approach' ||
        url === '/#approach' ||
        url.endsWith('#approach')
      )
    })
    .map((item) => {
      const label = String(item.label || '').toLowerCase()
      const url = String(item.url || item.to || '')
      const isContact =
        label === 'contact' ||
        url === '/contact' ||
        url.endsWith('/contact')

      return {
        ...item,
        url: isContact ? '/#contact' : item.url || item.to,
        children: withoutJournal(item.children)
      }
    })
}

const SECTION_FROM_PATH = {
  '/': 'home',
  '/about': 'about',
  '/projects': 'projects',
  '/opportunities': 'opportunities',
  '/approach': 'approach',
  '/contact': 'contact'
}

function navTargetSection(item) {
  const target = item.url || item.to || '#'
  const label = (item.label || '').toLowerCase()

  if (target.includes('#')) {
    return target.split('#')[1]
  }

  if (target === '/' || label === 'home') return 'home'
  if (label === 'journal') return 'blogs'

  const pathOnly = (target.split('?')[0] || '').replace(/\/$/, '') || '/'
  return SECTION_FROM_PATH[pathOnly] || null
}

function MenuItems({ items, isActive, onNavigate }) {
  return items.map((item) => (
    <div className="nav-item-wrap" key={item.id || item.url || item.label}>
      <Link
        className={`nav-link ${isActive(item) ? 'is-active' : ''}`}
        to={item.url || item.to || '#'}
        onClick={onNavigate}
      >
        {item.label}
      </Link>
      {Array.isArray(item.children) && item.children.length > 0 && (
        <div className="nav-dropdown">
          <MenuItems
            items={item.children}
            isActive={isActive}
            onNavigate={onNavigate}
          />
        </div>
      )}
    </div>
  ))
}

export default function Layout({
  children,
  maintenanceMode = false,
  maintenanceMessage = ''
}) {
  const { path, hash } = useRouter()

  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  const [navItems, setNavItems] = useState(FALLBACK_NAV)
  const [siteSettings, setSiteSettings] = useState({
    logoUrl: '/assets/logo.png',
    siteName: '46Spaces'
  })
  const [homeSection, setHomeSection] = useState(hash || 'home')

  useEffect(() => {
    fetch('/api/menus', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.header?.length) setNavItems(withoutJournal(data.header))
      })
      .catch(() => {})

    fetch('/api/settings', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setSiteSettings((v) => ({ ...v, ...data }))
          if (data.faviconUrl) {
            let icon = document.querySelector('link[rel="icon"]')
            if (!icon) {
              icon = document.createElement('link')
              icon.rel = 'icon'
              document.head.appendChild(icon)
            }
            icon.href = data.faviconUrl
          }
        }
      })
      .catch(() => {})
  }, [])

  const year = new Date().getFullYear()
  const currentPath = (path || '/').split('?')[0].split('#')[0] || '/'
  const onHome = currentPath === '/'
  const resolvedHomeSection = homeSection || hash || 'home'

  useEffect(() => {
    if (!onHome) return undefined

    setHomeSection(hash || 'home')

    const onSection = (event) => {
      setHomeSection(event.detail || 'home')
    }

    window.addEventListener('homesection', onSection)

    return () => window.removeEventListener('homesection', onSection)
  }, [onHome, hash])

  const isActive = (item) => {
    const target = item.url || item.to || '#'
    const label = (item.label || '').toLowerCase()
    const section = navTargetSection(item)

    if (onHome && section) {
      return resolvedHomeSection === section
    }

    if (target === '/' || label === 'home') {
      return currentPath === '/'
    }

    if (target === '/#blogs' || label === 'journal') {
      return (
        currentPath === '/blog' || currentPath.startsWith('/blog/')
      )
    }

    const pathOnly = (target.split('#')[0] || '/').replace(/\/$/, '') || '/'

    return (
      currentPath === pathOnly || currentPath.startsWith(`${pathOnly}/`)
    )
  }

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20)

      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight

      setProgress(maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()

    return () => window.removeEventListener('scroll', onScroll)
  }, [path])

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)

    return () => document.body.classList.remove('menu-open')
  }, [menuOpen])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('keydown', onKey)

    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [path])

  const closeMenu = () => setMenuOpen(false)
  const office = siteSettings.address || FOOTER_DEFAULTS.address
  const phone = siteSettings.contactPhone || FOOTER_DEFAULTS.phone
  const email = siteSettings.contactEmail || FOOTER_DEFAULTS.email
  const instagram = instagramLink(siteSettings.instagram)
  const linkedinHref = socialHref(siteSettings.linkedin, 'linkedin.com/in')
  const facebookHref = socialHref(siteSettings.facebook, 'facebook.com')
  const siteName = siteSettings.siteName || '46Spaces'

  return (
    <>
      {maintenanceMode && (
        <div className="maintenance-banner" role="status">
          <span>
            {maintenanceMessage ||
              'We are making a few updates. The site remains available — thank you for your patience.'}
          </span>
        </div>
      )}

      <div
        className="mobile-progress"
        aria-hidden="true"
        style={{ width: `${progress}%` }}
      />

      <header
        className={`site-header ${scrolled ? 'is-scrolled' : ''} ${
          maintenanceMode ? 'has-maintenance' : ''
        }`}
      >
        <Link className="brand" to="/" aria-label="46Spaces home">
          <img
            className="brand-logo"
            src={siteSettings.logoUrl || '/assets/logo.png'}
            alt={siteSettings.siteName || '46Spaces'}
          />
        </Link>

        <nav className="header-links" aria-label="Main navigation">
          <MenuItems items={navItems} isActive={isActive} />
        </nav>

        <button
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobileMenu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? 'Close ' : 'Menu '}
          <span>{menuOpen ? '×' : '+'}</span>
        </button>
      </header>

      <nav
        className={`mobile-menu ${menuOpen ? 'is-open' : ''}`}
        id="mobileMenu"
        aria-label="Mobile navigation"
      >
        <MenuItems
          items={navItems}
          isActive={isActive}
          onNavigate={closeMenu}
        />

        <p className="eyebrow">Land · Ideas · Possibility</p>
      </nav>

      {children}

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <Link className="footer-wordmark" to="/" aria-label={`${siteName} home`}>
              <img
                className="footer-logo"
                src={siteSettings.logoUrl || '/assets/logo.png'}
                alt={siteName}
              />
            </Link>
            <p className="footer-tagline">Spaces, Redefined.</p>
          </div>

          <div className="footer-divider" aria-hidden="true" />

          <div className="footer-details">
            <div className="footer-row">
              <span className="footer-label">Office</span>
              <p className="footer-value">
                <FooterLines value={office} />
              </p>
            </div>
            <div className="footer-row">
              <span className="footer-label">Call</span>
              <p className="footer-value">
                <a href={telHref(phone)}>{phone}</a>
              </p>
            </div>
            <div className="footer-row">
              <span className="footer-label">Write</span>
              <p className="footer-value">
                <a href={`mailto:${email}`}>{email}</a>
              </p>
            </div>
            <div className="footer-row">
              <span className="footer-label">Follow</span>
              <p className="footer-value footer-socials">
                <a
                  className="footer-follow"
                  href={instagram.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  <InstagramIcon />
                  <span>{instagram.handle}</span>
                </a>
                {linkedinHref ? (
                  <a
                    className="footer-follow"
                    href={linkedinHref}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <LinkedInIcon />
                    <span>LinkedIn</span>
                  </a>
                ) : null}
                {facebookHref ? (
                  <a
                    className="footer-follow"
                    href={facebookHref}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FacebookIcon />
                    <span>Facebook</span>
                  </a>
                ) : null}
              </p>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {year} {siteName}. All rights reserved.{' '}
            <Link to="/privacy">Privacy</Link>
            {' · '}
            <Link to="/terms">Terms</Link>
          </p>
        </div>
      </footer>
    </>
  )
}

import { NavLink, useLocation } from 'react-router-dom'
import { usePortal } from '../../context/PortalContext'
import { getDemoMember } from '../../lib/demoMember'
import { useTranslation } from '../../lib/i18n'
import { LOCALES } from '../../lib/i18n/localeHelpers'

/** Primary care navigation — benefits live under /more */
const NAV_ITEMS = [
  { to: '/', key: 'home', end: true },
  { to: '/appointments', key: 'appointments', end: false },
  { to: '/digital-health', key: 'digitalHealth', end: false },
  { to: '/more', key: 'more', end: false },
] as const

const MORE_ACTIVE_PREFIXES = [
  '/more',
  '/coverage',
  '/claims',
  '/services',
  '/top-up',
  '/contact',
  '/profile',
  '/plans',
]

function EbSolutionsLogo() {
  return (
    <svg width="34" height="32" viewBox="0 0 40 36" fill="none" aria-hidden="true">
      <circle cx="14" cy="10" r="5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 28c0-6 3-10 6-10s6 4 6 10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="26" cy="10" r="5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M20 28c0-6 3-10 6-10s6 4 6 10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export function PortalHeader() {
  const member = getDemoMember()
  const { locale, setLocale } = usePortal()
  const { t } = useTranslation()
  const location = useLocation()

  const isMoreActive =
    location.pathname === '/more' ||
    MORE_ACTIVE_PREFIXES.some(
      (p) => p !== '/more' && location.pathname.startsWith(p)
    )

  return (
    <header className="portal-header" role="banner">
      <div className="portal-header-inner">
        <NavLink to="/" className="portal-brand" aria-label={t('header.brandAria')}>
          <div className="brand-logo">
            <EbSolutionsLogo />
          </div>
          <div>
            <span className="brand-name">EB Solutions</span>
            <span className="brand-tag">{t('header.brandTag')}</span>
          </div>
        </NavLink>

        <nav className="portal-nav" aria-label={t('nav.mainNav')}>
          <ul className="nav-list">
            {NAV_ITEMS.map(({ to, key, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) => {
                    const active = key === 'more' ? isMoreActive : isActive
                    return `nav-link nav-link--${key}${active ? ' active' : ''}`
                  }}
                >
                  {({ isActive }) => {
                    const active = key === 'more' ? isMoreActive : isActive
                    return (
                      <span aria-current={active ? 'page' : undefined}>
                        {t(`nav.${key}`)}
                      </span>
                    )
                  }}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="portal-header-actions">
          <div className="lang-switcher" role="group" aria-label={t('common.language')}>
            {LOCALES.map(({ id, label }, index) => (
              <span key={id} className="lang-switcher-item">
                {index > 0 && <span className="lang-divider" aria-hidden="true">|</span>}
                <button
                  type="button"
                  className={locale === id ? 'active' : ''}
                  aria-pressed={locale === id}
                  onClick={() => setLocale(id)}
                >
                  {label}
                </button>
              </span>
            ))}
          </div>
          <div
            className="portal-user"
            aria-label={`${member.firstName} ${member.lastName}`}
          >
            <span className="user-name">
              {member.firstName} {member.lastName}
            </span>
            <div className="user-avatar" aria-hidden="true">
              {member.firstName[0]}
              {member.lastName[0]}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

import { NavLink } from 'react-router-dom'
import { useConversation } from '../../context/ConversationContext'
import { useTranslation } from '../../lib/i18n'
import { BOTTOM_NAV_ROUTES, IconAssistant } from './BottomNavIcons'

export function BottomNav() {
  const { openAssistant, assistantOpen, hasUnreadAssistant } = useConversation()
  const { t } = useTranslation()

  return (
    <nav className="bottom-nav bottom-nav--companion" aria-label={t('nav.primaryNav')}>
      <ul className="bottom-nav-list">
        {BOTTOM_NAV_ROUTES.slice(0, 2).map(({ id, to, end, Icon }) => (
          <li key={id} className={`bottom-nav-item bottom-nav-item--${id}`}>
            <NavLink
              to={to}
              end={end}
              title={t(`nav.${id}`)}
              className={({ isActive }) =>
                `bottom-nav-link${isActive ? ' bottom-nav-link--active' : ''}`
              }
              aria-label={t(`nav.${id}`)}
            >
              {({ isActive }) => (
                <>
                  <span className="bottom-nav-icon-wrap" aria-hidden="true">
                    <Icon className="bottom-nav-icon" />
                    {isActive && <span className="bottom-nav-active-indicator" />}
                  </span>
                  <span className="bottom-nav-label">{t(`nav.${id}Short`)}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}

        <li className="bottom-nav-item bottom-nav-item--assistant">
          <button
            type="button"
            className={`bottom-nav-link bottom-nav-link--assistant${assistantOpen ? ' bottom-nav-link--active' : ''}`}
            onClick={() => openAssistant()}
            aria-label={t('nav.assistant')}
            aria-expanded={assistantOpen}
            aria-controls="assistant-sheet"
          >
            <span className="bottom-nav-icon-wrap bottom-nav-icon-wrap--assistant" aria-hidden="true">
              <IconAssistant className="bottom-nav-icon" />
              {hasUnreadAssistant && <span className="bottom-nav-unread" aria-hidden="true" />}
            </span>
            <span className="bottom-nav-label bottom-nav-label--assistant">
              {t('nav.assistantShort')}
            </span>
          </button>
        </li>

        {BOTTOM_NAV_ROUTES.slice(2).map(({ id, to, end, Icon }) => (
          <li key={id} className={`bottom-nav-item bottom-nav-item--${id}`}>
            <NavLink
              to={to}
              end={end}
              title={t(`nav.${id}`)}
              className={({ isActive }) =>
                `bottom-nav-link${isActive ? ' bottom-nav-link--active' : ''}`
              }
              aria-label={t(`nav.${id}`)}
            >
              {({ isActive }) => (
                <>
                  <span className="bottom-nav-icon-wrap" aria-hidden="true">
                    <Icon className="bottom-nav-icon" />
                    {isActive && <span className="bottom-nav-active-indicator" />}
                  </span>
                  <span className="bottom-nav-label">{t(`nav.${id}Short`)}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

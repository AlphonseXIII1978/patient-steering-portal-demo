import { Outlet, useLocation } from 'react-router-dom'
import { PortalHeader } from './PortalHeader'
import { BottomNav } from './BottomNav'
import { AssistantSheet } from '../conversation/AssistantSheet'
import { useConversation } from '../../context/ConversationContext'
import { useTranslation } from '../../lib/i18n'

export function PortalLayout() {
  const { t } = useTranslation()
  const { assistantOpen } = useConversation()
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <div className={`app app--companion${assistantOpen ? ' app--assistant-open' : ''}`}>
      <a href="#main-content" className="skip-link">
        {t('common.skipToMain')}
      </a>
      <a href="#assistant-sheet" className="skip-link">
        {t('conversational.skipToChat')}
      </a>

      <PortalHeader />

      <main
        id="main-content"
        className={`portal-main portal-main--companion${isHome ? ' portal-main--with-hero' : ''}${assistantOpen ? ' portal-main--sheet-open' : ''}`}
        tabIndex={-1}
      >
        <Outlet />
      </main>

      <footer className="portal-footer portal-footer--companion" role="contentinfo">
        <p>{t('footer.line1')}</p>
        <p className="footer-accessibility">
          {t('footer.help')}{' '}
          <a href="tel:+3318005550100">+33 1 800 555 0100</a>
          {' '}
          · {t('footer.emergency')} <strong>15</strong> {t('common.or')}{' '}
          <strong>112</strong>
        </p>
      </footer>

      <AssistantSheet />
      <BottomNav />
    </div>
  )
}

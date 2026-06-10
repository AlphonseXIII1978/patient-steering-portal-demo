import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { useConversation } from '../context/ConversationContext'
import { useTranslation } from '../lib/i18n'

export function DigitalHealthPage() {
  const { t } = useTranslation()
  const { openAssistant } = useConversation()

  return (
    <div className="portal-page">
      <PageHeader
        title={t('pages.digitalHealth.title')}
        description={t('pages.digitalHealth.description')}
        badge={t('pages.digitalHealth.badge')}
      />
      <article className="digital-health-program-card digital-health-program-card--featured">
        <span className="digital-health-program-badge">{t('digitalHealth.programBadge')}</span>
        <h2>{t('digitalHealth.fluTitle')}</h2>
        <p>{t('digitalHealth.fluTeaser')}</p>
        <Link to="/digital-health/program" className="btn btn-primary">
          {t('digitalHealth.programCta')}
        </Link>
      </article>
      <div className="digital-health-grid">
        <Link to="/teleconsult" className="digital-health-card digital-health-card--teleconsult">
          <strong>{t('teleconsult.tileTitle')}</strong>
          <span>{t('teleconsult.tileHint')}</span>
        </Link>
        <button type="button" className="digital-health-card digital-health-card--primary" onClick={openAssistant}>
          <strong>{t('conversational.title')}</strong>
          <span>{t('pages.digitalHealth.assistantHint')}</span>
        </button>
        <Link to="/providers/search" className="digital-health-card digital-health-card--map">
          <strong>{t('map.title')}</strong>
          <span>{t('map.shortHint')}</span>
        </Link>
        <Link to="/services" className="digital-health-card digital-health-card--services">
          <strong>{t('more.services')}</strong>
          <span>{t('more.servicesHint')}</span>
        </Link>
      </div>
    </div>
  )
}

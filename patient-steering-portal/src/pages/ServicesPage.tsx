import { Link } from 'react-router-dom'
import { useState, useMemo, useEffect, useRef } from 'react'
import { usePortal } from '../context/PortalContext'
import { useAskAI } from '../hooks/useAskAI'
import { useTranslation } from '../lib/i18n'
import { overlayService } from '../lib/i18n/localizedContent'
import { PageHeader } from '../components/ui/PageHeader'
import {
  getEligibleServices,
  getServiceRecommendations,
  getPrimaryContract,
  getWellnessContract,
} from '../lib/benefitsData'
import { planDetailPath } from '../lib/plans'

const CATEGORIES = [
  'All',
  'Telemedicine',
  'Mental Health',
  'Preventive',
  'Wellness',
  'International',
  'Care Navigation',
  'Optical',
  'Dental',
] as const

export function ServicesPage() {
  const openChatWithPrompt = useAskAI()
  const { locale } = usePortal()
  const { t, tc } = useTranslation()
  const services = getEligibleServices()
  const recommendations = useMemo(() => getServiceRecommendations(locale), [locale])
  const primary = getPrimaryContract()
  const wellness = getWellnessContract()

  const [category, setCategory] = useState<string>('All')
  const [accessModal, setAccessModal] = useState<string | null>(null)

  const filtered = useMemo(
    () =>
      category === 'All'
        ? services
        : services.filter((s) => s.category === category),
    [services, category]
  )

  const selectedService = services.find((s) => s.serviceId === accessModal)

  return (
    <div className="page services-page">
      <PageHeader
        badge={t('services.badge')}
        title={t('services.title')}
        description={t('services.description', { product: primary.productName })}
        actions={
          <div className="page-header-action-group">
            {wellness && (
              <Link to={planDetailPath('wellness-pack')} className="btn btn-secondary">
                {wellness.productName}
              </Link>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openChatWithPrompt('What services do you recommend for me?')}
            >
              {t('services.getRecommendations')}
            </button>
          </div>
        }
      />

      {recommendations.length > 0 && (
        <section className="services-rec-banner" aria-labelledby="rec-banner-heading">
          <h2 id="rec-banner-heading" className="visually-hidden">
            {t('services.recommendedHidden')}
          </h2>
          <div className="rec-banner-inner">
            <span className="rec-banner-label">{t('common.recommendedForYou')}</span>
            <ul className="rec-banner-list">
              {recommendations.map((rec) => (
                <li key={rec.name}>
                  <button
                    type="button"
                    className="rec-banner-item"
                    onClick={() =>
                      rec.serviceId
                        ? setAccessModal(rec.serviceId)
                        : openChatWithPrompt('What is the status of my claims?')
                    }
                  >
                    <strong>{rec.name}</strong>
                    <span>{rec.reason}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <div className="services-toolbar">
        <div
          className="category-tabs"
          role="tablist"
          aria-label={t('services.filterCategory')}
        >
          {CATEGORIES.filter(
            (cat) => cat === 'All' || services.some((s) => s.category === cat)
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              id={`tab-${cat}`}
              aria-selected={category === cat}
              aria-controls="services-panel"
              className={`category-tab${category === cat ? ' category-tab--active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {tc(cat)}
            </button>
          ))}
        </div>
        <p className="services-count" aria-live="polite">
          {t('services.countAvailable', { count: filtered.length })}
        </p>
      </div>

      <section
        id="services-panel"
        role="tabpanel"
        aria-labelledby={`tab-${category}`}
        className="services-grid"
      >
        {filtered.map((service) => (
          <article key={service.serviceId} className="service-card">
            <header className="service-card-header">
              <span className="service-category">{tc(service.category)}</span>
              <h3 className="service-name">{service.name}</h3>
            </header>
            <p className="service-desc">{service.description}</p>
            <dl className="service-meta">
              {service.copay && (
                <div>
                  <dt>{t('common.copay')}</dt>
                  <dd>{service.copay}</dd>
                </div>
              )}
              {'coverageLimit' in service && service.coverageLimit && (
                <div>
                  <dt>{t('common.limitLabel')}</dt>
                  <dd>{service.coverageLimit as string}</dd>
                </div>
              )}
              {'sessionsPerYear' in service && service.sessionsPerYear && (
                <div>
                  <dt>{t('common.sessions')}</dt>
                  <dd>
                    {service.sessionsPerYear as number}
                    {t('common.perYear')}
                  </dd>
                </div>
              )}
            </dl>
            {'recommendedFor' in service && service.recommendedFor && (
              <p className="service-for">
                <span className="service-for-label">{t('common.goodFor')}</span>{' '}
                {(service.recommendedFor as string[]).slice(0, 2).join(', ')}
              </p>
            )}
            <div className="service-card-actions">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setAccessModal(service.serviceId)}
              >
                {t('services.accessService')}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => openChatWithPrompt(`Tell me more about ${service.name}`)}
              >
                {t('common.askAI')}
              </button>
            </div>
          </article>
        ))}
      </section>

      {selectedService && (
        <ServiceAccessModal
          service={selectedService}
          onClose={() => setAccessModal(null)}
          onAskAI={openChatWithPrompt}
        />
      )}
    </div>
  )
}

function ServiceAccessModal({
  service,
  onClose,
  onAskAI,
}: {
  service: ReturnType<typeof getEligibleServices>[number]
  onClose: () => void
  onAskAI: (prompt: string) => void
}) {
  const { locale } = usePortal()
  const { t } = useTranslation()
  const localized = overlayService(locale, service.serviceId, service)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <h2 id="modal-title">{localized.name}</h2>
          <button
            ref={closeRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t('services.closeDialog')}
          >
            ✕
          </button>
        </header>
        <div className="modal-body">
          <p>{localized.description}</p>
          <dl className="modal-meta">
            <div>
              <dt>{t('services.howToAccess')}</dt>
              <dd>{localized.accessMethod}</dd>
            </div>
            {service.copay && (
              <div>
                <dt>{t('common.copay')}</dt>
                <dd>{service.copay}</dd>
              </div>
            )}
          </dl>
          {'notFor' in service && service.notFor && (
            <div className="alert alert-info" role="note">
              <strong>{t('common.notFor')}</strong>{' '}
              {(service.notFor as string[]).join(' · ')}
            </div>
          )}
          <p className="form-hint">{t('services.prototypeHint')}</p>
        </div>
        <footer className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {t('common.gotIt')}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              onClose()
              onAskAI(`How do I access ${service.name}?`)
            }}
          >
            {t('common.askAIForHelp')}
          </button>
        </footer>
      </div>
    </div>
  )
}

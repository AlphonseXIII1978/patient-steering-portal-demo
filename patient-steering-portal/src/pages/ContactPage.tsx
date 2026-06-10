import { useState, type FormEvent } from 'react'
import { usePortal } from '../context/PortalContext'
import { useAskAI } from '../hooks/useAskAI'
import { useProfile } from '../context/ProfileContext'
import { useTranslation } from '../lib/i18n'
import { PageHeader } from '../components/ui/PageHeader'
import { ConsultationBooking } from '../components/contact/ConsultationBooking'
import {
  ADVISOR,
  BRANCH,
  MEMBER_SERVICES_PHONE,
  advisorRole,
  advisorCompany,
  branchName,
  branchHours,
  type RequestTopic,
} from '../lib/contactAdvisor'

const REQUEST_TOPICS: RequestTopic[] = [
  'general',
  'contractChange',
  'claimSupport',
  'coverageQuestion',
  'other',
]

export function ContactPage() {
  const openChatWithPrompt = useAskAI()
  const { locale } = usePortal()
  const { profile } = useProfile()
  const { t } = useTranslation()

  const [requestTopic, setRequestTopic] = useState<RequestTopic>('general')
  const [requestMessage, setRequestMessage] = useState('')
  const [contactMethod, setContactMethod] = useState<'email' | 'phone'>('email')
  const [requestSent, setRequestSent] = useState(false)

  const advisorRoleLabel = advisorRole(locale)
  const branchNameLabel = branchName(locale)
  const branchHoursLabel = branchHours(locale)
  const advisorCompanyLabel = advisorCompany(locale)
  const advisorInitials = `${ADVISOR.firstName[0]}${ADVISOR.lastName[0]}`

  const submitRequest = (e: FormEvent) => {
    e.preventDefault()
    if (!requestMessage.trim()) return
    setRequestSent(true)
    setRequestMessage('')
    window.setTimeout(() => setRequestSent(false), 4000)
  }

  return (
    <div className="page contact-page">
      <PageHeader
        badge={t('contact.badge')}
        title={t('contact.title')}
        description={t('contact.description')}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openChatWithPrompt('How do I contact member services or escalate to a human?')}
          >
            {t('contact.askAssistant')}
          </button>
        }
      />

      {requestSent && (
        <p className="contact-saved-banner" role="status">
          {t('contact.requestSent')}
        </p>
      )}

      <div className="contact-layout">
        <aside className="contact-sidebar">
          <section className="card contact-advisor-card" aria-labelledby="advisor-heading">
            <h2 id="advisor-heading" className="visually-hidden">
              {t('contact.yourAdvisor')}
            </h2>
            <div className="contact-advisor-header">
              <div className="contact-advisor-avatar" aria-hidden="true">
                {advisorInitials}
              </div>
              <div>
                <p className="contact-advisor-company">
                  {advisorCompanyLabel}
                </p>
                <h3 className="contact-advisor-name">
                  {ADVISOR.firstName} {ADVISOR.lastName}
                </h3>
                <p className="contact-advisor-role">{advisorRoleLabel}</p>
              </div>
            </div>
            <dl className="contact-info-list">
              <div>
                <dt>{t('contact.email')}</dt>
                <dd>
                  <a href={`mailto:${ADVISOR.email}`}>{ADVISOR.email}</a>
                </dd>
              </div>
              <div>
                <dt>{t('contact.officePhone')}</dt>
                <dd>
                  <a href={`tel:${ADVISOR.phone.replace(/\s/g, '')}`}>{ADVISOR.phone}</a>
                </dd>
              </div>
              <div>
                <dt>{t('contact.mobile')}</dt>
                <dd>
                  <a href={`tel:${ADVISOR.mobile.replace(/\s/g, '')}`}>{ADVISOR.mobile}</a>
                </dd>
              </div>
              <div>
                <dt>{t('contact.languages')}</dt>
                <dd>{ADVISOR.languages.join(' · ')}</dd>
              </div>
              <div>
                <dt>{t('contact.memberServices')}</dt>
                <dd>
                  <a href={`tel:${MEMBER_SERVICES_PHONE.replace(/\s/g, '')}`}>
                    {MEMBER_SERVICES_PHONE}
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <section className="card contact-branch-card" aria-labelledby="branch-heading">
            <h2 id="branch-heading" className="card-title">
              {t('contact.branchOffice')}
            </h2>
            <p className="contact-branch-name">{branchNameLabel}</p>
            <address className="contact-branch-address">
              {BRANCH.street}
              <br />
              {BRANCH.postalCode} {BRANCH.city}, {BRANCH.country}
            </address>
            <p className="contact-branch-hours">
              <span className="contact-branch-hours-label">{t('contact.openingHours')}</span>
              {branchHoursLabel}
            </p>
            <a
              href={BRANCH.mapsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm contact-map-link"
            >
              {t('contact.openInMaps')}
            </a>
          </section>
        </aside>

        <div className="contact-main">
          <section className="card contact-map-card" aria-labelledby="map-heading">
            <h2 id="map-heading" className="card-title">
              {t('contact.findUs')}
            </h2>
            <p className="contact-map-desc">{t('contact.mapDesc')}</p>
            <div className="contact-map-wrap">
              <iframe
                title={t('contact.mapTitle')}
                src={BRANCH.mapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </section>

          <section className="card" aria-labelledby="request-heading">
            <h2 id="request-heading" className="card-title">
              {t('contact.requestForm')}
            </h2>
            <p className="contact-section-desc">{t('contact.requestFormDesc')}</p>
            <form className="profile-form contact-request-form" onSubmit={submitRequest}>
              <div className="profile-form-grid">
                <div className="profile-field">
                  <span>{t('contact.yourName')}</span>
                  <input
                    type="text"
                    readOnly
                    value={`${profile.firstName} ${profile.lastName}`}
                  />
                </div>
                <div className="profile-field">
                  <span>{t('contact.yourEmail')}</span>
                  <input type="email" readOnly value={profile.email} />
                </div>
                <label className="profile-field profile-field--full">
                  {t('contact.requestTopic')}
                  <select
                    value={requestTopic}
                    onChange={(e) => setRequestTopic(e.target.value as RequestTopic)}
                  >
                    {REQUEST_TOPICS.map((topic) => (
                      <option key={topic} value={topic}>
                        {t(`contact.topics.${topic}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <fieldset className="profile-field profile-field--full contact-method-fieldset">
                  <legend>{t('contact.preferredContact')}</legend>
                  <div className="contact-method-options">
                    <label className="contact-method-option">
                      <input
                        type="radio"
                        name="contactMethod"
                        value="email"
                        checked={contactMethod === 'email'}
                        onChange={() => setContactMethod('email')}
                      />
                      {t('contact.methodEmail')}
                    </label>
                    <label className="contact-method-option">
                      <input
                        type="radio"
                        name="contactMethod"
                        value="phone"
                        checked={contactMethod === 'phone'}
                        onChange={() => setContactMethod('phone')}
                      />
                      {t('contact.methodPhone')}
                    </label>
                  </div>
                </fieldset>
                <label className="profile-field profile-field--full">
                  {t('contact.message')}
                  <textarea
                    required
                    rows={4}
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    placeholder={t('contact.messagePlaceholder')}
                  />
                </label>
              </div>
              <div className="profile-form-actions">
                <button type="submit" className="btn btn-primary">
                  {t('contact.sendRequest')}
                </button>
              </div>
            </form>
          </section>

          <section
            id="booking"
            className="card contact-booking-section"
            aria-labelledby="booking-heading"
          >
            <h2 id="booking-heading" className="card-title">
              {t('contact.bookConsultation')}
            </h2>
            <p className="contact-section-desc">{t('contact.bookConsultationDesc')}</p>
            <ConsultationBooking />
          </section>
        </div>
      </div>
    </div>
  )
}

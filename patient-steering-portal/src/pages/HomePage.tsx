import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCareJourney } from '../context/CareJourneyContext'
import { HeroBenefitChips } from '../components/home/HeroBenefitChips'
import { MutuelleCardModal } from '../components/home/MutuelleCardModal'
import { WellnessMileageModal } from '../components/home/WellnessMileageModal'
import { JourneyStrip } from '../components/shared/JourneyStrip'
import {
  getDemoEmployee,
  getPrimaryContract,
  getWellnessMileage,
} from '../lib/benefitsData'
import { getDemoMember } from '../lib/demoMember'
import { countPendingFollowUps } from '../lib/followUpEngine'
import { useTranslation } from '../lib/i18n'

export function HomePage() {
  const member = getDemoMember()
  const employee = getDemoEmployee()
  const primaryContract = getPrimaryContract()
  const { appointments, triage, followUps } = useCareJourney()
  const { t, locale, formatDate, greeting: greet } = useTranslation()
  const pendingFollowUps = useMemo(
    () => countPendingFollowUps(appointments, followUps, locale),
    [appointments, followUps, locale]
  )

  const quickActions = useMemo(
    () => [
      {
        to: '/symptom-checker',
        label: t('home.shortcutSymptoms'),
        hint: t('home.shortcutSymptomsHint'),
        icon: '🩺',
        variant: 'primary' as const,
      },
      {
        to: '/providers/search',
        label: t('home.shortcutMap'),
        hint: t('home.shortcutMapHint'),
        icon: '📍',
        variant: 'map' as const,
      },
      {
        to: '/appointments',
        label: t('home.shortcutAppointments'),
        hint: t('home.shortcutAppointmentsHint'),
        icon: '📅',
        variant: 'appointments' as const,
      },
      {
        to: '/more',
        label: t('home.shortcutPlan'),
        hint: t('home.shortcutPlanHint'),
        icon: '📋',
        variant: 'plan' as const,
      },
    ],
    [t]
  )
  const [wellnessMileageOpen, setWellnessMileageOpen] = useState(false)
  const [cardModalOpen, setCardModalOpen] = useState(false)
  const wellnessMileage = useMemo(() => getWellnessMileage(locale), [locale])
  const upcoming = appointments.filter((a) => a.status === 'confirmed').slice(0, 3)

  return (
    <div className="portal-page portal-page--home">
      <header className="home-hero" aria-labelledby="home-greeting">
        <div className="home-hero__bg" aria-hidden="true">
          <span className="home-hero__orb home-hero__orb--1" />
          <span className="home-hero__orb home-hero__orb--2" />
        </div>
        <div className="home-hero__inner">
          <div className="home-hero__copy">
            <div className="home-hero__meta">
              <p className="home-hero__date">{formatDate()}</p>
              <span className="home-hero__plan">{member.planLabel}</span>
            </div>
            <h1 id="home-greeting" className="home-hero__title">
              {greet()}, {member.firstName}
            </h1>
          </div>
          <HeroBenefitChips
            mileage={wellnessMileage}
            employee={employee}
            onMileageOpen={() => setWellnessMileageOpen(true)}
            onMedicalOpen={() => setCardModalOpen(true)}
          />
        </div>
      </header>

      <div className="home-body">
        <section className="home-products" aria-labelledby="home-products-heading">
          <h2 id="home-products-heading" className="home-section-title">
            {t('home.productsTitle')}
          </h2>
          <div className="home-products__grid">
            <Link to="/teleconsult" className="home-product-card home-product-card--teleconsult">
              <span className="home-product-card__badge">{t('home.productTeleconsultBadge')}</span>
              <strong className="home-product-card__title">{t('home.productTeleconsult')}</strong>
              <p className="home-product-card__desc">{t('home.productTeleconsultDesc')}</p>
              <span className="home-product-card__cta">{t('home.productTeleconsultCta')} →</span>
            </Link>
            <Link to="/appointments/book" className="home-product-card home-product-card--booking">
              <span className="home-product-card__badge">{t('home.productBookingBadge')}</span>
              <strong className="home-product-card__title">{t('home.productBooking')}</strong>
              <p className="home-product-card__desc">{t('home.productBookingDesc')}</p>
              <span className="home-product-card__cta">{t('home.productBookingCta')} →</span>
            </Link>
          </div>
        </section>

        {pendingFollowUps > 0 && (
          <Link to="/follow-up" className="home-followup-nudge" role="status">
            <span className="home-followup-nudge__icon" aria-hidden="true">🔔</span>
            <span className="home-followup-nudge__copy">
              <strong>{t('home.followUpNudgeTitle', { count: pendingFollowUps })}</strong>
              <span>{t('home.followUpNudgeHint')}</span>
            </span>
            <span className="home-followup-nudge__arrow" aria-hidden="true">→</span>
          </Link>
        )}

        <section className="home-journey-card" aria-labelledby="home-journey-heading">
          <div className="home-journey-card__head">
            <h2 id="home-journey-heading" className="home-section-title home-journey-card__title">
              {t('home.journeyTitle')}
            </h2>
            <p className="home-journey-card__hint">{t('home.journeyHint')}</p>
          </div>
          <JourneyStrip variant="timeline" />
          {triage && (
            <p className="home-journey-card__triage" role="status">
              {t('conversational.screenTriageLine', { specialty: triage.specialtyLabel })}
            </p>
          )}
        </section>

        <section className="home-quick-actions" aria-label={t('home.shortcutsLabel')}>
          <ul className="home-quick-actions__list">
            {quickActions.map((action) => (
              <li key={action.to}>
                <Link
                  to={action.to}
                  className={`home-quick-action home-quick-action--${action.variant}`}
                >
                  <span className="home-quick-action__icon" aria-hidden="true">
                    {action.icon}
                  </span>
                  <span className="home-quick-action__copy">
                    <span className="home-quick-action__label">{action.label}</span>
                    <span className="home-quick-action__hint">{action.hint}</span>
                  </span>
                  <span className="home-quick-action__arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="home-grid">
          <section className="home-panel" aria-labelledby="upcoming-home-heading">
            <h2 id="upcoming-home-heading" className="home-section-title home-panel__title">
              {t('home.upcomingLabel')}
            </h2>
            {upcoming.length === 0 ? (
              <p className="home-panel__empty">{t('home.upcomingEmpty')}</p>
            ) : (
              <ul className="home-panel__list">
                {upcoming.map((apt) => (
                  <li key={apt.appointmentId}>
                    <Link to="/appointments" className="home-panel__link">
                      <span className="home-panel__link-date">
                        {apt.date} · {apt.time}
                      </span>
                      <span className="home-panel__link-provider">{apt.providerName}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            className="home-panel home-panel--soft"
            aria-labelledby="plan-home-heading"
          >
            <h2 id="plan-home-heading" className="home-section-title home-panel__title">
              {t('home.planStripLabel')}
            </h2>
            <p className="home-panel__empty">{t('home.planStripNote')}</p>
            <Link to="/more" className="home-panel__cta">
              {t('home.planStripCta')}
            </Link>
          </section>
        </div>
      </div>

      <WellnessMileageModal
        open={wellnessMileageOpen}
        onClose={() => setWellnessMileageOpen(false)}
        mileage={wellnessMileage}
      />
      <MutuelleCardModal
        open={cardModalOpen}
        onClose={() => setCardModalOpen(false)}
        employee={employee}
        primaryContract={primaryContract}
      />
    </div>
  )
}

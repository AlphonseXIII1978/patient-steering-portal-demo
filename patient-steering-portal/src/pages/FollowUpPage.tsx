import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { useCareJourney } from '../context/CareJourneyContext'
import { usePortal } from '../context/PortalContext'
import { buildFollowUpItems } from '../lib/followUpEngine'
import { getSpecialtyLabel } from '../lib/careData'
import { useTranslation } from '../lib/i18n'
import type { FollowUpItem } from '../types'

function AuthorizationCard({ item }: { item: FollowUpItem }) {
  const { t } = useTranslation()
  const { locale } = usePortal()
  const { requestAuthorization } = useCareJourney()
  const auth = item.authorization
  if (!auth) return null

  const apt = item.appointment

  return (
    <article className={`followup-card followup-card--auth followup-card--auth-${auth.status}`}>
      <div className="followup-card__head">
        <span className="followup-card__kind followup-card__kind--auth">
          {t('followUp.kindAuthorization')}
        </span>
        <span className={`status-pill status-pill--auth-${auth.status}`}>
          {t(`followUp.authStatus.${auth.status}`)}
        </span>
      </div>
      <h3 className="followup-card__title">
        {getSpecialtyLabel(apt.specialtyId, locale)} — {apt.providerName}
      </h3>
      <p className="followup-card__meta">
        {apt.date} · {apt.time} · {t(`booking.channel.${apt.channel}`)}
      </p>
      {auth.status === 'required' && (
        <>
          <p className="followup-card__body">
            {t('followUp.authLead', { days: auth.leadTimeBusinessDays })}
          </p>
          <p className="followup-card__penalty">{auth.penaltyIfMissing}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => requestAuthorization(apt.appointmentId)}
          >
            {t('followUp.authRequestCta')}
          </button>
        </>
      )}
      {auth.status === 'requested' && (
        <p className="followup-card__body followup-card__body--progress" role="status">
          {t('followUp.authRequested')}
        </p>
      )}
      {auth.status === 'approved' && (
        <p className="followup-card__body followup-card__body--approved" role="status">
          {t('followUp.authApproved')}
        </p>
      )}
    </article>
  )
}

function ReminderCard({ item }: { item: FollowUpItem }) {
  const { t } = useTranslation()
  const { locale } = usePortal()
  const apt = item.appointment

  return (
    <article className="followup-card followup-card--reminder">
      <div className="followup-card__head">
        <span className="followup-card__kind">{t('followUp.kindReminder')}</span>
      </div>
      <h3 className="followup-card__title">{apt.providerName}</h3>
      <p className="followup-card__meta">
        {apt.date} · {apt.time} · {t(`booking.channel.${apt.channel}`)} ·{' '}
        {getSpecialtyLabel(apt.specialtyId, locale)}
      </p>
      <ul className="followup-checklist">
        <li>{t('followUp.reminderPrep1')}</li>
        <li>{t('followUp.reminderPrep2')}</li>
      </ul>
      <Link to="/appointments" className="btn btn-secondary btn-sm">
        {t('followUp.reminderManage')}
      </Link>
    </article>
  )
}

function PostVisitCard({ item }: { item: FollowUpItem }) {
  const { t } = useTranslation()
  const { locale } = usePortal()
  const { followUps, updateFollowUp } = useCareJourney()
  const apt = item.appointment
  const state = followUps[apt.appointmentId]
  const isTeleconsult = apt.product === 'teleconsult24'

  return (
    <article className="followup-card followup-card--post">
      <div className="followup-card__head">
        <span className="followup-card__kind followup-card__kind--post">
          {t('followUp.kindPostVisit')}
        </span>
        {isTeleconsult && (
          <span className="followup-card__product">{t('teleconsult.badge')}</span>
        )}
      </div>
      <h3 className="followup-card__title">{apt.providerName}</h3>
      <p className="followup-card__meta">
        {apt.date} · {apt.time} · {getSpecialtyLabel(apt.specialtyId, locale)}
      </p>
      <p className="followup-card__body">{t('followUp.postVisitLead')}</p>
      <ul className="followup-actions">
        <li className={state?.claimStarted ? 'followup-action--done' : ''}>
          <span className="followup-action__label">
            {t('followUp.postVisitClaim')}
          </span>
          {state?.claimStarted ? (
            <span className="followup-action__check" aria-hidden="true">✓</span>
          ) : (
            <Link
              to="/claims"
              className="btn btn-secondary btn-sm"
              onClick={() => updateFollowUp(apt.appointmentId, { claimStarted: true })}
            >
              {t('followUp.postVisitClaimCta')}
            </Link>
          )}
        </li>
        <li className={state?.followUpBooked ? 'followup-action--done' : ''}>
          <span className="followup-action__label">
            {t('followUp.postVisitBook')}
          </span>
          {state?.followUpBooked ? (
            <span className="followup-action__check" aria-hidden="true">✓</span>
          ) : (
            <Link
              to="/appointments/book"
              className="btn btn-secondary btn-sm"
              onClick={() => updateFollowUp(apt.appointmentId, { followUpBooked: true })}
            >
              {t('followUp.postVisitBookCta')}
            </Link>
          )}
        </li>
      </ul>
      <button
        type="button"
        className="followup-dismiss"
        onClick={() => updateFollowUp(apt.appointmentId, { dismissed: true })}
      >
        {t('followUp.dismiss')}
      </button>
    </article>
  )
}

export function FollowUpPage() {
  const { t } = useTranslation()
  const { locale } = usePortal()
  const { appointments, followUps } = useCareJourney()

  const items = useMemo(
    () => buildFollowUpItems(appointments, followUps, locale),
    [appointments, followUps, locale]
  )

  const authorizations = items.filter((i) => i.kind === 'authorization')
  const reminders = items.filter((i) => i.kind === 'reminder')
  const postVisit = items.filter((i) => i.kind === 'post_visit')

  return (
    <div className="portal-page">
      <PageHeader
        title={t('pages.followUp.title')}
        description={t('pages.followUp.description')}
        badge={t('pages.followUp.badge')}
      />

      {items.length === 0 && (
        <div className="followup-empty">
          <p>{t('followUp.empty')}</p>
          <Link to="/appointments/book" className="btn btn-primary">
            {t('followUp.emptyCta')}
          </Link>
        </div>
      )}

      {authorizations.length > 0 && (
        <section className="followup-section" aria-labelledby="followup-auth-heading">
          <h2 id="followup-auth-heading" className="followup-section__title">
            {t('followUp.sectionAuthorizations')}
          </h2>
          <p className="followup-section__hint">{t('followUp.sectionAuthorizationsHint')}</p>
          {authorizations.map((item) => (
            <AuthorizationCard key={item.id} item={item} />
          ))}
        </section>
      )}

      {reminders.length > 0 && (
        <section className="followup-section" aria-labelledby="followup-reminder-heading">
          <h2 id="followup-reminder-heading" className="followup-section__title">
            {t('followUp.sectionReminders')}
          </h2>
          {reminders.map((item) => (
            <ReminderCard key={item.id} item={item} />
          ))}
        </section>
      )}

      {postVisit.length > 0 && (
        <section className="followup-section" aria-labelledby="followup-post-heading">
          <h2 id="followup-post-heading" className="followup-section__title">
            {t('followUp.sectionPostVisit')}
          </h2>
          <p className="followup-section__hint">{t('followUp.sectionPostVisitHint')}</p>
          {postVisit.map((item) => (
            <PostVisitCard key={item.id} item={item} />
          ))}
        </section>
      )}
    </div>
  )
}

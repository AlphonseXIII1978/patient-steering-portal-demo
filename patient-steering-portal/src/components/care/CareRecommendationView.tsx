import { useEffect } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { BookingRecommendationPanel } from '../booking/BookingRecommendationPanel'
import { useCareJourney } from '../../context/CareJourneyContext'
import { useConversation } from '../../context/ConversationContext'
import { useTranslation } from '../../lib/i18n'

export function CareRecommendationView() {
  const { triage, booking, updateBooking } = useCareJourney()
  const { applyChoice } = useConversation()
  const navigate = useNavigate()
  const { t } = useTranslation()

  useEffect(() => {
    if (!triage || booking) return
    updateBooking({
      intent: 'online',
      specialtyId: triage.specialtyId,
      suggestedSpecialtyId: triage.specialtyId,
      specialtyModified: false,
      channel: triage.recommendedChannels[0] ?? 'video',
      timing: 'asap',
    })
  }, [triage, booking, updateBooking])

  if (!triage) {
    return <Navigate to="/symptom-checker" replace />
  }

  const draft = booking ?? {
    intent: 'online' as const,
    specialtyId: triage.specialtyId,
    suggestedSpecialtyId: triage.specialtyId,
    channel: triage.recommendedChannels[0] ?? 'video',
    timing: 'asap' as const,
  }

  const urgencyClass =
    triage.urgency === 'urgent'
      ? 'triage-urgency--urgent'
      : triage.urgency === 'prompt'
        ? 'triage-urgency--prompt'
        : 'triage-urgency--routine'

  return (
    <div className="triage-result">
      <div className={`triage-urgency ${urgencyClass}`}>
        <span className="triage-urgency-label">{triage.urgencyLabel}</span>
      </div>

      <BookingRecommendationPanel draft={draft} triage={triage} />

      <section className="journey-path-section" aria-labelledby="journey-path-heading">
        <h3 id="journey-path-heading" className="journey-path-section__title">
          {t('journey.pathTitle')}
        </h3>
        <p className="journey-path-section__lead">{t('journey.pathLead')}</p>
        <div className="journey-path-cards">
          <button
            type="button"
            className="journey-path-card journey-path-card--care"
            onClick={() => applyChoice('path:care_team')}
          >
            <span className="journey-path-card__icon" aria-hidden="true">
              👩‍⚕️
            </span>
            <strong>{t('journey.pathCareTeam')}</strong>
            <span>{t('journey.pathCareTeamDesc')}</span>
          </button>
          <button
            type="button"
            className="journey-path-card journey-path-card--book"
            onClick={() => applyChoice('path:appointments')}
          >
            <span className="journey-path-card__icon" aria-hidden="true">
              📅
            </span>
            <strong>{t('journey.pathAppointments')}</strong>
            <span>{t('journey.pathAppointmentsDesc')}</span>
          </button>
        </div>
      </section>

      <div className="triage-actions">
        <Link to="/symptom-checker" className="btn btn-secondary">
          {t('care.restartSymptoms')}
        </Link>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => navigate('/')}
        >
          {t('common.backHome')}
        </button>
      </div>
    </div>
  )
}

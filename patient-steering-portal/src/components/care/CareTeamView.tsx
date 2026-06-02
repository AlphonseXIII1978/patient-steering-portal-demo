import { useConversation } from '../../context/ConversationContext'
import { useTranslation } from '../../lib/i18n'

export function CareTeamView() {
  const { flowState, applyChoice } = useConversation()
  const { t } = useTranslation()
  const mode = flowState.orientationMode

  if (flowState.phase === 'orientation_active' && mode) {
    return (
      <div className="care-team-live">
        <p className="care-team-live__badge">{t('conversational.flow.orientationLive')}</p>
        <p>
          {t('conversational.flow.orientationConnected', {
            mode: t(`conversational.flow.orientationMode.${mode}`),
          })}
        </p>
        <div className="triage-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => applyChoice('orientation:continue')}
          >
            {t('journey.afterCareTeam')}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => applyChoice('orientation:escalate')}
          >
            {t('conversational.flow.orientationEscalate')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="care-team-picker">
      <p className="care-team-picker__lead">{t('journey.careTeamLead')}</p>
      <div className="journey-path-cards">
        <button
          type="button"
          className="journey-path-card journey-path-card--care"
          onClick={() => applyChoice('orientation:video')}
        >
          <span className="journey-path-card__icon" aria-hidden="true">
            📹
          </span>
          <strong>{t('conversational.flow.orientationVideo')}</strong>
          <span>{t('journey.careTeamVideoDesc')}</span>
        </button>
        <button
          type="button"
          className="journey-path-card journey-path-card--care"
          onClick={() => applyChoice('orientation:nurse')}
        >
          <span className="journey-path-card__icon" aria-hidden="true">
            💬
          </span>
          <strong>{t('conversational.flow.orientationNurse')}</strong>
          <span>{t('journey.careTeamNurseDesc')}</span>
        </button>
      </div>
    </div>
  )
}

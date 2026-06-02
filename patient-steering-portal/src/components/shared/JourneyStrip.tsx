import { useLocation } from 'react-router-dom'
import { useConversation } from '../../context/ConversationContext'
import { canAccessJourneyStep, journeyStepStatus } from '../../lib/careJourneyFlow'
import { journeyStepForPath } from '../../lib/careJourneyRoutes'
import { useTranslation } from '../../lib/i18n'

const STEPS = [
  { num: 0 as const, key: 'step0' as const, shortKey: 'step0Short' as const },
  { num: 1 as const, key: 'step1' as const, shortKey: 'step1Short' as const },
] as const

interface JourneyStripProps {
  /** Default cards on wizard pages; timeline on home card */
  variant?: 'default' | 'home' | 'timeline'
}

export function JourneyStrip({ variant = 'default' }: JourneyStripProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const { flowPhase, flowState, sessionContext, goToJourneyStep } = useConversation()
  const pathStep = journeyStepForPath(location.pathname)
  const isTimeline = variant === 'timeline' || variant === 'home'
  const stripClass = isTimeline
    ? 'journey-strip journey-strip--timeline'
    : 'journey-strip'

  return (
    <nav className={stripClass} aria-label={t('home.journeyTitle')}>
      <ol className="journey-strip-list">
        {STEPS.map(({ num, key, shortKey }, index) => {
          const status = journeyStepStatus(num, flowPhase, sessionContext, flowState, pathStep)
          const accessible = canAccessJourneyStep(num, sessionContext, flowState)
          const labelKey = isTimeline ? shortKey : key
          return (
            <li
              key={num}
              className={`journey-strip-item journey-strip-item--${status}${index < STEPS.length - 1 ? ' journey-strip-item--has-connector' : ''}`}
            >
              <button
                type="button"
                className="journey-strip-btn"
                disabled={!accessible}
                aria-current={status === 'current' ? 'step' : undefined}
                onClick={() => accessible && goToJourneyStep(num)}
              >
                <span className="journey-strip-num" aria-hidden="true">
                  {num}
                </span>
                <span className="journey-strip-label">{t(`journey.${labelKey}`)}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

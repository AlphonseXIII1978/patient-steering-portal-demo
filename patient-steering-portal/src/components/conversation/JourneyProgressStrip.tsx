import {
  canAccessJourneyStep,
  flowPhaseToJourneyStep,
  journeyStepStatus,
  type FlowState,
  type JourneyStep,
} from '../../lib/careJourneyFlow'
import type { ChatSessionContext } from '../../lib/chatOrchestrator'
import type { CareFlowPhase } from '../../types'
import { useTranslation } from '../../lib/i18n'

const STEPS = [
  { num: 0 as const, key: 'step0' as const },
  { num: 1 as const, key: 'step1' as const },
]

interface JourneyProgressStripProps {
  phase: CareFlowPhase
  flowState: FlowState
  sessionContext: ChatSessionContext
  onStepSelect: (step: JourneyStep) => void
}

export function JourneyProgressStrip({
  phase,
  flowState,
  sessionContext,
  onStepSelect,
}: JourneyProgressStripProps) {
  const { t } = useTranslation()
  const current = flowPhaseToJourneyStep(phase)

  return (
    <nav className="journey-progress-strip" aria-label={t('conversational.journeyTitle')}>
      <p className="journey-progress-strip-hint">{t('conversational.flow.stripHint')}</p>
      <ol className="journey-progress-strip-list">
        {STEPS.map(({ num, key }) => {
          const status = journeyStepStatus(num, phase, sessionContext, flowState)
          const accessible = canAccessJourneyStep(num, sessionContext, flowState)
          const isCurrent = num === current

          return (
            <li key={num} className={`journey-progress-strip-item journey-progress-strip-item--${status}`}>
              <button
                type="button"
                className="journey-progress-strip-btn"
                disabled={!accessible}
                aria-current={isCurrent ? 'step' : undefined}
                aria-disabled={!accessible}
                onClick={() => accessible && onStepSelect(num)}
              >
                <span className="journey-progress-strip-num">{num}</span>
                <span className="journey-progress-strip-label">{t(`journey.${key}`)}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

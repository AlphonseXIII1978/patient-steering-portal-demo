import { useRef } from 'react'
import { useTranslation } from '../../lib/i18n'
import type { FlowState } from '../../lib/careJourneyFlow'

interface QuickClaimCaptureProps {
  status: FlowState['quickClaimStatus']
  claimId?: string
  onCapture: () => void
}

const STEPS: FlowState['quickClaimStatus'][] = [
  'idle',
  'uploading',
  'submitted',
  'processing',
  'paid',
]

export function QuickClaimCapture({ status, claimId, onCapture }: QuickClaimCaptureProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const currentIdx = STEPS.indexOf(status ?? 'idle')

  return (
    <div className="quick-claim">
      <h3 className="quick-claim-title">{t('quickClaim.title')}</h3>
      <p className="quick-claim-lead">{t('quickClaim.lead')}</p>
      <ol className="quick-claim-timeline" aria-label={t('quickClaim.timelineAria')}>
        {(['uploading', 'submitted', 'processing', 'paid'] as const).map((step) => {
          const stepIdx = STEPS.indexOf(step)
          const done = currentIdx >= stepIdx
          const active = status === step
          return (
            <li
              key={step}
              className={`quick-claim-step${done ? ' quick-claim-step--done' : ''}${active ? ' quick-claim-step--active' : ''}`}
            >
              <span className="quick-claim-step-dot" aria-hidden="true" />
              <span>{t(`quickClaim.step.${step}`)}</span>
            </li>
          )
        })}
      </ol>
      {(status === 'idle' || !status) && (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="quick-claim-file"
            aria-label={t('quickClaim.snapPhoto')}
            onChange={() => onCapture()}
          />
          <button
            type="button"
            className="btn btn-primary quick-claim-btn"
            onClick={() => inputRef.current?.click()}
          >
            {t('quickClaim.snapPhoto')}
          </button>
        </>
      )}
      {claimId && status && status !== 'idle' && (
        <p className="quick-claim-id">
          {t('quickClaim.ref')}: {claimId}
        </p>
      )}
      <p className="quick-claim-note">{t('quickClaim.prototype')}</p>
    </div>
  )
}

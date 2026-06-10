import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useConversation } from '../../context/ConversationContext'
import { getSymptomCategories, getTriageRules } from '../../lib/careData'
import { usePortal } from '../../context/PortalContext'
import { useTranslation } from '../../lib/i18n'
import type { SymptomSeverity, SymptomSubject } from '../../types'
import { MedicalSafetyBanner } from '../care/MedicalSafetyBanner'

const PHASE_STEP: Record<string, number> = {
  symptoms_who: 1,
  symptoms_category: 2,
  symptoms_severity: 3,
  symptoms_redflags: 4,
}

const SEVERITIES: { id: SymptomSeverity; key: string }[] = [
  { id: 'mild', key: 'mild' },
  { id: 'moderate', key: 'moderate' },
  { id: 'severe', key: 'severe' },
]

export function SymptomCheckerWizard() {
  const location = useLocation()
  const { flowPhase, flowState, applyChoice, goToJourneyStep } = useConversation()
  const { locale } = usePortal()
  const [localSubject, setLocalSubject] = useState<SymptomSubject>('self')
  const { t } = useTranslation()
  const categories = getSymptomCategories(locale)
  const disclaimer = getTriageRules().disclaimer

  const step = PHASE_STEP[flowPhase] ?? 1
  const draft = flowState.draft

  const subject = draft.subject ?? localSubject
  const categoryId = draft.categoryId ?? ''
  const severity = draft.severity ?? 'moderate'

  useEffect(() => {
    if (
      location.pathname === '/symptom-checker' &&
      !flowPhase.startsWith('symptoms')
    ) {
      goToJourneyStep(0)
    }
  }, [location.pathname, flowPhase, goToJourneyStep])

  const canNext = useMemo(
    () =>
      (step === 1 && !!subject) ||
      (step === 2 && !!categoryId) ||
      (step === 3 && !!severity) ||
      step === 4,
    [step, subject, categoryId, severity]
  )

  const goNext = () => {
    if (step === 1) {
      applyChoice(localSubject === 'child' ? 'who:child' : 'who:self')
      return
    }
    if (step === 2 && categoryId) {
      applyChoice(`category:${categoryId}`)
      return
    }
    if (step === 3) {
      applyChoice(`severity:${severity}`)
      return
    }
    if (step === 4) {
      applyChoice('redflags:no')
    }
  }

  return (
    <div className="wizard">
      <MedicalSafetyBanner compact />
      <p className="wizard-sync-hint">{t('symptom.syncedWithAssistant')}</p>
      <div className="wizard-progress" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`wizard-progress-dot${i <= step ? ' wizard-progress-dot--active' : ''}`}
          />
        ))}
      </div>
      <p className="wizard-step-label">{t('symptom.stepOf', { current: step, total: 4 })}</p>

      {step === 1 && (
        <fieldset className="wizard-fieldset">
          <legend className="wizard-legend">{t('symptom.whoTitle')}</legend>
          <div className="wizard-options">
            <label className="wizard-option">
              <input
                type="radio"
                name="subject"
                checked={localSubject === 'self'}
                onChange={() => setLocalSubject('self')}
              />
              <span>{t('symptom.whoSelf')}</span>
            </label>
            <label className="wizard-option">
              <input
                type="radio"
                name="subject"
                checked={localSubject === 'child'}
                onChange={() => setLocalSubject('child')}
              />
              <span>{t('symptom.whoChild')}</span>
            </label>
          </div>
        </fieldset>
      )}

      {step === 2 && (
        <fieldset className="wizard-fieldset">
          <legend className="wizard-legend">{t('symptom.categoryTitle')}</legend>
          <div className="wizard-grid">
            {categories.map((cat: { id: string; icon: string; label: string }) => (
              <button
                key={cat.id}
                type="button"
                className={`wizard-tile${categoryId === cat.id ? ' wizard-tile--selected' : ''}`}
                onClick={() => applyChoice(`category:${cat.id}`)}
                aria-pressed={categoryId === cat.id}
              >
                <span className="wizard-tile-icon" aria-hidden="true">
                  {cat.icon}
                </span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {step === 3 && (
        <fieldset className="wizard-fieldset">
          <legend className="wizard-legend">{t('symptom.severityTitle')}</legend>
          <p className="wizard-hint">{t('conversational.flow.severity')}</p>
          <div className="wizard-chips">
            {SEVERITIES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`wizard-chip${severity === s.id ? ' wizard-chip--active' : ''}`}
                onClick={() => applyChoice(`severity:${s.id}`)}
                aria-pressed={severity === s.id}
              >
                {t(`symptom.severity.${s.key}`)}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {step === 4 && (
        <fieldset className="wizard-fieldset">
          <legend className="wizard-legend">{t('symptom.redFlagsTitle')}</legend>
          <p className="wizard-hint">{t('symptom.redFlagsHint')}</p>
          <div className="wizard-options wizard-options--stack">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => applyChoice('redflags:no')}
            >
              {t('conversational.flow.redflagsNo')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => applyChoice('redflags:yes')}
            >
              {t('conversational.flow.redflagsYes')}
            </button>
          </div>
          <p className="wizard-disclaimer">{disclaimer}</p>
        </fieldset>
      )}

      <div className="wizard-actions">
        {step > 1 && step < 4 && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              if (step === 2) applyChoice('symptom:back:who')
              else if (step === 3) applyChoice('symptom:back:category')
              else applyChoice('symptom:back:severity')
            }}
          >
            {t('common.back')}
          </button>
        )}
        {step < 4 && (
          <button type="button" className="btn btn-primary" disabled={!canNext} onClick={goNext}>
            {t('common.next')}
          </button>
        )}
      </div>
    </div>
  )
}

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePortal } from '../context/PortalContext'
import { useAskAI } from '../hooks/useAskAI'
import { useTranslation } from '../lib/i18n'
import {
  overlayClaimType,
  getLocalizedWorkflowSteps,
} from '../lib/i18n/localizedContent'
import { QuickClaimCapture } from '../components/care/QuickClaimCapture'
import { useConversation } from '../context/ConversationContext'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { getClaimsForEmployee, getClaimById, getClaimsGuide } from '../lib/benefitsData'

type ClaimRecord = ReturnType<typeof getClaimsForEmployee>[number]

const FILTER_OPTIONS = ['All', 'In Review', 'Pending Documents', 'Approved', 'Paid'] as const

export function ClaimsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const openChatWithPrompt = useAskAI()
  const { flowState, triggerQuickClaimPhoto } = useConversation()
  const showQuickClaim =
    searchParams.get('quick') === '1' || flowState.phase === 'post_care'
  const { locale } = usePortal()
  const { t } = useTranslation()
  const claims = getClaimsForEmployee()
  const guide = getClaimsGuide()
  const workflowSteps = getLocalizedWorkflowSteps(locale, guide.workflowSteps)

  const [filter, setFilter] = useState<string>('All')
  const [selectedId, setSelectedId] = useState<string | null>(
    searchParams.get('id') ?? claims[0]?.claimId ?? null
  )
  const [showNewClaim, setShowNewClaim] = useState(searchParams.get('new') === 'true')
  const detailRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (searchParams.get('new') === 'true') setShowNewClaim(true)
  }, [searchParams])

  const filteredClaims =
    filter === 'All' ? claims : claims.filter((c) => c.status === filter)

  const selectedClaim = selectedId ? getClaimById(selectedId) : undefined

  const openNewClaim = () => {
    setShowNewClaim(true)
    setSearchParams({ new: 'true' })
  }

  const closeNewClaim = () => {
    setShowNewClaim(false)
    setSearchParams({})
  }

  const selectClaim = (claimId: string) => {
    setSelectedId(claimId)
    setShowNewClaim(false)
    setSearchParams({ id: claimId })
    detailRef.current?.focus()
  }

  return (
    <div className="page claims-page">
      <PageHeader
        badge={t('claims.badge')}
        title={t('claims.title')}
        description={t('claims.description')}
        actions={
          <button type="button" className="btn btn-primary" onClick={openNewClaim}>
            {t('claims.submitNew')}
          </button>
        }
      />

      {showQuickClaim && (
        <section className="claims-quick-claim" aria-labelledby="quick-claim-heading">
          <QuickClaimCapture
            status={flowState.quickClaimStatus ?? 'idle'}
            claimId={flowState.quickClaimId}
            onCapture={triggerQuickClaimPhoto}
          />
        </section>
      )}

      <div className="claims-stats" role="group" aria-label={t('claims.summary')}>
        <div className="stat-card">
          <span className="stat-value">{claims.length}</span>
          <span className="stat-label">{t('claims.totalClaims')}</span>
        </div>
        <div className="stat-card stat-card--warning">
          <span className="stat-value">
            {claims.filter((c) => c.status === 'Pending Documents').length}
          </span>
          <span className="stat-label">{t('claims.actionNeeded')}</span>
        </div>
        <div className="stat-card stat-card--success">
          <span className="stat-value">
            {claims.filter((c) => c.status === 'Approved' || c.status === 'Paid').length}
          </span>
          <span className="stat-label">{t('claims.approvedPaid')}</span>
        </div>
      </div>

      <div className="claims-layout">
        <section className="claims-list-panel" aria-labelledby="claims-list-heading">
          <div className="panel-toolbar">
            <h2 id="claims-list-heading" className="panel-title">
              {t('claims.myClaims')}
            </h2>
            <div className="filter-group" role="group" aria-label={t('claims.filterByStatus')}>
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`filter-chip${filter === opt ? ' filter-chip--active' : ''}`}
                  aria-pressed={filter === opt}
                  onClick={() => setFilter(opt)}
                >
                  {t(`filter.${opt}`)}
                </button>
              ))}
            </div>
          </div>

          <ul className="claims-select-list" role="list">
            {filteredClaims.length === 0 ? (
              <li className="empty-state">{t('claims.noMatch')}</li>
            ) : (
              filteredClaims.map((claim) => {
                const typeGuide = guide.claimTypes.find(
                  (ct) => ct.typeId === claim.typeId || ct.typeName === claim.type
                )
                const displayType = typeGuide
                  ? overlayClaimType(locale, typeGuide.typeId, typeGuide).typeName
                  : claim.type
                return (
                  <li key={claim.claimId}>
                    <button
                      type="button"
                      className={`claims-select-item${selectedId === claim.claimId && !showNewClaim ? ' claims-select-item--active' : ''}`}
                      onClick={() => selectClaim(claim.claimId)}
                      aria-current={
                        selectedId === claim.claimId && !showNewClaim ? 'true' : undefined
                      }
                    >
                      <div className="claims-select-top">
                        <span className="claims-select-type">{displayType}</span>
                        <StatusBadge status={claim.status} size="sm" />
                      </div>
                      <span className="claims-select-id">{claim.claimId}</span>
                      <span className="claims-select-date">{claim.submittedDate}</span>
                      {claim.amountClaimed != null && (
                        <span className="claims-select-amount">
                          €{claim.amountClaimed.toFixed(2)} {t('common.claimed')}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </section>

        <section
          ref={detailRef}
          className="claims-detail-panel"
          tabIndex={-1}
          aria-labelledby="claim-detail-heading"
        >
          {showNewClaim ? (
            <NewClaimWizard onClose={closeNewClaim} onAskAI={openChatWithPrompt} />
          ) : selectedClaim ? (
            <ClaimDetail claim={selectedClaim} onAskAI={openChatWithPrompt} />
          ) : (
            <div className="empty-panel">
              <p>{t('claims.selectOrSubmit')}</p>
              <button type="button" className="btn btn-primary" onClick={openNewClaim}>
                {t('claims.submitNew')}
              </button>
            </div>
          )}
        </section>
      </div>

      <section className="claims-guide-section" aria-labelledby="guide-heading">
        <h2 id="guide-heading" className="section-title">
          {t('claims.howReimbursement')}
        </h2>
        <ol className="workflow-steps">
          {workflowSteps.map((step, index) => (
            <li key={step.title}>
              <span className="step-num" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

function ClaimDetail({
  claim,
  onAskAI,
}: {
  claim: ClaimRecord
  onAskAI: (prompt: string) => void
}) {
  const { locale } = usePortal()
  const { t } = useTranslation()
  const guide = getClaimsGuide()
  const claimTypeGuideRaw = guide.claimTypes.find(
    (ct) => ct.typeId === claim.typeId || ct.typeName === claim.type
  )
  const claimTypeGuide = claimTypeGuideRaw
    ? overlayClaimType(locale, claimTypeGuideRaw.typeId, claimTypeGuideRaw)
    : undefined
  const displayType = claimTypeGuide?.typeName ?? claim.type

  return (
    <article className="claim-detail">
      <header className="claim-detail-header">
        <div>
          <h2 id="claim-detail-heading" className="claim-detail-title">
            {t('claims.claimTitle', { type: displayType })}
          </h2>
          <p className="claim-detail-id">
            <code>{claim.claimId}</code>
          </p>
        </div>
        <StatusBadge status={claim.status} />
      </header>

      <dl className="claim-detail-grid">
        <div>
          <dt>{t('common.submitted')}</dt>
          <dd>{claim.submittedDate}</dd>
        </div>
        {'processedDate' in claim && claim.processedDate && (
          <div>
            <dt>{t('common.processed')}</dt>
            <dd>{claim.processedDate as string}</dd>
          </div>
        )}
        {'provider' in claim && claim.provider && (
          <div className="claim-detail-full">
            <dt>{t('common.provider')}</dt>
            <dd>{claim.provider as string}</dd>
          </div>
        )}
        {'description' in claim && claim.description && (
          <div className="claim-detail-full">
            <dt>{t('common.description')}</dt>
            <dd>{claim.description as string}</dd>
          </div>
        )}
        {claim.amountClaimed != null && (
          <div>
            <dt>{t('claims.amountClaimed')}</dt>
            <dd>€{claim.amountClaimed.toFixed(2)}</dd>
          </div>
        )}
        {'amountMutuelleReimbursed' in claim && claim.amountMutuelleReimbursed != null && (
          <div>
            <dt>{t('claims.mutuelleReimbursement')}</dt>
            <dd className="amount-positive">
              €{(claim.amountMutuelleReimbursed as number).toFixed(2)}
            </dd>
          </div>
        )}
        {'memberOutOfPocket' in claim && claim.memberOutOfPocket != null && (
          <div>
            <dt>{t('claims.outOfPocket')}</dt>
            <dd>€{(claim.memberOutOfPocket as number).toFixed(2)}</dd>
          </div>
        )}
      </dl>

      {'pendingDocuments' in claim && claim.pendingDocuments && (
        <div className="alert alert-warning" role="alert">
          <strong>{t('common.actionRequired')}</strong>
          <ul>
            {(claim.pendingDocuments as string[]).map((doc) => (
              <li key={doc}>{doc}</li>
            ))}
          </ul>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onAskAI(`What documents do I need for claim ${claim.claimId}?`)}
          >
            {t('claims.getDocHelp')}
          </button>
        </div>
      )}

      {'documents' in claim && claim.documents && (
        <section aria-labelledby="docs-heading">
          <h3 id="docs-heading" className="subsection-title">
            {t('common.documents')}
          </h3>
          <ul className="doc-list">
            {(claim.documents as { name: string; status: string }[]).map((doc) => (
              <li key={doc.name}>
                <span className="doc-name">{doc.name}</span>
                <StatusBadge status={doc.status === 'Verified' ? 'Approved' : doc.status} size="sm" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {'timeline' in claim && claim.timeline && (
        <section aria-labelledby="timeline-heading">
          <h3 id="timeline-heading" className="subsection-title">
            {t('common.timeline')}
          </h3>
          <ol className="timeline">
            {(claim.timeline as { date: string; event: string; note: string }[]).map((ev, i) => (
              <li key={`${ev.date}-${i}`}>
                <time dateTime={ev.date}>{ev.date}</time>
                <strong>{ev.event}</strong>
                <span>{ev.note}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {claimTypeGuide && (
        <section className="claim-type-info" aria-labelledby="type-guide-heading">
          <h3 id="type-guide-heading" className="subsection-title">
            {t('claims.typicalRequirements', { type: claimTypeGuide.typeName })}
          </h3>
          <ul>
            {(claimTypeGuide.requiredDocuments ?? claimTypeGuideRaw!.requiredDocuments).map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </section>
      )}

      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => onAskAI(`What is the status of claim ${claim.claimId}?`)}
      >
        {t('claims.askAboutClaim')}
      </button>
    </article>
  )
}

function NewClaimWizard({
  onClose,
  onAskAI,
}: {
  onClose: () => void
  onAskAI: (prompt: string) => void
}) {
  const { locale } = usePortal()
  const { t } = useTranslation()
  const guide = getClaimsGuide()
  const [step, setStep] = useState(1)
  const [claimType, setClaimType] = useState(guide.claimTypes[0].typeId)
  const [submitted, setSubmitted] = useState(false)

  const selectedTypeRaw = guide.claimTypes.find((ct) => ct.typeId === claimType)!
  const selectedType = overlayClaimType(locale, selectedTypeRaw.typeId, selectedTypeRaw)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="new-claim-success" role="status">
        <div className="success-icon" aria-hidden="true">
          ✓
        </div>
        <h2 className="claim-detail-title">{t('claims.successTitle')}</h2>
        <p>
          {t('claims.successBody', { type: selectedType.typeName })}{' '}
          <code>CLM-2026-NEW-{Date.now().toString().slice(-4)}</code>
        </p>
        <p className="text-muted">
          {t('claims.successNote')} {selectedTypeRaw.averageProcessingDays}{' '}
          {t('common.businessDays')}.
        </p>
        <div className="cta-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {t('claims.backToClaims')}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              onAskAI(`How do I submit a ${selectedTypeRaw.typeName.toLowerCase()} claim?`)
            }
          >
            {t('common.askAIForAdvice')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <form className="new-claim-wizard" onSubmit={handleSubmit} aria-labelledby="new-claim-heading">
      <header className="wizard-header">
        <h2 id="new-claim-heading" className="claim-detail-title">
          {t('claims.submitNewTitle')}
        </h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          {t('common.cancel')}
        </button>
      </header>

      <div
        className="wizard-progress"
        role="progressbar"
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={3}
        aria-label={t('claims.stepOf', { step, total: 3 })}
      >
        {[1, 2, 3].map((s) => (
          <span key={s} className={`wizard-step${step >= s ? ' wizard-step--done' : ''}`}>
            {t('common.step')} {s}
          </span>
        ))}
      </div>

      {step === 1 && (
        <fieldset className="wizard-fieldset">
          <legend>{t('claims.selectClaimType')}</legend>
          <div className="claim-type-grid">
            {guide.claimTypes.map((type) => {
              const localized = overlayClaimType(locale, type.typeId, type)
              return (
                <label
                  key={type.typeId}
                  className={`claim-type-option${claimType === type.typeId ? ' claim-type-option--selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="claimType"
                    value={type.typeId}
                    checked={claimType === type.typeId}
                    onChange={() => setClaimType(type.typeId)}
                  />
                  <span className="claim-type-name">{localized.typeName}</span>
                  <span className="claim-type-desc">{localized.description}</span>
                  <span className="claim-type-days">
                    ~{type.averageProcessingDays} {t('common.days')}
                  </span>
                </label>
              )
            })}
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setStep(2)}>
            {t('common.continue')}
          </button>
        </fieldset>
      )}

      {step === 2 && (
        <fieldset className="wizard-fieldset">
          <legend>{t('claims.requiredDocs', { type: selectedType.typeName })}</legend>
          <ul className="checklist">
            {(selectedType.requiredDocuments ?? selectedTypeRaw.requiredDocuments).map((doc) => (
              <li key={doc}>
                <label className="checkbox-label">
                  <input type="checkbox" required />
                  <span>{doc}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="form-hint">
            {t('claims.uploadHint')}{' '}
            <a href="https://ameli.fr" target="_blank" rel="noopener noreferrer">
              ameli.fr
            </a>
            .
          </p>
          <div className="file-upload-zone" role="group" aria-label={t('claims.uploadZone')}>
            <p>{t('claims.dragFiles')}</p>
            <button type="button" className="btn btn-secondary btn-sm" disabled>
              {t('claims.chooseFiles')}
            </button>
          </div>
          <div className="wizard-nav">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
              {t('common.back')}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setStep(3)}>
              {t('common.continue')}
            </button>
          </div>
        </fieldset>
      )}

      {step === 3 && (
        <fieldset className="wizard-fieldset">
          <legend>{t('claims.reviewSubmit')}</legend>
          <dl className="review-summary">
            <div>
              <dt>{t('claims.claimType')}</dt>
              <dd>{selectedType.typeName}</dd>
            </div>
            <div>
              <dt>{t('claims.estProcessing')}</dt>
              <dd>
                {selectedTypeRaw.averageProcessingDays} {t('common.businessDays')}
              </dd>
            </div>
          </dl>
          <label className="checkbox-label consent-label">
            <input type="checkbox" required />
            <span>{t('claims.consent')}</span>
          </label>
          <div className="wizard-nav">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>
              {t('common.back')}
            </button>
            <button type="submit" className="btn btn-primary">
              {t('claims.submitClaim')}
            </button>
          </div>
        </fieldset>
      )}
    </form>
  )
}

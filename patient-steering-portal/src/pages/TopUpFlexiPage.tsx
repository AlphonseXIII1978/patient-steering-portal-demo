import { useState, useMemo, useEffect, useRef } from 'react'
import { usePortal } from '../context/PortalContext'
import { useAskAI } from '../hooks/useAskAI'
import { useTranslation } from '../lib/i18n'
import { getLocalizedTopUpProgram } from '../lib/i18n/localizedContent'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { CompliancePanel } from '../components/shared/CompliancePanel'
import {
  getDemoEmployee,
  getPrimaryContract,
  getTopUpFlexiProgram,
  getTopUpFlexiOptions,
  getEnrolledVoluntaryBenefits,
  getTopUpRecommendations,
  getFamilyMembers,
  type FamilyMember,
} from '../lib/benefitsData'
import type { TopUpFlexiOption, VoluntaryBenefitEnrollment } from '../types'

function netMonthlyPremium(option: TopUpFlexiOption) {
  const subsidy = option.monthlyPremiumEmployee * (option.employerSubsidyPercent / 100)
  return option.monthlyPremiumEmployee - subsidy
}

/** Beneficiary selection: option id → set of family member ids covered. */
type Beneficiaries = Record<string, string[]>

function memberLabel(member: FamilyMember, t: (k: string) => string) {
  return member.isEmployee ? t('topup.forYou') : member.firstName
}

export function TopUpFlexiPage() {
  const openChatWithPrompt = useAskAI()
  const { locale } = usePortal()
  const { t, tc, formatCurrency } = useTranslation()
  const employee = getDemoEmployee()
  const primary = getPrimaryContract()
  const family = getFamilyMembers()
  const programRaw = getTopUpFlexiProgram()
  const program = getLocalizedTopUpProgram(locale, {
    description: programRaw.description,
    effectiveDateNote: programRaw.effectiveDateNote,
  })
  const allOptions = getTopUpFlexiOptions()
  const basePlanId = primary.productId

  const [enrolled, setEnrolled] = useState<VoluntaryBenefitEnrollment[]>(
    () => getEnrolledVoluntaryBenefits()
  )
  const [beneficiaries, setBeneficiaries] = useState<Beneficiaries>({})
  const [category, setCategory] = useState('All')
  const [enrollStep, setEnrollStep] = useState<'idle' | 'review' | 'success'>('idle')
  const [pendingRef, setPendingRef] = useState('')

  const enrolledIds = useMemo(() => new Set(enrolled.map((e) => e.optionId)), [enrolled])
  const recommendations = getTopUpRecommendations()

  const availableOptions = useMemo(
    () =>
      allOptions.filter(
        (o) => o.compatibleBasePlans.includes(basePlanId) && !enrolledIds.has(o.optionId)
      ),
    [allOptions, basePlanId, enrolledIds]
  )

  const filtered = useMemo(
    () =>
      category === 'All'
        ? availableOptions
        : availableOptions.filter((o) => o.category === category),
    [availableOptions, category]
  )

  const eligibleMembersFor = useMemo(
    () => (option: TopUpFlexiOption) =>
      family.filter((m) => option.eligibleAudience.includes(m.audience)),
    [family]
  )

  const selectedOptions = useMemo(
    () => availableOptions.filter((o) => (beneficiaries[o.optionId]?.length ?? 0) > 0),
    [availableOptions, beneficiaries]
  )

  const selectedTotal = selectedOptions.reduce(
    (sum, o) => sum + netMonthlyPremium(o) * (beneficiaries[o.optionId]?.length ?? 0),
    0
  )
  const totalPeople = selectedOptions.reduce(
    (sum, o) => sum + (beneficiaries[o.optionId]?.length ?? 0),
    0
  )

  const toggleBeneficiary = (optionId: string, memberId: string) => {
    setBeneficiaries((prev) => {
      const current = prev[optionId] ?? []
      const next = current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId]
      const updated = { ...prev }
      if (next.length === 0) delete updated[optionId]
      else updated[optionId] = next
      return updated
    })
  }

  const handleSubmitEnrollment = () => {
    const today = new Date().toISOString().slice(0, 10)
    const ref = `ENR-${Date.now().toString(36).toUpperCase()}`
    const newEnrollments: VoluntaryBenefitEnrollment[] = selectedOptions.map((o) => {
      const count = beneficiaries[o.optionId]?.length ?? 1
      return {
        optionId: o.optionId,
        name: o.name,
        status: 'Pending',
        enrolledDate: today,
        monthlyPremiumEmployee: netMonthlyPremium(o) * count,
      }
    })
    setEnrolled((prev) => [...prev, ...newEnrollments])
    setBeneficiaries({})
    setPendingRef(ref)
    setEnrollStep('success')
  }

  const categories = programRaw.categories.filter(
    (cat) => cat === 'All' || availableOptions.some((o) => o.category === cat)
  )

  const howSteps = [
    { n: '1', title: t('topup.howStep1Title'), body: t('topup.howStep1Body') },
    { n: '2', title: t('topup.howStep2Title'), body: t('topup.howStep2Body') },
    { n: '3', title: t('topup.howStep3Title'), body: t('topup.howStep3Body') },
  ]

  return (
    <div className="page topup-page">
      <PageHeader
        badge={t('topup.badge')}
        title={t('topup.title')}
        description={t('topup.description', { product: primary.productName })}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              openChatWithPrompt('What voluntary top-up benefits do you recommend for me?')
            }
          >
            {t('common.askAIForAdvice')}
          </button>
        }
      />

      {/* How it works — visual 3-step */}
      <section className="topup-steps" aria-label={t('topup.howWorks')}>
        {howSteps.map((step) => (
          <div key={step.n} className="topup-step">
            <span className="topup-step-num" aria-hidden="true">
              {step.n}
            </span>
            <div>
              <h3 className="topup-step-title">{step.title}</h3>
              <p className="topup-step-body">{step.body}</p>
            </div>
          </div>
        ))}
      </section>

      {enrolled.length > 0 && (
        <section className="topup-enrolled-section" aria-labelledby="enrolled-heading">
          <h2 id="enrolled-heading" className="section-title">
            {t('topup.activeTopups')}
          </h2>
          <ul className="topup-enrolled-list">
            {enrolled.map((item) => (
              <li key={item.optionId} className="topup-enrolled-item">
                <div className="topup-enrolled-main">
                  <strong>{item.name}</strong>
                  <span className="topup-enrolled-meta">
                    {t('topup.enrolledOn', {
                      date: item.enrolledDate,
                      amount: formatCurrency(item.monthlyPremiumEmployee),
                    })}
                  </span>
                </div>
                <StatusBadge status={item.status} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {recommendations.length > 0 && (
        <section className="topup-rec-banner" aria-labelledby="topup-rec-heading">
          <h2 id="topup-rec-heading" className="visually-hidden">
            {t('topup.recommendedHidden')}
          </h2>
          <span className="rec-banner-label">{t('common.recommendedForYou')}</span>
          <ul className="topup-rec-list">
            {recommendations.slice(0, 3).map((opt) => {
              const eligible = eligibleMembersFor(opt)
              const selfId = eligible.find((m) => m.isEmployee)?.id ?? eligible[0]?.id
              const isOn = (beneficiaries[opt.optionId]?.length ?? 0) > 0
              return (
                <li key={opt.optionId}>
                  <button
                    type="button"
                    className={`topup-rec-chip${isOn ? ' topup-rec-chip--selected' : ''}`}
                    onClick={() => selfId && toggleBeneficiary(opt.optionId, selfId)}
                    aria-pressed={isOn}
                  >
                    <strong>{opt.name}</strong>
                    <span>
                      {formatCurrency(netMonthlyPremium(opt))}
                      {t('common.perMonth')}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <div className="topup-toolbar">
        <div className="category-tabs" role="tablist" aria-label={t('topup.filterCategory')}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              id={`topup-tab-${cat.replace(/\s+/g, '-')}`}
              aria-selected={category === cat}
              aria-controls="topup-options-panel"
              className={`category-tab${category === cat ? ' category-tab--active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {tc(cat)}
            </button>
          ))}
        </div>
        <p className="topup-count" aria-live="polite">
          {t('topup.countAvailable', { count: filtered.length })}
        </p>
      </div>

      <div className="topup-layout">
        <section
          id="topup-options-panel"
          role="tabpanel"
          aria-labelledby={`topup-tab-${category.replace(/\s+/g, '-')}`}
          className="topup-options-grid"
        >
          {filtered.length === 0 ? (
            <div className="topup-empty card">
              <p>{t('topup.emptyCategory')}</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => openChatWithPrompt('What voluntary benefits can I add to my plan?')}
              >
                {t('common.askAI')}
              </button>
            </div>
          ) : (
            filtered.map((option) => (
              <TopUpOptionCard
                key={option.optionId}
                option={option}
                eligibleMembers={eligibleMembersFor(option)}
                selectedMembers={beneficiaries[option.optionId] ?? []}
                onToggleMember={(memberId) => toggleBeneficiary(option.optionId, memberId)}
                onAskAI={() =>
                  openChatWithPrompt(`Tell me about ${option.name} voluntary top-up benefit`)
                }
              />
            ))
          )}
        </section>

        <aside className="topup-summary card" aria-labelledby="topup-summary-heading">
          <h2 id="topup-summary-heading" className="topup-summary-title">
            {t('topup.yourSelection')}
          </h2>
          {selectedOptions.length === 0 ? (
            <p className="topup-summary-empty">{t('topup.selectionEmpty')}</p>
          ) : (
            <>
              <ul className="topup-summary-list">
                {selectedOptions.map((o) => {
                  const ids = beneficiaries[o.optionId] ?? []
                  const names = ids
                    .map((id) => {
                      const m = family.find((fm) => fm.id === id)
                      return m ? memberLabel(m, t) : ''
                    })
                    .filter(Boolean)
                    .join(', ')
                  return (
                    <li key={o.optionId}>
                      <div className="topup-summary-line">
                        <span className="topup-summary-name">{o.name}</span>
                        <span className="topup-summary-price">
                          {formatCurrency(netMonthlyPremium(o) * ids.length)}
                          {t('common.perMonth')}
                        </span>
                      </div>
                      <span className="topup-summary-for">
                        {t('topup.summaryFor', { names })}
                      </span>
                    </li>
                  )
                })}
              </ul>
              <dl className="topup-summary-total">
                <dt>{t('topup.totalEmployee')}</dt>
                <dd>
                  {formatCurrency(selectedTotal)}
                  {t('common.perMonthFull')}
                </dd>
              </dl>
              <p className="topup-summary-people">
                {t('topup.selectionPeople', {
                  count: selectedOptions.length,
                  people: totalPeople,
                })}
              </p>
              <p className="form-hint">
                {t('topup.billedVia', {
                  name: `${employee.firstName} ${employee.lastName}`,
                })}
              </p>
            </>
          )}
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={selectedOptions.length === 0}
            onClick={() => setEnrollStep('review')}
          >
            {t('topup.reviewApply')}
          </button>
        </aside>
      </div>

      <CompliancePanel />

      {enrollStep === 'review' && selectedOptions.length > 0 && (
        <EnrollmentModal
          options={selectedOptions}
          beneficiaries={beneficiaries}
          family={family}
          total={selectedTotal}
          effectiveDateNote={program.effectiveDateNote}
          onClose={() => setEnrollStep('idle')}
          onConfirm={handleSubmitEnrollment}
        />
      )}

      {enrollStep === 'success' && (
        <SuccessModal reference={pendingRef} onClose={() => setEnrollStep('idle')} />
      )}
    </div>
  )
}

function TopUpOptionCard({
  option,
  eligibleMembers,
  selectedMembers,
  onToggleMember,
  onAskAI,
}: {
  option: TopUpFlexiOption
  eligibleMembers: FamilyMember[]
  selectedMembers: string[]
  onToggleMember: (memberId: string) => void
  onAskAI: () => void
}) {
  const { t, tc, formatCurrency } = useTranslation()
  const net = netMonthlyPremium(option)
  const employerShare = option.monthlyPremiumEmployee - net
  const employerPct = option.employerSubsidyPercent
  const youPct = 100 - employerPct
  const familyEligible = option.eligibleAudience.includes('Dependent')
  const selectedCount = selectedMembers.length

  return (
    <article className={`topup-option-card${selectedCount > 0 ? ' topup-option-card--selected' : ''}`}>
      <header className="topup-option-header">
        <div>
          <span className="topup-option-category">{tc(option.category)}</span>
          <h3 className="topup-option-name">{option.name}</h3>
        </div>
        <div className="topup-option-badges">
          {option.popular && (
            <span className="topup-badge topup-badge--popular">{t('topup.popular')}</span>
          )}
          {option.underwritingRequired && (
            <span className="topup-badge topup-badge--uw">{t('topup.underwriting')}</span>
          )}
        </div>
      </header>

      <p className="topup-option-highlight">{option.coverageHighlight}</p>

      <ul className="topup-option-features">
        {option.features.slice(0, 3).map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>

      {/* Price split bar */}
      <div className="topup-price">
        <div className="topup-price-figures">
          <span className="topup-price-amount">
            {formatCurrency(net)}
            <span className="topup-price-unit">
              {t('common.perMonth')}
              {familyEligible ? t('topup.perPerson') : ''}
            </span>
          </span>
          <span
            className={`topup-audience-pill${familyEligible ? ' topup-audience-pill--family' : ''}`}
          >
            {familyEligible ? t('topup.eligibleFamily') : t('topup.eligibleEmployeeOnly')}
          </span>
        </div>
        {employerPct > 0 && (
          <>
            <div
              className="topup-price-bar"
              role="img"
              aria-label={`${t('topup.youPayLabel')} ${youPct}% · ${t('topup.employerPaysLabel')} ${employerPct}%`}
            >
              <span className="topup-price-seg topup-price-seg--you" style={{ width: `${youPct}%` }} />
              <span
                className="topup-price-seg topup-price-seg--employer"
                style={{ width: `${employerPct}%` }}
              />
            </div>
            <div className="topup-price-legend">
              <span>
                <i className="topup-dot topup-dot--you" aria-hidden="true" />
                {t('topup.youPayLabel')} {formatCurrency(net)}
              </span>
              <span>
                <i className="topup-dot topup-dot--employer" aria-hidden="true" />
                {t('topup.employerPaysLabel')} {formatCurrency(employerShare)}
              </span>
            </div>
          </>
        )}
      </div>

      <div className="topup-option-foot">
        <span className="topup-wait">
          {t('topup.waitingPeriod')}:{' '}
          <strong>
            {option.waitingPeriodDays === 0
              ? t('common.none')
              : `${option.waitingPeriodDays} ${t('common.days')}`}
          </strong>
        </span>
      </div>

      {/* Beneficiary selection */}
      <div className="topup-beneficiaries">
        <span className="topup-beneficiaries-label">{t('topup.coversWho')}</span>
        <div className="topup-beneficiary-chips">
          {eligibleMembers.map((m) => {
            const on = selectedMembers.includes(m.id)
            return (
              <button
                key={m.id}
                type="button"
                className={`topup-beneficiary-chip${on ? ' topup-beneficiary-chip--on' : ''}`}
                onClick={() => onToggleMember(m.id)}
                aria-pressed={on}
              >
                <span className="topup-beneficiary-check" aria-hidden="true">
                  {on ? '✓' : '+'}
                </span>
                {m.isEmployee ? t('topup.forYou') : m.firstName}
              </button>
            )
          })}
        </div>
        {selectedCount === 0 && <p className="topup-beneficiary-hint">{t('topup.beneficiaryHint')}</p>}
      </div>

      <div className="topup-option-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onAskAI}>
          {t('common.askAI')}
        </button>
      </div>
    </article>
  )
}

function EnrollmentModal({
  options,
  beneficiaries,
  family,
  total,
  effectiveDateNote,
  onClose,
  onConfirm,
}: {
  options: TopUpFlexiOption[]
  beneficiaries: Beneficiaries
  family: FamilyMember[]
  total: number
  effectiveDateNote: string
  onClose: () => void
  onConfirm: () => void
}) {
  const { t, formatCurrency } = useTranslation()
  const closeRef = useRef<HTMLButtonElement>(null)
  const [ackIpid, setAckIpid] = useState(false)
  const [ackAdvice, setAckAdvice] = useState(false)
  const [ackPayroll, setAckPayroll] = useState(false)
  const allAcked = ackIpid && ackAdvice && ackPayroll

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const hasUnderwriting = options.some((o) => o.underwritingRequired)

  const namesFor = (optionId: string) =>
    (beneficiaries[optionId] ?? [])
      .map((id) => {
        const m = family.find((fm) => fm.id === id)
        return m ? (m.isEmployee ? t('topup.forYou') : m.firstName) : ''
      })
      .filter(Boolean)
      .join(', ')

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="modal modal--wide modal--enroll"
        role="dialog"
        aria-modal="true"
        aria-labelledby="enroll-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <h2 id="enroll-modal-title">{t('topup.reviewEnrollment')}</h2>
          <button
            ref={closeRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t('services.closeDialog')}
          >
            ✕
          </button>
        </header>
        <div className="modal-body">
          <p>{t('topup.applyingFor')}</p>
          <ul className="topup-enroll-review-list">
            {options.map((o) => {
              const count = beneficiaries[o.optionId]?.length ?? 1
              return (
                <li key={o.optionId}>
                  <div>
                    <strong>{o.name}</strong>
                    <span>{t('topup.summaryFor', { names: namesFor(o.optionId) })}</span>
                  </div>
                  <span className="topup-enroll-price">
                    {formatCurrency(netMonthlyPremium(o) * count)}
                    {t('common.perMonth')}
                  </span>
                </li>
              )
            })}
          </ul>
          <dl className="topup-summary-total topup-enroll-total">
            <dt>{t('topup.totalMonthly')}</dt>
            <dd>{formatCurrency(total)}</dd>
          </dl>

          {/* Duty of advice */}
          <div className="enroll-advice" role="note">
            <span className="enroll-advice-icon" aria-hidden="true">
              🧭
            </span>
            <div>
              <strong>{t('compliance.adviceTitle')}</strong>
              <p>{t('compliance.adviceStatement')}</p>
            </div>
          </div>

          {hasUnderwriting && (
            <div className="alert alert-info" role="note">
              {t('topup.underwritingNote')}
            </div>
          )}

          <p className="form-hint">{effectiveDateNote}</p>

          {/* Acknowledgements (DDA) */}
          <div className="enroll-acks">
            <label className="topup-ack-checkbox">
              <input type="checkbox" checked={ackIpid} onChange={(e) => setAckIpid(e.target.checked)} />
              <span>{t('compliance.ackIpid')}</span>
            </label>
            <label className="topup-ack-checkbox">
              <input
                type="checkbox"
                checked={ackAdvice}
                onChange={(e) => setAckAdvice(e.target.checked)}
              />
              <span>{t('compliance.ackAdvice')}</span>
            </label>
            <label className="topup-ack-checkbox">
              <input
                type="checkbox"
                checked={ackPayroll}
                onChange={(e) => setAckPayroll(e.target.checked)}
              />
              <span>{t('topup.ackCheckbox')}</span>
            </label>
          </div>

          <p className="enroll-withdrawal">{t('compliance.withdrawalReminder')}</p>
        </div>
        <footer className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {t('common.back')}
          </button>
          <button type="button" className="btn btn-primary" disabled={!allAcked} onClick={onConfirm}>
            {t('topup.confirmEnrollment')}
          </button>
        </footer>
      </div>
    </div>
  )
}

function SuccessModal({ reference, onClose }: { reference: string; onClose: () => void }) {
  const { t } = useTranslation()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="success-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-body topup-success-body">
          <div className="success-icon" aria-hidden="true">
            ✓
          </div>
          <h2 id="success-modal-title">{t('topup.enrollmentSubmitted')}</h2>
          <p>{t('topup.enrollmentSuccess')}</p>
          <p>
            {t('topup.reference')} <code>{reference}</code>
          </p>
          <p className="enroll-withdrawal">{t('compliance.withdrawalReminder')}</p>
          <p className="form-hint">{t('topup.enrollmentPrototype')}</p>
        </div>
        <footer className="modal-footer">
          <button ref={closeRef} type="button" className="btn btn-primary" onClick={onClose}>
            {t('common.done')}
          </button>
        </footer>
      </div>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from '../../lib/i18n'
import { StatusBadge } from '../ui/StatusBadge'
import type { FamilyMember } from '../../lib/benefitsData'

interface CoverageMemberModalProps {
  member: FamilyMember
  onClose: () => void
}

function relationshipLabel(member: FamilyMember, t: (k: string) => string) {
  switch (member.relationship) {
    case 'Self':
      return t('coverage.relSelf')
    case 'Spouse':
      return t('coverage.relSpouse')
    case 'Partner':
      return t('coverage.relPartner')
    default:
      return t('coverage.relChild')
  }
}

export function CoverageMemberModal({ member, onClose }: CoverageMemberModalProps) {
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

  const initials = `${member.firstName[0] ?? ''}${member.lastName[0] ?? ''}`.toUpperCase()
  const displayName = member.isEmployee ? member.firstName : `${member.firstName}`

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="modal modal--member"
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="member-modal-header">
          <div className={`member-avatar member-avatar--${member.relationship.toLowerCase()}`} aria-hidden="true">
            {initials}
          </div>
          <div className="member-modal-headings">
            <span className="member-modal-kicker">{t('coverage.memberModalKicker')}</span>
            <h2 id="member-modal-title">
              {member.firstName} {member.lastName}
            </h2>
            <div className="member-modal-meta">
              <span className="member-rel-pill">{relationshipLabel(member, t)}</span>
              {member.age != null && (
                <span className="member-age">{t('coverage.ageYears', { age: member.age })}</span>
              )}
              <StatusBadge status={member.status} size="sm" />
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            ✕
          </button>
        </header>

        <div className="member-modal-body">
          <section className="member-modal-section">
            <h3 className="member-modal-section-title">{t('coverage.coveredUnder')}</h3>
            <div className="member-plan-chips">
              {member.coveredPlans.map((plan) => (
                <span key={plan} className="member-plan-chip">
                  {plan}
                </span>
              ))}
            </div>
          </section>

          <section className="member-modal-section">
            <h3 className="member-modal-section-title">
              {t('coverage.memberBenefitsTitle', { name: displayName })}
            </h3>
            <ul className="member-benefit-list">
              {member.benefitKeys.map((key) => (
                <li key={key}>
                  <span className="member-benefit-check" aria-hidden="true">
                    ✓
                  </span>
                  {t(key)}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <footer className="modal-footer member-modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {t('common.close')}
          </button>
          <Link to="/top-up" className="btn btn-primary" onClick={onClose}>
            {t('coverage.addCoverageFor')}
          </Link>
        </footer>
      </div>
    </div>
  )
}

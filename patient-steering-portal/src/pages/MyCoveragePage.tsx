import { useState } from 'react'
import { usePortal } from '../context/PortalContext'
import { useAskAI } from '../hooks/useAskAI'
import { Link } from 'react-router-dom'
import { useTranslation } from '../lib/i18n'
import {
  overlayProduct,
  getLocalizedGlossary,
  translateCoverageCategory,
} from '../lib/i18n/localizedContent'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { AccordionItem } from '../components/ui/Accordion'
import { CompliancePanel } from '../components/shared/CompliancePanel'
import { CoverageMemberModal } from '../components/coverage/CoverageMemberModal'
import {
  getDemoEmployee,
  getPrimaryContract,
  getWellnessContract,
  getProduct,
  getCoverageSchedule,
  getGlossary,
  getFamilyMembers,
  getCoverageSnapshot,
  type FamilyMember,
} from '../lib/benefitsData'
import { planDetailPath } from '../lib/plans'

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

export function MyCoveragePage() {
  const openChatWithPrompt = useAskAI()
  const { locale } = usePortal()
  const { t, formatCurrency } = useTranslation()
  const employee = getDemoEmployee()
  const primary = getPrimaryContract()
  const wellness = getWellnessContract()
  const snapshot = getCoverageSnapshot()
  const family = getFamilyMembers()

  const [activeMember, setActiveMember] = useState<FamilyMember | null>(null)

  const primaryProductRaw = getProduct(primary.productId)
  const wellnessProductRaw = wellness ? getProduct(wellness.productId) : null
  const primaryProduct = primaryProductRaw
    ? {
        ...primaryProductRaw,
        ...overlayProduct(locale, primary.productId, {
          description: primaryProductRaw.description,
          features: primaryProductRaw.features,
        }),
      }
    : null
  const wellnessProduct =
    wellness && wellnessProductRaw
      ? {
          ...wellnessProductRaw,
          ...overlayProduct(locale, wellness.productId, {
            description: wellnessProductRaw.description,
            features: wellnessProductRaw.features,
          }),
        }
      : null
  const schedule = getCoverageSchedule(primary.productId)
  const glossary = getLocalizedGlossary(locale, getGlossary())

  const snapStats = [
    {
      id: 'members',
      icon: '👨‍👩‍👧‍👦',
      value: String(snapshot.members),
      label: t('coverage.snapMembers'),
      sub: t('coverage.snapMembersSub', { enrolled: snapshot.enrolledMembers }),
      accent: 'navy',
    },
    {
      id: 'plans',
      icon: '🛡️',
      value: String(snapshot.plans),
      label: t('coverage.snapPlans'),
      sub: primary.productName,
      accent: 'teal',
    },
    {
      id: 'reimbursed',
      icon: '€',
      value: formatCurrency(snapshot.ytdReimbursed),
      label: t('coverage.snapReimbursed'),
      sub: t('kpi.ytdSubtext'),
      accent: 'green',
    },
    {
      id: 'renewal',
      icon: '📅',
      value: String(snapshot.daysToRenewal),
      label: t('coverage.snapRenewal'),
      sub: t('kpi.renewsOn', { date: primary.renewalDate }),
      accent: 'coral',
    },
  ] as const

  return (
    <div className="page coverage-page">
      <PageHeader
        badge={t('coverage.badge')}
        title={t('coverage.title')}
        description={t('coverage.description')}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openChatWithPrompt('Show me my current plan and benefits')}
          >
            {t('common.askAboutCoverage')}
          </button>
        }
      />

      {/* Coverage snapshot */}
      <section className="coverage-snapshot" aria-label={t('coverage.title')}>
        {snapStats.map((stat) => (
          <article key={stat.id} className={`coverage-snap coverage-snap--${stat.accent}`}>
            <span className="coverage-snap-icon" aria-hidden="true">
              {stat.icon}
            </span>
            <div className="coverage-snap-body">
              <span className="coverage-snap-value">{stat.value}</span>
              <span className="coverage-snap-label">{stat.label}</span>
              <span className="coverage-snap-sub">{stat.sub}</span>
            </div>
          </article>
        ))}
      </section>

      {/* Family coverage */}
      <section className="coverage-family" aria-labelledby="family-heading">
        <div className="section-head">
          <div>
            <h2 id="family-heading" className="section-title">
              {t('coverage.familyTitle')}
            </h2>
            <p className="section-desc">{t('coverage.familySub')}</p>
          </div>
        </div>

        <div className="family-grid">
          {family.map((member) => {
            const initials = `${member.firstName[0] ?? ''}${member.lastName[0] ?? ''}`.toUpperCase()
            return (
              <article
                key={member.id}
                className={`family-card family-card--${member.relationship.toLowerCase()}`}
              >
                <div className="family-card-top">
                  <span
                    className={`member-avatar member-avatar--${member.relationship.toLowerCase()}`}
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                  <StatusBadge status={member.status} size="sm" />
                </div>
                <h3 className="family-card-name">
                  {member.firstName} {member.lastName}
                </h3>
                <div className="family-card-meta">
                  <span className="member-rel-pill">{relationshipLabel(member, t)}</span>
                  {member.age != null && (
                    <span className="member-age">{t('coverage.ageYears', { age: member.age })}</span>
                  )}
                </div>
                <div className="family-card-plans">
                  <span className="family-card-plans-label">{t('coverage.coveredUnder')}</span>
                  <div className="member-plan-chips">
                    {member.coveredPlans.map((plan) => (
                      <span key={plan} className="member-plan-chip">
                        {plan}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="family-card-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setActiveMember(member)}
                  >
                    {t('coverage.viewMemberCoverage')}
                  </button>
                  <Link to="/top-up" className="card-link family-card-add">
                    {t('coverage.addCoverageFor')}
                  </Link>
                </div>
              </article>
            )
          })}

          <article className="family-card family-card--add">
            <span className="family-add-icon" aria-hidden="true">
              ＋
            </span>
            <h3 className="family-card-name">{t('coverage.familyHelpTitle')}</h3>
            <p className="family-add-desc">{t('coverage.familyHelpDesc')}</p>
            <div className="family-card-actions">
              <Link to="/top-up" className="btn btn-primary btn-sm">
                {t('coverage.addFamilyCoverageCta')}
              </Link>
              <Link to="/profile" className="card-link">
                {t('coverage.manageInProfile')}
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* Your plans */}
      <section className="coverage-plans" aria-labelledby="plans-heading">
        <div className="section-head">
          <div>
            <h2 id="plans-heading" className="section-title">
              {t('coverage.yourPlansTitle')}
            </h2>
            <p className="section-desc">{t('coverage.yourPlansSub')}</p>
          </div>
        </div>

        <div className="plans-grid">
          <article className="plan-card plan-card--primary">
            <header className="plan-card-header">
              <div>
                <span className="plan-card-label">{t('coverage.primaryPlan')}</span>
                <h3 className="plan-card-title">{primary.productName}</h3>
              </div>
              <StatusBadge status={primary.status} />
            </header>
            <p className="plan-card-desc">{primaryProduct?.description}</p>
            {primaryProduct && (
              <ul className="plan-feature-chips" aria-label={t('coverage.planFeatures')}>
                {primaryProduct.features.slice(0, 4).map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            <details className="plan-policy">
              <summary>{t('coverage.policyDetails')}</summary>
              <dl className="plan-meta-grid">
                <div>
                  <dt>{t('coverage.contractId')}</dt>
                  <dd>
                    <code>{primary.contractId}</code>
                  </dd>
                </div>
                <div>
                  <dt>{t('coverage.effectiveDate')}</dt>
                  <dd>{primary.effectiveDate}</dd>
                </div>
                <div>
                  <dt>{t('coverage.renewalDate')}</dt>
                  <dd>{primary.renewalDate}</dd>
                </div>
                <div>
                  <dt>{t('coverage.premiumSplit')}</dt>
                  <dd>
                    {t('common.employer')} {primary.premiumSplit?.employerPercent ?? 75}% ·{' '}
                    {t('common.you')} {primary.premiumSplit?.employeePercent ?? 25}%
                  </dd>
                </div>
                <div>
                  <dt>{t('coverage.mutuelleCard')}</dt>
                  <dd>
                    <code>{employee.mutuelleCardNumber ?? '4123 •••• •••• 2345'}</code>
                  </dd>
                </div>
                <div>
                  <dt>{t('coverage.socialSecurity')}</dt>
                  <dd>
                    <code>{employee.socialSecurityNumberMasked ?? '••• •• •• ••• ••• ••'}</code>
                  </dd>
                </div>
              </dl>
            </details>
            <div className="plan-card-footer">
              <Link to={planDetailPath('global-health-plus')} className="btn btn-secondary btn-sm">
                {t('planDetail.managePlan')}
              </Link>
            </div>
          </article>

          {wellness && wellnessProduct && (
            <article className="plan-card plan-card--addon">
              <header className="plan-card-header">
                <div>
                  <span className="plan-card-label">{t('coverage.addOn')}</span>
                  <h3 className="plan-card-title">{wellness.productName}</h3>
                </div>
                <StatusBadge status={wellness.status} />
              </header>
              <p className="plan-card-desc">{wellnessProduct.description}</p>
              <ul className="plan-feature-chips">
                {wellnessProduct.features.slice(0, 4).map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <div className="plan-card-footer">
                <Link to={planDetailPath('wellness-pack')} className="btn btn-secondary btn-sm">
                  {t('planDetail.managePlan')}
                </Link>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* Benefit schedule */}
      {schedule && (
        <section className="benefits-section" aria-labelledby="benefits-heading">
          <h2 id="benefits-heading" className="section-title">
            {t('coverage.benefitSchedule', { product: schedule.productName })}
          </h2>
          <p className="section-desc">{t('coverage.benefitScheduleDesc')}</p>

          <div className="accordion-group">
            {schedule.categories.map((cat, i) => {
              const localized = translateCoverageCategory(
                locale,
                cat.category,
                'description' in cat ? (cat.description as string | undefined) : undefined
              )
              return (
                <AccordionItem
                  key={cat.category}
                  id={`benefit-${cat.category.toLowerCase().replace(/\s/g, '-')}`}
                  title={localized.category}
                  subtitle={`${cat.benefits?.length ?? 0} ${t('common.benefits')}`}
                  defaultOpen={i === 0}
                >
                  {localized.description && (
                    <p className="benefit-category-desc">{localized.description}</p>
                  )}
                  <div className="table-wrap">
                    <table className="data-table benefit-table">
                      <caption className="visually-hidden">
                        {localized.category} {t('common.benefits')}
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">{t('common.benefit')}</th>
                          <th scope="col">{t('common.coverage')}</th>
                          <th scope="col">{t('common.limitNotes')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cat.benefits?.map((b) => (
                          <tr key={b.benefitCode}>
                            <td>
                              <strong>{b.benefitName}</strong>
                              <span className="benefit-code">{b.benefitCode}</span>
                            </td>
                            <td>{b.coverage}</td>
                            <td>
                              {[
                                'annualLimit' in b &&
                                  b.annualLimit &&
                                  `${t('coverage.limitPrefix')} ${b.annualLimit}`,
                                'frequency' in b &&
                                  b.frequency &&
                                  `${t('coverage.frequencyPrefix')} ${b.frequency}`,
                                'copay' in b &&
                                  b.copay &&
                                  `${t('coverage.copayPrefix')} ${b.copay}`,
                                'notes' in b && b.notes,
                              ]
                                .filter(Boolean)
                                .join(' · ') || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </AccordionItem>
              )
            })}
          </div>
        </section>
      )}

      {/* Help CTA */}
      <section className="coverage-cta card" aria-labelledby="cta-heading">
        <h2 id="cta-heading" className="card-title">
          {t('coverage.notSureTitle')}
        </h2>
        <p>{t('coverage.notSureDesc')}</p>
        <div className="cta-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openChatWithPrompt('Am I covered for a private hospital room?')}
          >
            {t('coverage.checkHospitalization')}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => openChatWithPrompt('Am I covered when traveling abroad?')}
          >
            {t('coverage.checkTravel')}
          </button>
        </div>
      </section>

      {/* Glossary (secondary, collapsible) */}
      <details className="glossary-details">
        <summary>{t('coverage.glossaryTitle')}</summary>
        <dl className="glossary-list">
          {Object.entries(glossary).map(([term, def]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{def}</dd>
            </div>
          ))}
        </dl>
      </details>

      {/* Pre-contractual & regulatory */}
      <CompliancePanel />

      {activeMember && (
        <CoverageMemberModal member={activeMember} onClose={() => setActiveMember(null)} />
      )}
    </div>
  )
}

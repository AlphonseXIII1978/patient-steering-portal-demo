import { Link, Navigate, useParams } from 'react-router-dom'
import { useMemo } from 'react'
import { usePortal } from '../context/PortalContext'
import { useAskAI } from '../hooks/useAskAI'
import { useTranslation } from '../lib/i18n'
import {
  overlayProduct,
  overlayService,
  getLocalizedGlossary,
  translateCoverageCategory,
} from '../lib/i18n/localizedContent'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { AccordionItem } from '../components/ui/Accordion'
import {
  getContractByProductId,
  getServicesForProduct,
  getBenefitsUtilization,
  getClaimsForEmployee,
  getProduct,
  getCoverageSchedule,
  getGlossary,
} from '../lib/benefitsData'
import {
  getProductIdForSlug,
  isPlanSlug,
  type PlanSlug,
} from '../lib/plans'

export function PlanDetailPage() {
  const { planSlug } = useParams<{ planSlug: string }>()
  const openChatWithPrompt = useAskAI()
  const { locale } = usePortal()
  const { t, tc, formatCurrency } = useTranslation()

  if (!planSlug || !isPlanSlug(planSlug)) {
    return <Navigate to="/coverage" replace />
  }

  const slug = planSlug as PlanSlug
  const productId = getProductIdForSlug(slug)
  const contract = getContractByProductId(productId)
  const productRaw = getProduct(productId)
  const product = productRaw
    ? {
        ...productRaw,
        ...overlayProduct(locale, productId, {
          description: productRaw.description,
          features: productRaw.features,
        }),
      }
    : null

  if (!contract || !product) {
    return <Navigate to="/coverage" replace />
  }

  const schedule = slug === 'global-health-plus' ? getCoverageSchedule(productId) : null
  const glossary = getLocalizedGlossary(locale, getGlossary())
  const planServices = useMemo(
    () =>
      getServicesForProduct(productId).map((s) => ({
        ...s,
        ...overlayService(locale, s.serviceId, s),
      })),
    [productId, locale]
  )
  const utilization = useMemo(
    () => (slug === 'wellness-pack' ? getBenefitsUtilization(locale) : []),
    [slug, locale]
  )
  const wellnessUtil = utilization.filter((m) => m.id === 'gym' || m.id === 'screening')
  const recentClaims = getClaimsForEmployee().slice(0, 2)

  const isPrimary = slug === 'global-health-plus'

  return (
    <div className="page plan-detail-page">
      <PageHeader
        badge={isPrimary ? t('planDetail.primaryBadge') : t('planDetail.addOnBadge')}
        title={contract.productName}
        description={product.description}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              openChatWithPrompt(
                isPrimary
                  ? 'Show me my current plan and benefits'
                  : 'What wellness benefits are included?'
              )
            }
          >
            {t('common.askAboutCoverage')}
          </button>
        }
      />

      <section className="plan-detail-hero card" aria-labelledby="plan-status-heading">
        <h2 id="plan-status-heading" className="visually-hidden">
          {t('planDetail.planStatus')}
        </h2>
        <div className="plan-detail-hero-top">
          <StatusBadge status={contract.status} />
          <span className="plan-detail-tier">{product.tier ?? product.productType}</span>
        </div>
        <dl className="plan-detail-stats">
          <div>
            <dt>{t('coverage.contractId')}</dt>
            <dd>
              <code>{contract.contractId}</code>
            </dd>
          </div>
          <div>
            <dt>{t('coverage.effectiveDate')}</dt>
            <dd>{contract.effectiveDate}</dd>
          </div>
          <div>
            <dt>{t('coverage.renewalDate')}</dt>
            <dd>{contract.renewalDate}</dd>
          </div>
          {contract.premiumSplit && (
            <div>
              <dt>{t('coverage.premiumSplit')}</dt>
              <dd>
                {t('common.employer')} {contract.premiumSplit.employerPercent}% · {t('common.you')}{' '}
                {contract.premiumSplit.employeePercent}%
              </dd>
            </div>
          )}
          {!contract.premiumSplit && product.annualPremiumEmployee != null && (
            <div>
              <dt>{t('planDetail.annualPremium')}</dt>
              <dd>
                {formatCurrency(product.annualPremiumEmployee)} {t('planDetail.employeeShare')}
              </dd>
            </div>
          )}
          {isPrimary && (
            <div>
              <dt>{t('home.dependents')}</dt>
              <dd>{contract.dependents?.length ?? 0}</dd>
            </div>
          )}
        </dl>
      </section>

      <div className="plan-detail-layout">
        <div className="plan-detail-main">
          <section className="card" aria-labelledby="features-heading">
            <h2 id="features-heading" className="card-title">
              {t('planDetail.includedFeatures')}
            </h2>
            <ul className="feature-list">
              {product.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </section>

          {schedule && (
            <section className="benefits-section" aria-labelledby="schedule-heading">
              <h2 id="schedule-heading" className="section-title">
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
                      id={`plan-benefit-${cat.category.toLowerCase().replace(/\s/g, '-')}`}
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

          {slug === 'wellness-pack' && wellnessUtil.length > 0 && (
            <section className="card" aria-labelledby="util-heading">
              <h2 id="util-heading" className="card-title">
                {t('planDetail.yourUtilization')}
              </h2>
              <ul className="plan-util-list">
                {wellnessUtil.map((meter) => (
                  <li key={meter.id} className={`plan-util-item plan-util-item--${meter.status}`}>
                    <div className="plan-util-header">
                      <strong>{meter.label}</strong>
                      <span>
                        {meter.id === 'gym'
                          ? meter.used > 0
                            ? t('home.claimed')
                            : t('home.availableLabel')
                          : `${meter.used}/${meter.total}`}
                      </span>
                    </div>
                    <p className="plan-util-hint">{meter.hint}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {planServices.length > 0 && (
            <section className="card" aria-labelledby="services-heading">
              <h2 id="services-heading" className="card-title">
                {t('planDetail.includedServices')}
              </h2>
              <ul className="plan-service-list">
                {planServices.map((svc) => (
                  <li key={svc.serviceId} className="plan-service-item">
                    <div>
                      <span className="plan-service-cat">{tc(svc.category)}</span>
                      <strong>{svc.name}</strong>
                      <p>{svc.description}</p>
                    </div>
                    <Link to="/services" className="btn btn-secondary btn-sm">
                      {t('services.accessService')}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="plan-detail-sidebar">
          <section className="card" aria-labelledby="actions-heading">
            <h2 id="actions-heading" className="card-title">
              {t('planDetail.quickActions')}
            </h2>
            <ul className="plan-action-list">
              <li>
                <Link to="/coverage" className="plan-action-link">
                  {t('planDetail.viewFullCoverage')}
                </Link>
              </li>
              {isPrimary && (
                <>
                  <li>
                    <Link to="/claims?new=true" className="plan-action-link">
                      {t('home.submitClaim')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile" className="plan-action-link">
                      {t('planDetail.manageProfile')}
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="plan-action-link plan-action-link--btn"
                      onClick={() => openChatWithPrompt('Am I covered when traveling abroad?')}
                    >
                      {t('coverage.checkTravel')}
                    </button>
                  </li>
                </>
              )}
              {!isPrimary && (
                <>
                  <li>
                    <Link to="/services" className="plan-action-link">
                      {t('planDetail.browseWellnessServices')}
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="plan-action-link plan-action-link--btn"
                      onClick={() => openChatWithPrompt('What wellness benefits are included?')}
                    >
                      {t('planDetail.askWellness')}
                    </button>
                  </li>
                </>
              )}
            </ul>
          </section>

          {isPrimary && recentClaims.length > 0 && (
            <section className="card" aria-labelledby="claims-heading">
              <h2 id="claims-heading" className="card-title">
                {t('planDetail.recentClaims')}
              </h2>
              <ul className="plan-claims-list">
                {recentClaims.map((claim) => (
                  <li key={claim.claimId}>
                    <Link to="/claims" className="plan-claim-link">
                      <strong>{claim.type}</strong>
                      <span>{claim.claimId}</span>
                      <StatusBadge status={claim.status} size="sm" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card glossary-card" aria-labelledby="glossary-heading">
            <h2 id="glossary-heading" className="card-title">
              {t('coverage.glossaryTitle')}
            </h2>
            <dl className="glossary-list">
              {Object.entries(glossary)
                .slice(0, 3)
                .map(([term, def]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{def}</dd>
                  </div>
                ))}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  )
}

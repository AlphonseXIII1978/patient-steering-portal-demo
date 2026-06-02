import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { getDemoEmployee, getPrimaryContract } from '../lib/benefitsData'
import { useTranslation } from '../lib/i18n'

interface MenuItem {
  to: string
  labelKey: string
  hintKey: string
}

const CARE_LINKS: MenuItem[] = [
  { to: '/symptom-checker', labelKey: 'more.symptomChecker', hintKey: 'more.symptomCheckerHint' },
  { to: '/appointments/book', labelKey: 'more.careRecommendation', hintKey: 'more.careRecommendationHint' },
  { to: '/appointments', labelKey: 'more.appointments', hintKey: 'more.appointmentsHint' },
]

const PLAN_LINKS: MenuItem[] = [
  { to: '/coverage', labelKey: 'more.planDetails', hintKey: 'more.planDetailsHint' },
  { to: '/services', labelKey: 'more.services', hintKey: 'more.servicesHint' },
  { to: '/top-up', labelKey: 'more.enhancements', hintKey: 'more.enhancementsHint' },
]

const ADMIN_LINKS: MenuItem[] = [
  { to: '/claims', labelKey: 'more.reimbursements', hintKey: 'more.reimbursementsHint' },
  { to: '/contact', labelKey: 'more.support', hintKey: 'more.supportHint' },
  { to: '/profile', labelKey: 'more.profile', hintKey: 'more.profileHint' },
]

function MenuSection({
  title,
  items,
}: {
  title: string
  items: MenuItem[]
}) {
  const { t } = useTranslation()

  return (
    <section className="more-section">
      <h2 className="more-section-title">{title}</h2>
      <ul className="more-menu">
        {items.map((item) => (
          <li key={item.to}>
            <Link to={item.to} className="more-menu-link">
              <span className="more-menu-label">{t(item.labelKey)}</span>
              <span className="more-menu-hint">{t(item.hintKey)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function MorePage() {
  const { t } = useTranslation()
  const employee = getDemoEmployee()
  const primary = getPrimaryContract()

  return (
    <div className="portal-page">
      <PageHeader
        title={t('more.title')}
        description={t('more.description')}
        badge={t('more.badge')}
      />

      <div className="more-plan-chip" aria-label={t('more.currentPlan')}>
        <span className="more-plan-chip-label">{t('more.currentPlan')}</span>
        <strong>{primary.productName}</strong>
        <span className="more-plan-chip-meta">
          {employee.firstName} {employee.lastName} · {employee.workLocation}
        </span>
      </div>

      <MenuSection title={t('more.sectionCare')} items={CARE_LINKS} />
      <MenuSection title={t('more.sectionPlan')} items={PLAN_LINKS} />
      <MenuSection title={t('more.sectionAdmin')} items={ADMIN_LINKS} />

      <p className="more-footnote">{t('more.footnote')}</p>
    </div>
  )
}

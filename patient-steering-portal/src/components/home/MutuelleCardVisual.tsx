import type { Contract, Employee } from '../../types'
import { useTranslation } from '../../lib/i18n'

export function formatMutuelleCardNumber(raw?: string): string {
  if (!raw) return '4123 4567 8901 2345'
  const digits = raw.replace(/\D/g, '')
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
}

interface MutuelleCardVisualProps {
  employee: Employee
  primaryContract: Contract
  compact?: boolean
}

export function MutuelleCardVisual({ employee, primaryContract, compact }: MutuelleCardVisualProps) {
  const { t } = useTranslation()
  const cardNumber = formatMutuelleCardNumber(employee.mutuelleCardNumber)

  return (
    <div
      className={`mutuelle-card${compact ? ' mutuelle-card--compact' : ''}`}
      aria-label={t('home.medicalCertificateCard')}
    >
      <div className="mutuelle-card-shine" aria-hidden="true" />
      <header className="mutuelle-card-header">
        <div className="mutuelle-card-brand">
          <span className="mutuelle-card-logo" aria-hidden="true">
            EB
          </span>
          <div>
            <strong>EB Solutions</strong>
            <span>{t('home.mutuelleCardSubtitle')}</span>
          </div>
        </div>
        <span className="mutuelle-card-chip" aria-hidden="true">
          {t('home.tiersPayant')}
        </span>
      </header>
      <div className="mutuelle-card-body">
        <p className="mutuelle-card-name">
          {employee.firstName} {employee.lastName}
        </p>
        <p className="mutuelle-card-plan">{primaryContract.productName}</p>
        <p className="mutuelle-card-number" aria-label={t('home.cardNumberLabel')}>
          {cardNumber}
        </p>
      </div>
      <footer className="mutuelle-card-footer">
        <div>
          <span className="mutuelle-card-meta-label">{t('home.validFrom')}</span>
          <span>{primaryContract.effectiveDate}</span>
        </div>
        <div>
          <span className="mutuelle-card-meta-label">{t('home.validUntil')}</span>
          <span>{primaryContract.renewalDate}</span>
        </div>
        <div className="mutuelle-card-id">
          <span className="mutuelle-card-meta-label">{t('home.memberId')}</span>
          <span>{employee.employeeId}</span>
        </div>
      </footer>
    </div>
  )
}

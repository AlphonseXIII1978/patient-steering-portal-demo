import { useEffect, useRef } from 'react'
import type { Contract, Employee } from '../../types'
import { useTranslation } from '../../lib/i18n'
import { MutuelleCardVisual, formatMutuelleCardNumber } from './MutuelleCardVisual'

interface MutuelleCardModalProps {
  open: boolean
  onClose: () => void
  employee: Employee
  primaryContract: Contract
}

export function MutuelleCardModal({
  open,
  onClose,
  employee,
  primaryContract,
}: MutuelleCardModalProps) {
  const { t } = useTranslation()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (open) closeRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="modal modal--card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mutuelle-card-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <h2 id="mutuelle-card-modal-title">{t('home.medicalCertificateCard')}</h2>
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
        <div className="modal-body mutuelle-card-modal-body">
          <MutuelleCardVisual employee={employee} primaryContract={primaryContract} />
          <dl className="mutuelle-card-details">
            <div>
              <dt>{t('home.cardNumberLabel')}</dt>
              <dd>
                <code>{formatMutuelleCardNumber(employee.mutuelleCardNumber)}</code>
              </dd>
            </div>
            <div>
              <dt>{t('coverage.socialSecurity')}</dt>
              <dd>
                <code>{employee.socialSecurityNumberMasked ?? '—'}</code>
              </dd>
            </div>
            <div>
              <dt>{t('common.employer')}</dt>
              <dd>{employee.company}</dd>
            </div>
            <div>
              <dt>{t('home.cardUsageHint')}</dt>
              <dd>{t('home.cardUsageDesc')}</dd>
            </div>
          </dl>
        </div>
        <footer className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {t('common.close')}
          </button>
        </footer>
      </div>
    </div>
  )
}

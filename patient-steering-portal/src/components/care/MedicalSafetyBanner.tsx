import { useTranslation } from '../../lib/i18n'

export function MedicalSafetyBanner({ compact }: { compact?: boolean }) {
  const { t } = useTranslation()

  return (
    <aside
      className={`medical-safety${compact ? ' medical-safety--compact' : ''}`}
      role="note"
      aria-label={t('safety.aria')}
    >
      <p className="medical-safety-proto">{t('safety.prototype')}</p>
      <p className="medical-safety-not-advice">{t('safety.notMedicalAdvice')}</p>
      <div className="medical-safety-emergency">
        <a href="tel:15" className="medical-safety-tel medical-safety-tel--primary">
          {t('safety.call15')}
        </a>
        <a href="tel:112" className="medical-safety-tel">
          {t('safety.call112')}
        </a>
      </div>
      <p className="medical-safety-escalate">{t('safety.escalate')}</p>
    </aside>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { useTranslation } from '../lib/i18n'

const STORAGE_KEY = 'eb-prevention-reminder-v1'

export function DigitalHealthProgramPage() {
  const { t } = useTranslation()
  const [reminderOn, setReminderOn] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'on'
    } catch {
      return false
    }
  })

  const toggleReminder = () => {
    const next = !reminderOn
    setReminderOn(next)
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off')
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="portal-page">
      <PageHeader
        title={t('digitalHealth.programTitle')}
        description={t('digitalHealth.programDescription')}
        badge={t('digitalHealth.programBadge')}
      />
      <article className="prevention-program">
        <h2>{t('digitalHealth.fluTitle')}</h2>
        <p>{t('digitalHealth.fluBody')}</p>
        <ul className="prevention-program-steps">
          <li>{t('digitalHealth.fluStep1')}</li>
          <li>{t('digitalHealth.fluStep2')}</li>
          <li>{t('digitalHealth.fluStep3')}</li>
        </ul>
        <label className="prevention-reminder-toggle">
          <input type="checkbox" checked={reminderOn} onChange={toggleReminder} />
          <span>{t('digitalHealth.reminderLabel')}</span>
        </label>
        {reminderOn && (
          <p className="prevention-reminder-active" role="status">
            {t('digitalHealth.reminderActive', { date: '2026-10-15' })}
          </p>
        )}
        <Link to="/providers/search" className="btn btn-primary">
          {t('digitalHealth.findPharmacy')}
        </Link>
        <Link to="/digital-health" className="btn btn-secondary">
          {t('common.back')}
        </Link>
      </article>
    </div>
  )
}

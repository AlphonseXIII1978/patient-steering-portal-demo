import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { AppointmentBookWizard } from '../components/booking/AppointmentBookWizard'
import { JourneyStrip } from '../components/shared/JourneyStrip'
import { useCareJourney } from '../context/CareJourneyContext'
import { useTranslation } from '../lib/i18n'

export function AppointmentBookPage() {
  const { t } = useTranslation()
  const { booking, updateBooking, triage } = useCareJourney()

  useEffect(() => {
    if (!booking && triage) {
      updateBooking({
        intent: 'online',
        specialtyId: triage.specialtyId,
        suggestedSpecialtyId: triage.specialtyId,
        specialtyModified: false,
        channel: triage.recommendedChannels[0] ?? 'video',
        timing: 'asap',
      })
    }
  }, [booking, triage, updateBooking])

  return (
    <div className="portal-page">
      <PageHeader
        title={t('pages.appointmentBook.title')}
        description={t('pages.appointmentBook.description')}
        badge={t('pages.appointmentBook.badge')}
      />
      <Link to="/teleconsult" className="booking-teleconsult-banner">
        <span aria-hidden="true">⚡</span>
        <span className="booking-teleconsult-banner__copy">
          <strong>{t('booking.teleconsultCrossSell')}</strong>
          <span>{t('booking.teleconsultCrossSellHint')}</span>
        </span>
        <span aria-hidden="true">→</span>
      </Link>
      <JourneyStrip />
      <AppointmentBookWizard />
    </div>
  )
}

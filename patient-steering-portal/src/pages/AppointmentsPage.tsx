import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { useCareJourney } from '../context/CareJourneyContext'
import { getSpecialtyLabel } from '../lib/careData'
import { usePortal } from '../context/PortalContext'
import { useTranslation } from '../lib/i18n'

export function AppointmentsPage() {
  const { appointments, cancelAppointment } = useCareJourney()
  const { locale } = usePortal()
  const { t } = useTranslation()

  const active = appointments.filter((a) => a.status !== 'cancelled')
  const upcoming = active.filter((a) => a.status === 'confirmed')

  return (
    <div className="portal-page">
      <PageHeader
        title={t('pages.appointments.title')}
        description={t('pages.appointments.description')}
        badge={t('pages.appointments.badge')}
        actions={
          <Link to="/appointments/book" className="btn btn-primary">
            {t('pages.appointmentBook.title')}
          </Link>
        }
      />

      {upcoming.length === 0 && active.length === 0 ? (
        <p className="appointments-empty">{t('appointments.empty')}</p>
      ) : (
        <ul className="appointments-list">
          {active.map((apt) => (
            <li key={apt.appointmentId} className="appointment-card">
              <div className="appointment-card-main">
                <strong>{apt.providerName}</strong>
                <span>
                  {apt.date} · {apt.time} · {t(`booking.channel.${apt.channel}`)}
                </span>
                <span className="appointment-specialty">
                  {getSpecialtyLabel(apt.specialtyId, locale)}
                </span>
              </div>
              <div className="appointment-card-actions">
                <span className={`status-pill status-pill--${apt.status}`}>
                  {t(`appointments.status.${apt.status}`)}
                </span>
                {apt.status === 'confirmed' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => cancelAppointment(apt.appointmentId)}
                  >
                    {t('appointments.cancel')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

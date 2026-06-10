import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'
import { useCareJourney } from '../context/CareJourneyContext'
import { getRescheduleSlots, groupSlotsByDate } from '../lib/bookingSearch'
import { getSpecialtyLabel } from '../lib/careData'
import { appointmentNeedsAuthorization, countPendingFollowUps } from '../lib/followUpEngine'
import { usePortal } from '../context/PortalContext'
import { useTranslation } from '../lib/i18n'
import type { BookedAppointment } from '../types'

function ReschedulePanel({
  appointment,
  onClose,
}: {
  appointment: BookedAppointment
  onClose: () => void
}) {
  const { rescheduleAppointment } = useCareJourney()
  const { t } = useTranslation()
  const slotsByDate = useMemo(
    () => groupSlotsByDate(getRescheduleSlots(appointment)),
    [appointment]
  )
  const dates = Object.keys(slotsByDate)

  return (
    <div className="reschedule-panel" role="region" aria-label={t('appointments.reschedule')}>
      <p className="reschedule-panel__hint">{t('appointments.reschedulePick')}</p>
      {dates.length === 0 ? (
        <p className="reschedule-panel__empty">{t('appointments.rescheduleNoSlots')}</p>
      ) : (
        dates.map((date) => (
          <div key={date} className="reschedule-panel__group">
            <span className="reschedule-panel__date">{date}</span>
            <div className="reschedule-panel__slots">
              {slotsByDate[date].map((slot) => (
                <button
                  key={slot.slotId}
                  type="button"
                  className="reschedule-slot"
                  onClick={() => {
                    rescheduleAppointment(appointment.appointmentId, {
                      date: slot.date,
                      time: slot.time,
                      channel: slot.channel as BookedAppointment['channel'],
                    })
                    onClose()
                  }}
                >
                  {slot.time}
                  <span className="reschedule-slot__channel">
                    {t(`booking.channel.${slot.channel}`)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))
      )}
      <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
        {t('appointments.rescheduleClose')}
      </button>
    </div>
  )
}

export function AppointmentsPage() {
  const { appointments, cancelAppointment, followUps } = useCareJourney()
  const { locale } = usePortal()
  const { t } = useTranslation()
  const [reschedulingId, setReschedulingId] = useState<string | null>(null)

  const active = appointments.filter((a) => a.status !== 'cancelled')
  const upcoming = active.filter((a) => a.status === 'confirmed')
  const pendingFollowUps = countPendingFollowUps(appointments, followUps, locale)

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

      <div className="appointments-product-strip">
        <Link to="/teleconsult" className="appointments-product-link">
          <span aria-hidden="true">⚡</span> {t('appointments.teleconsultLink')}
        </Link>
        {pendingFollowUps > 0 && (
          <Link to="/follow-up" className="appointments-product-link appointments-product-link--followup">
            <span aria-hidden="true">🔔</span>{' '}
            {t('appointments.followUpLink', { count: pendingFollowUps })}
          </Link>
        )}
      </div>

      {upcoming.length === 0 && active.length === 0 ? (
        <p className="appointments-empty">{t('appointments.empty')}</p>
      ) : (
        <ul className="appointments-list">
          {active.map((apt) => {
            const needsAuth = appointmentNeedsAuthorization(apt)
            const authStatus = followUps[apt.appointmentId]?.authorizationStatus ?? 'required'
            const isRescheduling = reschedulingId === apt.appointmentId
            return (
              <li key={apt.appointmentId} className="appointment-card">
                <div className="appointment-card-main">
                  <strong>
                    {apt.providerName}
                    {apt.product === 'teleconsult24' && (
                      <span className="appointment-product-tag">{t('teleconsult.badge')}</span>
                    )}
                  </strong>
                  <span>
                    {apt.date} · {apt.time} · {t(`booking.channel.${apt.channel}`)}
                  </span>
                  {apt.rescheduledFrom && (
                    <span className="appointment-rescheduled-tag">
                      {t('appointments.rescheduledFrom', {
                        date: apt.rescheduledFrom.date,
                        time: apt.rescheduledFrom.time,
                      })}
                    </span>
                  )}
                  <span className="appointment-specialty">
                    {getSpecialtyLabel(apt.specialtyId, locale)}
                  </span>
                  {needsAuth && (
                    <Link
                      to="/follow-up"
                      className={`appointment-auth-flag appointment-auth-flag--${authStatus}`}
                    >
                      {t(`appointments.auth.${authStatus}`)}
                    </Link>
                  )}
                </div>
                <div className="appointment-card-actions">
                  <span className={`status-pill status-pill--${apt.status}`}>
                    {t(`appointments.status.${apt.status}`)}
                  </span>
                  {apt.status === 'confirmed' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        aria-expanded={isRescheduling}
                        onClick={() =>
                          setReschedulingId(isRescheduling ? null : apt.appointmentId)
                        }
                      >
                        {t('appointments.reschedule')}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => cancelAppointment(apt.appointmentId)}
                      >
                        {t('appointments.cancel')}
                      </button>
                    </>
                  )}
                  {apt.status === 'completed' && (
                    <Link to="/follow-up" className="btn btn-secondary btn-sm">
                      {t('appointments.followUpCta')}
                    </Link>
                  )}
                </div>
                {isRescheduling && (
                  <ReschedulePanel
                    appointment={apt}
                    onClose={() => setReschedulingId(null)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

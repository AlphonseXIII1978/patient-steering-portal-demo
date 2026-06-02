import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from '../../lib/i18n'
import {
  ADVISOR,
  getBookingDays,
  getTimeSlots,
  formatBookingSummary,
  bookingWeekday,
  bookingMonth,
  type ConsultationType,
} from '../../lib/contactAdvisor'

const CONSULTATION_TYPES: ConsultationType[] = ['lifePlanning', 'insuranceAdvisory']

export function ConsultationBooking() {
  const { t, locale } = useTranslation()
  const bookingDays = useMemo(() => getBookingDays(12), [])

  const [consultationType, setConsultationType] = useState<ConsultationType>('lifePlanning')
  const [selectedDate, setSelectedDate] = useState(bookingDays[0]?.date ?? '')
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  const typeLabels: Record<ConsultationType, string> = {
    lifePlanning: t('contact.consultLifePlanning'),
    insuranceAdvisory: t('contact.consultInsurance'),
  }

  const slots = useMemo(
    () => (selectedDate ? getTimeSlots(selectedDate, consultationType) : []),
    [selectedDate, consultationType]
  )

  const selectedDay = bookingDays.find((d) => d.date === selectedDate)

  const handleTypeChange = (type: ConsultationType) => {
    setConsultationType(type)
    setSelectedTime(null)
    setConfirmed(false)
  }

  const handleDateChange = (date: string) => {
    setSelectedDate(date)
    setSelectedTime(null)
    setConfirmed(false)
  }

  const handleConfirm = (e: FormEvent) => {
    e.preventDefault()
    if (!selectedTime) return
    setConfirmed(true)
  }

  if (confirmed && selectedTime) {
    return (
      <div className="contact-booking-confirmed card">
        <div className="contact-booking-confirmed-icon" aria-hidden="true">
          ✓
        </div>
        <h3 className="contact-booking-confirmed-title">{t('contact.bookingConfirmed')}</h3>
        <p className="contact-booking-confirmed-detail">
          {formatBookingSummary(locale, selectedDate, selectedTime, consultationType, typeLabels)}
        </p>
        <p className="contact-booking-confirmed-advisor">
          {ADVISOR.firstName} {ADVISOR.lastName} · {ADVISOR.email}
        </p>
        <p className="contact-booking-confirmed-note">{t('contact.bookingConfirmedNote')}</p>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setConfirmed(false)
            setSelectedTime(null)
            setNotes('')
          }}
        >
          {t('contact.bookAnother')}
        </button>
      </div>
    )
  }

  return (
    <div className="contact-booking">
      <div className="contact-booking-types" role="tablist" aria-label={t('contact.consultationType')}>
        {CONSULTATION_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            role="tab"
            aria-selected={consultationType === type}
            className={`contact-booking-type${consultationType === type ? ' contact-booking-type--active' : ''}`}
            onClick={() => handleTypeChange(type)}
          >
            <strong>{typeLabels[type]}</strong>
            <span>{t(`contact.consultDesc.${type}`)}</span>
          </button>
        ))}
      </div>

      <div className="contact-booking-calendar">
        <h3 className="contact-booking-step-label">{t('contact.selectDate')}</h3>
        <div className="contact-date-scroll" role="listbox" aria-label={t('contact.selectDate')}>
          {bookingDays.map((day) => {
            const isSelected = day.date === selectedDate
            const weekday = bookingWeekday(locale, day).slice(0, 3)
            const month = bookingMonth(locale, day)
            return (
              <button
                key={day.date}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`contact-date-chip${isSelected ? ' contact-date-chip--active' : ''}`}
                onClick={() => handleDateChange(day.date)}
              >
                <span className="contact-date-chip-weekday">{weekday}</span>
                <span className="contact-date-chip-day">{day.dayNum}</span>
                <span className="contact-date-chip-month">{month}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="contact-booking-slots">
        <h3 className="contact-booking-step-label">
          {t('contact.selectTime')}
          {selectedDay && (
            <span className="contact-booking-step-sub">
              {bookingWeekday(locale, selectedDay)}
            </span>
          )}
        </h3>
        <div className="contact-slot-grid" role="listbox" aria-label={t('contact.selectTime')}>
          {slots.map((slot) => (
            <button
              key={slot.id}
              type="button"
              role="option"
              disabled={!slot.available}
              aria-selected={selectedTime === slot.time}
              className={`contact-slot${selectedTime === slot.time ? ' contact-slot--active' : ''}${!slot.available ? ' contact-slot--unavailable' : ''}`}
              onClick={() => setSelectedTime(slot.time)}
            >
              {slot.time}
            </button>
          ))}
        </div>
        <p className="contact-slot-hint">{t('contact.slotHint')}</p>
      </div>

      <form className="contact-booking-form" onSubmit={handleConfirm}>
        <label className="profile-field profile-field--full">
          {t('contact.bookingNotes')}
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('contact.bookingNotesPlaceholder')}
          />
        </label>
        <div className="contact-booking-summary">
          {selectedTime ? (
            <p>
              <strong>{t('contact.selectedSlot')}</strong>{' '}
              {formatBookingSummary(locale, selectedDate, selectedTime, consultationType, typeLabels)}
            </p>
          ) : (
            <p className="contact-booking-summary-empty">{t('contact.selectSlotPrompt')}</p>
          )}
        </div>
        <button type="submit" className="btn btn-primary" disabled={!selectedTime}>
          {t('contact.confirmBooking')}
        </button>
      </form>
    </div>
  )
}

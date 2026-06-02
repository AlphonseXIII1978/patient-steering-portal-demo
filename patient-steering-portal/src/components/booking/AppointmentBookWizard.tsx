import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCareJourney } from '../../context/CareJourneyContext'
import { useConversation } from '../../context/ConversationContext'
import { BookingRecommendationPanel } from './BookingRecommendationPanel'
import {
  getMemberProfile,
  getProviderById,
  getSpecialtyLabel,
} from '../../lib/careData'
import {
  availableBookingDates,
  groupSlotsByDate,
  listProvidersForBooking,
  nextAvailableSlot,
  slotsForBooking,
} from '../../lib/bookingSearch'
import { usePortal } from '../../context/PortalContext'
import { useTranslation } from '../../lib/i18n'
import type { BookingChannel, BookingDraft, BookingIntent } from '../../types'

const BOOK_STEPS = 4

const STEP_KEYS = ['recommendation', 'practitioner', 'slot', 'confirm'] as const

export function AppointmentBookWizard() {
  const { booking, updateBooking, triage } = useCareJourney()
  const { confirmBookingFromWizard } = useConversation()
  const { locale } = usePortal()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const member = getMemberProfile()

  const draft: BookingDraft = booking ?? {
    intent: 'online' as BookingIntent,
    specialtyId: triage?.specialtyId ?? 'general-practice',
    suggestedSpecialtyId: triage?.specialtyId,
    channel: (triage?.recommendedChannels[0] ?? 'video') as BookingChannel,
    timing: 'asap',
  }

  const [step, setStep] = useState(1)
  const [confirmed, setConfirmed] = useState(false)

  const providers = useMemo(
    () => listProvidersForBooking(draft, member.steeringPreferences.maxTravelKm),
    [draft, member.steeringPreferences.maxTravelKm]
  )

  const selectedProvider = draft.providerId ? getProviderById(draft.providerId) : undefined
  const availableSlots = selectedProvider ? slotsForBooking(selectedProvider, draft) : []
  const selectedSlot = availableSlots.find((s) => s.slotId === draft.slotId)
  const slotsByDate = useMemo(() => groupSlotsByDate(availableSlots), [availableSlots])
  const bookingDates = useMemo(() => availableBookingDates(providers, draft), [providers, draft])

  const confirmBooking = () => {
    if (!selectedProvider || !selectedSlot) return
    confirmBookingFromWizard(selectedProvider.providerId, selectedSlot.slotId)
    setConfirmed(true)
    setTimeout(() => navigate('/appointments'), 1200)
  }

  if (confirmed) {
    return (
      <div className="booking-confirm-banner" role="status">
        <p>{t('booking.confirmed')}</p>
      </div>
    )
  }

  const canAdvanceFromStep1 =
    draft.timing !== 'specific' || Boolean(draft.preferredDate)
  const canAdvanceFromStep2 = draft.intent === 'network_phone' || Boolean(draft.providerId)
  const canAdvanceFromStep3 =
    draft.intent === 'network_phone' || Boolean(draft.slotId)

  return (
    <div className="wizard wizard--booking wizard--doctolib">
      <nav className="doctolib-steps" aria-label={t('booking.doctolib.stepsAria')}>
        {STEP_KEYS.map((key, i) => {
          const num = i + 1
          const status =
            num < step ? 'done' : num === step ? 'current' : 'upcoming'
          return (
            <button
              key={key}
              type="button"
              className={`doctolib-steps__item doctolib-steps__item--${status}`}
              disabled={num > step}
              onClick={() => num < step && setStep(num)}
            >
              <span className="doctolib-steps__num">{num}</span>
              <span className="doctolib-steps__label">{t(`booking.doctolib.step.${key}`)}</span>
            </button>
          )
        })}
      </nav>

      <p className="wizard-step-label">{t('booking.stepOf', { current: step, total: BOOK_STEPS })}</p>

      {step === 1 && (
        <BookingRecommendationPanel draft={draft} triage={triage} />
      )}

      {step === 2 && (
        <fieldset className="wizard-fieldset">
          <legend className="wizard-legend">{t('booking.doctolib.practitionerTitle')}</legend>
          <p className="wizard-hint">
            {t('booking.doctolib.practitionerHint', {
              specialty: getSpecialtyLabel(draft.specialtyId, locale),
              count: providers.length,
            })}
          </p>
          {providers.length === 0 ? (
            <p className="wizard-hint">{t('booking.noProviders')}</p>
          ) : (
            <ul className="doctolib-practitioner-list">
              {providers.map((p) => {
                const next = nextAvailableSlot(p, draft)
                const isSelected = draft.providerId === p.providerId
                return (
                  <li key={p.providerId}>
                    <button
                      type="button"
                      className={`doctolib-practitioner${isSelected ? ' doctolib-practitioner--selected' : ''}`}
                      onClick={() =>
                        updateBooking({
                          providerId: p.providerId,
                          slotId:
                            draft.intent === 'online' ? next?.slotId : undefined,
                        })
                      }
                    >
                      <span className="doctolib-practitioner__avatar" aria-hidden="true">
                        {p.name.charAt(0)}
                      </span>
                      <span className="doctolib-practitioner__body">
                        <span className="doctolib-practitioner__head">
                          <strong>{p.name}</strong>
                          {p.promoted && (
                            <span className="doctolib-practitioner__badge">
                              {t('booking.preferred')}
                            </span>
                          )}
                        </span>
                        <span className="doctolib-practitioner__meta">
                          {p.distanceKm} km · ★ {p.rating} · {p.address}
                        </span>
                        {draft.intent === 'online' && next ? (
                          <span className="doctolib-practitioner__slot">
                            {t('booking.doctolib.nextSlot')}: {next.date}{' '}
                            {next.time} · {t(`booking.channel.${next.channel}`)}
                          </span>
                        ) : (
                          <span className="doctolib-practitioner__slot doctolib-practitioner__slot--muted">
                            {t('booking.phoneOnly')}
                          </span>
                        )}
                      </span>
                      {p.reimbursementPct != null && (
                        <span className="doctolib-practitioner__reimb">
                          {p.reimbursementPct}%
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <button
            type="button"
            className="btn btn-ghost doctolib-map-link"
            onClick={() => navigate('/providers/search')}
          >
            {t('booking.doctolib.viewMap')}
          </button>
        </fieldset>
      )}

      {step === 3 && (
        <fieldset className="wizard-fieldset">
          <legend className="wizard-legend">{t('booking.doctolib.slotTitle')}</legend>
          {draft.intent === 'network_phone' && selectedProvider ? (
            <div className="booking-summary">
              <p>{t('booking.callToBook')}</p>
              <a href={`tel:${selectedProvider.phone}`} className="btn btn-primary">
                {selectedProvider.phone}
              </a>
            </div>
          ) : !selectedProvider ? (
            <p className="wizard-hint">{t('booking.selectProvider')}</p>
          ) : availableSlots.length === 0 ? (
            <p className="wizard-hint">{t('booking.doctolib.noSlots')}</p>
          ) : (
            <>
              <p className="wizard-hint">
                <strong>{selectedProvider.name}</strong> —{' '}
                {getSpecialtyLabel(draft.specialtyId, locale)}
              </p>
              {draft.timing === 'asap' && bookingDates.length > 1 && (
                <p className="doctolib-slot-dates-hint">
                  {t('booking.doctolib.datesAvailable', { dates: bookingDates.join(', ') })}
                </p>
              )}
              <div className="doctolib-slot-groups">
                {Object.entries(slotsByDate).map(([date, slots]) => (
                  <div key={date} className="doctolib-slot-group">
                    <h4 className="doctolib-slot-group__date">{date}</h4>
                    <div className="doctolib-slot-grid">
                      {slots.map((slot) => (
                        <button
                          key={slot.slotId}
                          type="button"
                          className={`doctolib-slot-btn${draft.slotId === slot.slotId ? ' doctolib-slot-btn--active' : ''}`}
                          onClick={() => updateBooking({ slotId: slot.slotId })}
                        >
                          <span className="doctolib-slot-btn__time">{slot.time}</span>
                          <span className="doctolib-slot-btn__ch">
                            {t(`booking.channel.${slot.channel}`)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </fieldset>
      )}

      {step === 4 && (
        <fieldset className="wizard-fieldset">
          <legend className="wizard-legend">{t('booking.confirmTitle')}</legend>
          {selectedProvider && (selectedSlot || draft.intent === 'network_phone') ? (
            <div className="doctolib-confirm-card">
              <dl className="doctolib-confirm-dl">
                <div>
                  <dt>{t('booking.specialty')}</dt>
                  <dd>
                    {getSpecialtyLabel(draft.specialtyId, locale)}
                    {draft.specialtyModified && (
                      <span className="doctolib-search__badge doctolib-search__badge--inline">
                        {t('booking.doctolib.modified')}
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>{t('booking.doctolib.practitioner')}</dt>
                  <dd>{selectedProvider.name}</dd>
                </div>
                {selectedSlot && (
                  <>
                    <div>
                      <dt>{t('booking.doctolib.when')}</dt>
                      <dd>
                        {selectedSlot.date} · {selectedSlot.time}
                      </dd>
                    </div>
                    <div>
                      <dt>{t('booking.channelLabel')}</dt>
                      <dd>{t(`booking.channel.${selectedSlot.channel}`)}</dd>
                    </div>
                  </>
                )}
              </dl>
              {selectedSlot && (
                <div className="slot-picker">
                  {availableSlots.map((slot) => (
                    <button
                      key={slot.slotId}
                      type="button"
                      className={`wizard-chip${draft.slotId === slot.slotId ? ' wizard-chip--active' : ''}`}
                      onClick={() => updateBooking({ slotId: slot.slotId })}
                    >
                      {slot.date} {slot.time}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="wizard-hint">{t('booking.selectProvider')}</p>
          )}
        </fieldset>
      )}

      <div className="wizard-actions">
        {step > 1 && (
          <button type="button" className="btn btn-secondary" onClick={() => setStep((s) => s - 1)}>
            {t('common.back')}
          </button>
        )}
        {step < BOOK_STEPS ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={
              (step === 1 && !canAdvanceFromStep1) ||
              (step === 2 && !canAdvanceFromStep2) ||
              (step === 3 && !canAdvanceFromStep3)
            }
            onClick={() => setStep((s) => s + 1)}
          >
            {t('common.next')}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            disabled={draft.intent === 'online' && (!selectedProvider || !selectedSlot)}
            onClick={confirmBooking}
          >
            {t('booking.confirmBtn')}
          </button>
        )}
      </div>

      {triage && step === 1 && (
        <p className="wizard-footnote">
          <Link to="/symptom-checker">{t('care.restartSymptoms')}</Link>
          {' · '}
          <Link to="/symptom-checker">{t('conversational.flow.redoSymptoms')}</Link>
        </p>
      )}
    </div>
  )
}

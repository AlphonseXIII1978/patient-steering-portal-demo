import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCareJourney } from '../context/CareJourneyContext'
import { useConversation } from '../context/ConversationContext'
import { AlanMapView } from '../components/care/AlanMapView'
import { BookingRecommendationPanel } from '../components/booking/BookingRecommendationPanel'
import { MedicalSafetyBanner } from '../components/care/MedicalSafetyBanner'
import { JourneyStrip } from '../components/shared/JourneyStrip'
import { PageHeader } from '../components/ui/PageHeader'
import { getProviderById, getMemberProfile } from '../lib/careData'
import { listProvidersForBooking, nextAvailableSlot, slotsForBooking } from '../lib/bookingSearch'
import { useTranslation } from '../lib/i18n'

export function ProviderSearchPage() {
  const { t } = useTranslation()
  const { triage, booking, updateBooking } = useCareJourney()
  const { applyChoice } = useConversation()
  const member = getMemberProfile()
  const [selectedId, setSelectedId] = useState(booking?.providerId ?? '')
  const [selectedSlotId, setSelectedSlotId] = useState(booking?.slotId ?? '')

  const draft = booking ?? {
    intent: 'online' as const,
    specialtyId: triage?.specialtyId ?? 'general-practice',
    suggestedSpecialtyId: triage?.specialtyId,
    channel: triage?.recommendedChannels[0] ?? 'video',
    timing: 'asap' as const,
  }

  const providers = useMemo(
    () => listProvidersForBooking(draft, member.steeringPreferences.maxTravelKm),
    [draft, member.steeringPreferences.maxTravelKm]
  )

  const selected = selectedId ? getProviderById(selectedId) : undefined
  const slots = selected ? slotsForBooking(selected, draft) : []
  const slot = slots.find((s) => s.slotId === selectedSlotId) ?? slots[0]

  const onSelectProvider = (providerId: string) => {
    setSelectedId(providerId)
    const p = getProviderById(providerId)
    const next = p ? nextAvailableSlot(p, draft) : undefined
    const slotId = next?.slotId
    setSelectedSlotId(slotId ?? '')
    updateBooking({ providerId, slotId })
  }

  const confirmSelection = () => {
    if (!selectedId || !slot) return
    updateBooking({ providerId: selectedId, slotId: slot.slotId })
    applyChoice(`provider:${selectedId}:${slot.slotId}`)
  }

  return (
    <div className="portal-page portal-page--map">
      <PageHeader
        title={t('map.title')}
        description={t('map.description')}
        badge={t('map.badge')}
      />
      <MedicalSafetyBanner compact />
      <JourneyStrip />
      <BookingRecommendationPanel draft={draft} triage={triage} compact />
      {triage && (
        <p className="map-triage-hint">
          {t('map.forSpecialty', { specialty: triage.specialtyLabel })}
        </p>
      )}
      <AlanMapView
        providers={providers}
        selectedId={selectedId}
        onSelect={onSelectProvider}
      />
      {selected && slots.length > 0 && (
        <div className="map-slot-picker">
          <p className="map-slot-picker__label">{t('booking.doctolib.slotTitle')}</p>
          <div className="doctolib-slot-grid">
            {slots.map((s) => (
              <button
                key={s.slotId}
                type="button"
                className={`doctolib-slot-btn${selectedSlotId === s.slotId ? ' doctolib-slot-btn--active' : ''}`}
                onClick={() => {
                  setSelectedSlotId(s.slotId)
                  updateBooking({ slotId: s.slotId })
                }}
              >
                <span className="doctolib-slot-btn__time">
                  {s.date} {s.time}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {selected && slot && (
        <div className="map-selection-bar">
          <p>
            <strong>{selected.name}</strong> — {slot.date} {slot.time}
          </p>
          <button type="button" className="btn btn-primary" onClick={confirmSelection}>
            {t('map.bookSlot')}
          </button>
        </div>
      )}
      <Link to="/appointments/book" className="btn btn-secondary map-assistant-btn">
        {t('booking.doctolib.fullBooking')}
      </Link>
    </div>
  )
}

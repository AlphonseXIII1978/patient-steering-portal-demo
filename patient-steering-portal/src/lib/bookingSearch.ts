import { getPromotedProviders, getProviderById, getProviders } from './careData'
import type { BookedAppointment, BookingDraft, Provider, ProviderSlot } from '../types'

export function listProvidersForBooking(
  draft: BookingDraft,
  maxTravelKm: number,
  memberId?: string
): Provider[] {
  if (draft.intent === 'network_phone') {
    return getProviders()
      .filter((p) => p.specialties.includes(draft.specialtyId))
      .sort((a, b) => (a.promoted === b.promoted ? 0 : a.promoted ? -1 : 1))
  }

  return getPromotedProviders(draft.specialtyId, draft.channel, maxTravelKm, memberId).filter(
    (p) => p.channels.includes(draft.channel) && (p.onlineBooking ? p.slots.length > 0 : true)
  )
}

export function slotsForBooking(provider: Provider, draft: BookingDraft): ProviderSlot[] {
  let slots = provider.slots.filter((s) => s.specialtyId === draft.specialtyId)
  if (draft.intent === 'online') {
    slots = slots.filter((s) => s.channel === draft.channel)
  }
  if (draft.timing === 'specific' && draft.preferredDate) {
    slots = slots.filter((s) => s.date === draft.preferredDate)
  }
  return slots.sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
}

export function nextAvailableSlot(
  provider: Provider,
  draft: BookingDraft
): ProviderSlot | undefined {
  return slotsForBooking(provider, draft)[0]
}

export function groupSlotsByDate(slots: ProviderSlot[]): Record<string, ProviderSlot[]> {
  return slots.reduce<Record<string, ProviderSlot[]>>((acc, slot) => {
    const list = acc[slot.date] ?? []
    list.push(slot)
    acc[slot.date] = list
    return acc
  }, {})
}

/**
 * Alternative slots offered when the member reschedules an appointment.
 * Prefers real slots from the same provider (same specialty, any channel —
 * Sanitas multi-channel). Falls back to synthetic upcoming slots so the
 * prototype always offers options even when the static agenda is exhausted.
 */
export function getRescheduleSlots(apt: BookedAppointment): ProviderSlot[] {
  const provider = getProviderById(apt.providerId)
  const real = (provider?.slots ?? [])
    .filter(
      (s) =>
        s.specialtyId === apt.specialtyId &&
        !(s.date === apt.date && s.time === apt.time)
    )
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  if (real.length > 0) return real

  const times = ['09:30', '11:00', '14:30', '16:00']
  const slots: ProviderSlot[] = []
  const day = new Date()
  while (slots.length < 6) {
    day.setDate(day.getDate() + 1)
    if (day.getDay() === 0 || day.getDay() === 6) continue
    const date = day.toISOString().slice(0, 10)
    for (const time of times.slice(0, 2)) {
      slots.push({
        slotId: `RES-${apt.appointmentId}-${date}-${time}`,
        date,
        time,
        channel: apt.channel,
        specialtyId: apt.specialtyId,
      })
    }
  }
  return slots.slice(0, 6)
}

export function availableBookingDates(providers: Provider[], draft: BookingDraft): string[] {
  const dates = new Set<string>()
  for (const p of providers) {
    for (const s of slotsForBooking(p, draft)) {
      dates.add(s.date)
    }
  }
  return [...dates].sort()
}

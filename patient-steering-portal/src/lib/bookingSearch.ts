import { getPromotedProviders, getProviders } from './careData'
import type { BookingDraft, Provider, ProviderSlot } from '../types'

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

export function availableBookingDates(providers: Provider[], draft: BookingDraft): string[] {
  const dates = new Set<string>()
  for (const p of providers) {
    for (const s of slotsForBooking(p, draft)) {
      dates.add(s.date)
    }
  }
  return [...dates].sort()
}

import memberProfilesJson from '@reference-data/patients/member-profiles.json'
import preferredNetworkJson from '@reference-data/providers/preferred-network.json'
import memberAppointmentsJson from '@reference-data/appointments/member-appointments.json'
import triageRulesJson from '@reference-data/care/symptom-triage-rules.json'
import { distanceKmForProvider, isNationwideProvider } from './careGeo'
import type { Locale } from './i18n/types'
import type { BookedAppointment, Provider } from '../types'

interface MemberProfile {
  memberId: string
  firstName: string
  lastName: string
  city: string
  postalCode: string
  planLabel: string
  steeringPreferences: {
    preferredChannels?: string[]
    maxTravelKm: number
    homeGeo?: { lat: number; lng: number }
  }
}

interface SpecialtyRow {
  id: string
  labels: Record<string, string>
}

interface SymptomCategoryRow {
  id: string
  icon: string
  labels: Record<string, string>
}

interface TriageRulesData {
  disclaimer: string
  symptomCategories: SymptomCategoryRow[]
  outcomes: Record<
    string,
    {
      urgency: string
      urgencyLabel: Record<string, string>
      specialtyId: string
      recommendedChannels: string[]
      summary: Record<string, string>
    }
  >
  rules: {
    categoryId: string
    severity: string
    duration: string
    redFlags: boolean
    outcomeId: string
  }[]
  redFlagMessage: Record<string, string>
}

const memberProfiles = memberProfilesJson as {
  defaultMemberId: string
  members: MemberProfile[]
}
const preferredNetwork = preferredNetworkJson as {
  providers: Provider[]
  specialties: SpecialtyRow[]
}
interface SeedAppointment {
  appointmentId: string
  providerId: string
  providerName: string
  specialtyId: string
  channel: string
  date: string
  time: string
  status: string
}

const memberAppointments = memberAppointmentsJson as {
  appointments: SeedAppointment[]
}
const triageRules = triageRulesJson as TriageRulesData

export function getDefaultMemberId(): string {
  return memberProfiles.defaultMemberId
}

export function getMemberProfile(memberId = getDefaultMemberId()) {
  const member = memberProfiles.members.find((m) => m.memberId === memberId)
  if (!member) throw new Error(`Member ${memberId} not found`)
  return member
}

export function getProviders(): Provider[] {
  return preferredNetwork.providers
}

export function getProviderById(id: string): Provider | undefined {
  return getProviders().find((p) => p.providerId === id)
}

export function getSpecialtyLabel(specialtyId: string, locale: Locale): string {
  const spec = preferredNetwork.specialties.find((s) => s.id === specialtyId)
  if (!spec) return specialtyId
  return spec.labels[locale] ?? spec.labels.en
}

export function getSymptomCategories(locale: Locale) {
  return triageRules.symptomCategories.map((c) => ({
    id: c.id,
    icon: c.icon,
    label: c.labels[locale] ?? c.labels.en,
  }))
}

export function getTriageRules(): TriageRulesData {
  return triageRules
}

export function getSeedAppointments(): BookedAppointment[] {
  return memberAppointments.appointments.map((a) => ({
    appointmentId: a.appointmentId,
    providerId: a.providerId,
    providerName: a.providerName,
    specialtyId: a.specialtyId,
    channel: a.channel as BookedAppointment['channel'],
    date: a.date,
    time: a.time,
    status: a.status as BookedAppointment['status'],
  }))
}

export function getPromotedProviders(
  specialtyId: string,
  channel: string,
  maxDistanceKm = 30,
  memberId = getDefaultMemberId()
): Provider[] {
  const member = getMemberProfile(memberId)
  const home = member.steeringPreferences.homeGeo ?? { lat: 48.8698, lng: 2.3312 }

  return getProviders()
    .filter(
      (p) =>
        p.specialties.includes(specialtyId) &&
        p.channels.includes(channel) &&
        (isNationwideProvider(p) ||
          distanceKmForProvider(p, home) <= maxDistanceKm)
    )
    .map((p) => ({
      ...p,
      distanceKm: distanceKmForProvider(p, home),
    }))
    .sort((a, b) => {
      if (a.promoted !== b.promoted) return a.promoted ? -1 : 1
      return a.distanceKm - b.distanceKm
    })
}

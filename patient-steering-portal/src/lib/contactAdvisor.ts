import type { Locale } from './i18n/types'
import { localeTag, pickLocalized } from './i18n/localeHelpers'

export type ConsultationType = 'lifePlanning' | 'insuranceAdvisory'

export type RequestTopic =
  | 'general'
  | 'contractChange'
  | 'claimSupport'
  | 'coverageQuestion'
  | 'other'

export interface AdvisorContact {
  firstName: string
  lastName: string
  roleEn: string
  roleFr: string
  roleJa: string
  companyEn: string
  companyFr: string
  companyJa: string
  email: string
  phone: string
  mobile: string
  languages: string[]
}

export interface BranchOffice {
  nameEn: string
  nameFr: string
  nameJa: string
  street: string
  postalCode: string
  city: string
  country: string
  hoursEn: string
  hoursFr: string
  hoursJa: string
  mapsEmbedUrl: string
  mapsLink: string
}

export interface TimeSlot {
  id: string
  time: string
  available: boolean
}

export interface BookingDay {
  date: string
  labelEn: string
  labelFr: string
  labelJa: string
  weekdayEn: string
  weekdayFr: string
  weekdayJa: string
  dayNum: number
  monthEn: string
  monthFr: string
  monthJa: string
}

export const ADVISOR: AdvisorContact = {
  firstName: 'Sophie',
  lastName: 'Martin',
  roleEn: 'Employee Benefits Advisor',
  roleFr: 'Conseillère en avantages salariés',
  roleJa: '従業員福利厚生アドバイザー',
  companyEn: 'EB Solutions Courtage',
  companyFr: 'EB Solutions Courtage',
  companyJa: 'EB Solutions Courtage',
  email: 'sophie.martin@ebsolutions.fr',
  phone: '+33 1 42 68 12 40',
  mobile: '+33 6 12 34 56 78',
  languages: ['Français', 'English'],
}

export const MEMBER_SERVICES_PHONE = '+33 1 800 555 0100'

export const BRANCH: BranchOffice = {
  nameEn: 'Opéra Branch',
  nameFr: 'Agence Opéra',
  nameJa: 'オペラ支店',
  street: '12 Boulevard des Capucines',
  postalCode: '75009',
  city: 'Paris',
  country: 'France',
  hoursEn: 'Mon–Fri 9:00–18:00',
  hoursFr: 'Lun–Ven 9h00–18h00',
  hoursJa: '月–金 9:00–18:00',
  mapsEmbedUrl:
    'https://maps.google.com/maps?q=12+Boulevard+des+Capucines,+75009+Paris,+France&hl=en&z=16&output=embed',
  mapsLink: 'https://maps.google.com/?q=12+Boulevard+des+Capucines,+75009+Paris,+France',
}

const SLOT_TIMES = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
]

function isWeekend(date: Date): boolean {
  const day = date.getDay()
  return day === 0 || day === 6
}

function hashSeed(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

export function getBookingDays(count = 12): BookingDay[] {
  const days: BookingDay[] = []
  const cursor = new Date()
  cursor.setHours(12, 0, 0, 0)

  while (days.length < count) {
    cursor.setDate(cursor.getDate() + 1)
    if (isWeekend(cursor)) continue

    const iso = cursor.toISOString().slice(0, 10)
    days.push({
      date: iso,
      labelEn: cursor.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
      labelFr: cursor.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
      labelJa: cursor.toLocaleDateString('ja-JP', { weekday: 'short', day: 'numeric', month: 'short' }),
      weekdayEn: cursor.toLocaleDateString('en-GB', { weekday: 'long' }),
      weekdayFr: cursor.toLocaleDateString('fr-FR', { weekday: 'long' }),
      weekdayJa: cursor.toLocaleDateString('ja-JP', { weekday: 'long' }),
      dayNum: cursor.getDate(),
      monthEn: cursor.toLocaleDateString('en-GB', { month: 'short' }),
      monthFr: cursor.toLocaleDateString('fr-FR', { month: 'short' }),
      monthJa: cursor.toLocaleDateString('ja-JP', { month: 'short' }),
    })
  }

  return days
}

export function getTimeSlots(date: string, consultationType: ConsultationType): TimeSlot[] {
  return SLOT_TIMES.map((time) => {
    const seed = hashSeed(`${date}-${time}-${consultationType}`)
    const available = seed % 5 !== 0 && seed % 7 !== 0
    return {
      id: `${date}-${time}`,
      time,
      available,
    }
  })
}

export function formatBookingSummary(
  locale: Locale,
  date: string,
  time: string,
  type: ConsultationType,
  typeLabels: Record<ConsultationType, string>
): string {
  const d = new Date(`${date}T12:00:00`)
  const dateLabel = d.toLocaleDateString(localeTag(locale), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return `${typeLabels[type]} · ${dateLabel} · ${time}`
}

export interface UpcomingSlot {
  date: string
  time: string
  weekdayEn: string
  weekdayFr: string
  weekdayJa: string
  dayNum: number
  monthEn: string
  monthFr: string
  monthJa: string
}

export function getUpcomingSlots(maxSlots = 3): UpcomingSlot[] {
  const days = getBookingDays(14)
  const result: UpcomingSlot[] = []

  for (const day of days) {
    const slots = getTimeSlots(day.date, 'insuranceAdvisory').filter((s) => s.available)
    for (const slot of slots) {
      result.push({
        date: day.date,
        time: slot.time,
        weekdayEn: day.weekdayEn,
        weekdayFr: day.weekdayFr,
        weekdayJa: day.weekdayJa,
        dayNum: day.dayNum,
        monthEn: day.monthEn,
        monthFr: day.monthFr,
        monthJa: day.monthJa,
      })
      if (result.length >= maxSlots) return result
    }
  }

  return result
}

export function advisorRole(locale: Locale): string {
  return pickLocalized(locale, {
    en: ADVISOR.roleEn,
    fr: ADVISOR.roleFr,
    ja: ADVISOR.roleJa,
  })
}

export function advisorCompany(locale: Locale): string {
  return pickLocalized(locale, {
    en: ADVISOR.companyEn,
    fr: ADVISOR.companyFr,
    ja: ADVISOR.companyJa,
  })
}

export function branchName(locale: Locale): string {
  return pickLocalized(locale, {
    en: BRANCH.nameEn,
    fr: BRANCH.nameFr,
    ja: BRANCH.nameJa,
  })
}

export function branchHours(locale: Locale): string {
  return pickLocalized(locale, {
    en: BRANCH.hoursEn,
    fr: BRANCH.hoursFr,
    ja: BRANCH.hoursJa,
  })
}

export function bookingWeekday(locale: Locale, day: BookingDay | UpcomingSlot): string {
  return pickLocalized(locale, {
    en: day.weekdayEn,
    fr: day.weekdayFr,
    ja: day.weekdayJa,
  })
}

export function bookingMonth(locale: Locale, day: BookingDay | UpcomingSlot): string {
  return pickLocalized(locale, {
    en: day.monthEn,
    fr: day.monthFr,
    ja: day.monthJa,
  })
}

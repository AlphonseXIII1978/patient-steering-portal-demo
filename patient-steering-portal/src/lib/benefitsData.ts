import type { Employee } from '../types'
import type { Locale } from './i18n/types'
import { translate } from './i18n/translate'
import { localeTag } from './i18n/localeHelpers'
import { overlayService } from './i18n/localizedContent'
import employeesData from '../../../reference-data/employees/sample-employees.json'
import claimsGuideData from '../../../reference-data/claims/claims-guide.json'
import claimsStatusData from '../../../reference-data/claims/claims-status-mock.json'
import coverageData from '../../../reference-data/coverage/coverage-schedules.json'
import servicesData from '../../../reference-data/services/wellness-services.json'
import productCatalog from '../../../reference-data/products/product-catalog.json'
import faqData from '../../../reference-data/faq/employee-faq.json'
import topUpFlexiData from '../../../reference-data/products/top-up-flexi-options.json'
import type { TopUpFlexiOption } from '../types'

export const employee = employeesData.employees.find(
  (e) => e.employeeId === employeesData.defaultDemoEmployeeId
) as Employee

export function getDemoEmployee(): Employee {
  return employee
}

export function getPrimaryContract() {
  return employee.contracts.find((c) => c.productId.startsWith('FR-EHP'))!
}

export function getWellnessContract() {
  return employee.contracts.find((c) => c.productId === 'FR-WEL-001')
}

export function getContractByProductId(productId: string) {
  return employee.contracts.find((c) => c.productId === productId)
}

export function getProduct(productId: string) {
  return productCatalog.products.find((p) => p.productId === productId)
}

export function getCoverageSchedule(productId: string) {
  return coverageData.coverageSchedules.find((s) => s.productId === productId)
}

/* ── Family coverage model ──────────────────────────────────────────────
 * Unifies the employee ("self") and contract dependents into a single list
 * so Coverage and Top-Up can present and act on the whole household.       */

export type FamilyRelationship = 'Self' | 'Spouse' | 'Partner' | 'Child'

export interface FamilyMember {
  id: string
  firstName: string
  lastName: string
  relationship: FamilyRelationship
  isEmployee: boolean
  /** Bucket used to match TopUpFlexiOption.eligibleAudience. */
  audience: 'Employee' | 'Dependent'
  age: number | null
  status: string
  coveredPlans: string[]
  /** i18n keys describing the headline benefits most relevant to this member. */
  benefitKeys: string[]
}

function ageFromDob(dob?: string): number | null {
  if (!dob) return null
  const d = new Date(dob)
  if (Number.isNaN(d.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--
  return age
}

export function getFamilyMembers(): FamilyMember[] {
  const primary = getPrimaryContract()
  const wellness = getWellnessContract()
  const selfPlans = [primary.productName, wellness?.productName].filter(Boolean) as string[]
  const dependentPlans = [primary.productName]

  const self: FamilyMember = {
    id: 'self',
    firstName: employee.firstName,
    lastName: employee.lastName,
    relationship: 'Self',
    isEmployee: true,
    audience: 'Employee',
    age: null,
    status: primary.status,
    coveredPlans: selfPlans,
    benefitKeys: ['coverage.benHospital', 'coverage.benMental', 'coverage.benIntl'],
  }

  const dependents = (primary.dependents ?? []).map<FamilyMember>((d) => {
    const relationship = (
      ['Spouse', 'Partner', 'Child'].includes(d.relationship) ? d.relationship : 'Child'
    ) as FamilyRelationship
    const isChild = relationship === 'Child'
    return {
      id: d.dependentId,
      firstName: d.firstName,
      lastName: d.lastName,
      relationship,
      isEmployee: false,
      audience: 'Dependent',
      age: ageFromDob(d.dateOfBirth),
      status: d.status,
      coveredPlans: dependentPlans,
      benefitKeys: isChild
        ? ['coverage.benPediatric', 'coverage.benOrtho', 'coverage.benDentalChild']
        : ['coverage.benHospital', 'coverage.benDental', 'coverage.benOptical'],
    }
  })

  return [self, ...dependents]
}

export interface CoverageSnapshot {
  members: number
  enrolledMembers: number
  plans: number
  ytdReimbursed: number
  daysToRenewal: number
  renewalDate: string
}

export function getCoverageSnapshot(): CoverageSnapshot {
  const primary = getPrimaryContract()
  const family = getFamilyMembers()
  const enrolledMembers = family.filter(
    (m) => m.isEmployee || m.status === 'Enrolled' || m.status === 'Active'
  ).length
  const plans = employee.contracts.filter((c) => c.status === 'Active').length
  const ytdReimbursed = getClaimsForEmployee()
    .filter((c) => ['Approved', 'Paid'].includes(c.status))
    .reduce(
      (sum, c) => sum + ((c as { amountMutuelleReimbursed?: number }).amountMutuelleReimbursed ?? 0),
      0
    )
  const renewalDate = new Date(primary.renewalDate)
  const daysToRenewal = Math.max(0, Math.ceil((renewalDate.getTime() - Date.now()) / 86_400_000))
  return {
    members: family.length,
    enrolledMembers,
    plans,
    ytdReimbursed,
    daysToRenewal,
    renewalDate: primary.renewalDate,
  }
}

export function getClaimsForEmployee() {
  return claimsStatusData.claims.filter((c) => c.employeeId === employee.employeeId)
}

export function getClaimById(claimId: string) {
  return getClaimsForEmployee().find((c) => c.claimId === claimId)
}

export function getClaimsGuide() {
  return claimsGuideData.claimsGuide
}

export function getAllServices() {
  return servicesData.services
}

export function getEligibleServices() {
  const productIds = employee.contracts.map((c) => c.productId)
  return servicesData.services.filter((s) =>
    s.eligibleProducts.some((id) => productIds.includes(id))
  )
}

export function getServicesForProduct(productId: string) {
  return servicesData.services.filter((s) => s.eligibleProducts.includes(productId))
}

export function getServiceRecommendations(locale: Locale = 'en') {
  const recs: { name: string; reason: string; access: string; serviceId?: string; category?: string }[] = []
  const profile = employee.utilizationProfile
  const hasWellnessPack = !!getWellnessContract()
  const primary = getPrimaryContract()

  if (!profile?.lastWellnessScreening) {
    const svc = servicesData.services.find((s) => s.serviceId === 'SVC-WELL-001')
    if (svc) {
      const localized = overlayService(locale, svc.serviceId, svc)
      recs.push({
        serviceId: svc.serviceId,
        name: localized.name,
        reason: translate(locale, 'utilization.notYetBooked'),
        access: localized.accessMethod ?? svc.accessMethod,
        category: svc.category,
      })
    }
  }

  if (primary.productId === 'FR-EHP-002' && (profile?.mentalHealthSessionsUsed ?? 0) < 12) {
    const svc = servicesData.services.find((s) => s.serviceId === 'SVC-MH-001')
    if (svc) {
      const localized = overlayService(locale, svc.serviceId, svc)
      const remaining = 12 - (profile?.mentalHealthSessionsUsed ?? 0)
      recs.push({
        serviceId: svc.serviceId,
        name: localized.name,
        reason: translate(locale, 'kpi.sessionsRemaining', { limit: String(remaining) }),
        access: localized.accessMethod ?? svc.accessMethod,
        category: svc.category,
      })
    }
  }

  if (hasWellnessPack && !profile?.gymSubsidyUsedThisMonth) {
    const svc = servicesData.services.find((s) => s.serviceId === 'SVC-WELL-002')
    if (svc) {
      const localized = overlayService(locale, svc.serviceId, svc)
      recs.push({
        serviceId: svc.serviceId,
        name: localized.name,
        reason: translate(locale, 'utilization.gymAvailable'),
        access: localized.accessMethod ?? svc.accessMethod,
        category: svc.category,
      })
    }
  }

  if (!profile?.telemedicineUsed) {
    const svc = servicesData.services.find((s) => s.serviceId === 'SVC-TEL-001')
    if (svc) {
      const localized = overlayService(locale, svc.serviceId, svc)
      recs.push({
        serviceId: svc.serviceId,
        name: localized.name,
        reason: translate(locale, 'rec.telemedicineReason'),
        access: localized.accessMethod ?? svc.accessMethod,
        category: svc.category,
      })
    }
  }

  const pendingClaim = getClaimsForEmployee().find((c) => c.status === 'Pending Documents')
  if (pendingClaim) {
    recs.push({
      name: translate(locale, 'rec.completePendingName'),
      reason: translate(locale, 'rec.completePendingReason', {
        claimId: pendingClaim.claimId,
        type: pendingClaim.type,
      }),
      access: translate(locale, 'rec.completePendingAccess'),
      category: 'Action',
    })
  }

  return recs.slice(0, 5)
}

export interface DashboardKpi {
  id: string
  label: string
  value: string
  subtext: string
  icon: string
  accent: 'teal' | 'navy' | 'coral' | 'green'
  link?: string
  chatPrompt?: string
}

export interface UtilizationMeter {
  id: string
  label: string
  used: number
  total: number
  unit: string
  status: 'good' | 'warning' | 'available'
  hint: string
}

export interface DailyInsight {
  title: string
  body: string
  ctaLabel: string
  chatPrompt: string
}

export interface HomeNotification {
  id: string
  title: string
  body: string
  details?: string[]
  ctaLabel: string
  href: string
}

export function getHomeNotifications(locale: Locale = 'en'): HomeNotification[] {
  const notifications: HomeNotification[] = []

  for (const claim of getClaimsForEmployee()) {
    if (claim.status !== 'Pending Documents') continue

    const pendingDocs = (claim as { pendingDocuments?: string[] }).pendingDocuments

    notifications.push({
      id: `claim-${claim.claimId}`,
      title: translate(locale, 'home.documentsNeeded', { claimId: claim.claimId }),
      body: translate(locale, 'home.claimOnHold', { type: claim.type.toLowerCase() }),
      details: pendingDocs?.length ? pendingDocs : undefined,
      ctaLabel: translate(locale, 'common.uploadNow'),
      href: `/claims?id=${claim.claimId}`,
    })
  }

  return notifications
}

function monthsSince(dateStr: string): number {
  const then = new Date(dateStr)
  const now = new Date()
  return (now.getFullYear() - then.getFullYear()) * 12 + (now.getMonth() - then.getMonth())
}

export function getDashboardKpis(locale: Locale = 'en'): DashboardKpi[] {
  const claims = getClaimsForEmployee()
  const profile = employee.utilizationProfile
  const primary = getPrimaryContract()

  const ytdReimbursed = claims
    .filter((c) => ['Approved', 'Paid'].includes(c.status))
    .reduce((sum, c) => sum + ((c as { amountMutuelleReimbursed?: number }).amountMutuelleReimbursed ?? 0), 0)

  const needsAttention = claims.filter((c) =>
    ['Pending Documents', 'In Review'].includes(c.status)
  ).length

  const mhLimit = profile?.mentalHealthSessionsLimit ?? 12
  const mhRemaining = mhLimit - (profile?.mentalHealthSessionsUsed ?? 0)

  const renewalDate = new Date(primary.renewalDate)
  const daysToRenewal = Math.max(
    0,
    Math.ceil((renewalDate.getTime() - Date.now()) / 86_400_000)
  )

  const dependents = primary.dependents?.filter((d) => d.status === 'Enrolled').length ?? 0

  return [
    {
      id: 'ytd',
      label: translate(locale, 'kpi.ytdReimbursed'),
      value: `€${ytdReimbursed.toLocaleString(localeTag(locale))}`,
      subtext: translate(locale, 'kpi.ytdSubtext'),
      icon: '€',
      accent: 'teal',
      link: '/claims',
    },
    {
      id: 'claims',
      label: translate(locale, 'kpi.activeClaims'),
      value: String(claims.length),
      subtext: needsAttention
        ? translate(locale, 'kpi.needAttention', { count: String(needsAttention) })
        : translate(locale, 'kpi.allProgressing'),
      icon: '📋',
      accent: needsAttention ? 'coral' : 'navy',
      link: '/claims',
    },
    {
      id: 'mh',
      label: translate(locale, 'kpi.therapySessions'),
      value: String(mhRemaining),
      subtext: translate(locale, 'kpi.sessionsRemaining', { limit: String(mhLimit) }),
      icon: '🧠',
      accent: 'green',
      link: '/services',
      chatPrompt: 'How many psychologist sessions am I entitled to?',
    },
    {
      id: 'family',
      label: translate(locale, 'kpi.familyCovered'),
      value: String(dependents + 1),
      subtext: translate(locale, 'kpi.dependentsEnrolled', { count: String(dependents) }),
      icon: '👨‍👩‍👧',
      accent: 'navy',
      link: '/coverage',
    },
    {
      id: 'renewal',
      label: translate(locale, 'kpi.daysToRenewal'),
      value: String(daysToRenewal),
      subtext: translate(locale, 'kpi.renewsOn', { date: primary.renewalDate }),
      icon: '📅',
      accent: 'teal',
      link: '/coverage',
    },
    {
      id: 'services',
      label: translate(locale, 'kpi.servicesAvailable'),
      value: String(getEligibleServices().length),
      subtext: translate(locale, 'kpi.includedInPlans'),
      icon: '✦',
      accent: 'green',
      link: '/services',
    },
  ]
}

export function getBenefitsUtilization(locale: Locale = 'en'): UtilizationMeter[] {
  const profile = employee.utilizationProfile
  const hasWellness = !!getWellnessContract()
  const mhLimit = profile?.mentalHealthSessionsLimit ?? 12
  const mhUsed = profile?.mentalHealthSessionsUsed ?? 0

  const meters: UtilizationMeter[] = [
    {
      id: 'mh',
      label: translate(locale, 'utilization.psychologistSessions'),
      used: mhUsed,
      total: mhLimit,
      unit: translate(locale, 'utilization.sessionUnit'),
      status: mhUsed === 0 ? 'available' : mhUsed >= mhLimit * 0.8 ? 'warning' : 'good',
      hint: translate(locale, 'utilization.sessionsLeft', { count: String(mhLimit - mhUsed) }),
    },
  ]

  if (hasWellness) {
    meters.push({
      id: 'gym',
      label: translate(locale, 'utilization.gymSubsidy'),
      used: profile?.gymSubsidyUsedThisMonth ? 40 : 0,
      total: 40,
      unit: translate(locale, 'utilization.gymUnit'),
      status: profile?.gymSubsidyUsedThisMonth ? 'good' : 'available',
      hint: profile?.gymSubsidyUsedThisMonth
        ? translate(locale, 'utilization.claimSubmitted')
        : translate(locale, 'utilization.gymAvailable'),
    })
  }

  if (profile?.lastWellnessScreening) {
    const months = monthsSince(profile.lastWellnessScreening)
    meters.push({
      id: 'screening',
      label: translate(locale, 'utilization.wellnessScreening'),
      used: months >= 12 ? 0 : 12 - months,
      total: 12,
      unit: translate(locale, 'utilization.monthsSince'),
      status: months >= 12 ? 'warning' : months >= 9 ? 'available' : 'good',
      hint:
        months >= 12
          ? translate(locale, 'utilization.overdueScreening')
          : translate(locale, 'utilization.lastScreening', { date: profile.lastWellnessScreening }),
    })
  } else {
    meters.push({
      id: 'screening',
      label: translate(locale, 'utilization.wellnessScreening'),
      used: 0,
      total: 1,
      unit: translate(locale, 'utilization.annual'),
      status: 'available',
      hint: translate(locale, 'utilization.notYetBooked'),
    })
  }

  return meters
}

export type WellnessMileageTier = 'platinum' | 'gold' | 'silver' | 'explorer'

export interface WellnessMileageFactor {
  id: 'base' | 'telemedicine' | 'mentalHealth' | 'screening' | 'gym' | 'claims' | 'voluntary'
  points: number
  earned: boolean
}

export interface WellnessChallenge {
  id: WellnessMileageFactor['id']
  title: string
  desc: string
  rewardMiles: number
  current: number
  target: number
  done: boolean
  ctaLabel: string
  href: string
}

export interface WellnessNextAction {
  title: string
  rewardMiles: number
  ctaLabel: string
  href: string
}

export interface WellnessTierPerk {
  tier: WellnessMileageTier
  label: string
}

export interface WellnessMileageResult {
  score: number
  label: string
  tier: WellnessMileageTier
  nextTier: WellnessMileageTier | null
  milesToNextTier: number | null
  tip: string
  factors: WellnessMileageFactor[]
  /** Consecutive weeks of healthy engagement — drives habit consistency. */
  streakWeeks: number
  /** Actionable goals derived from not-yet-earned engagement factors. */
  challenges: WellnessChallenge[]
  /** The single highest-impact next step, if any challenge is still open. */
  nextAction: WellnessNextAction | null
  /** Perk unlocked at the current tier. */
  tierPerk: string
  /** Perk unlocked at the next tier (null at the top tier). */
  nextTierPerk: string | null
  /** Reward ladder — the perk attached to every tier. */
  tierPerks: WellnessTierPerk[]
}

/** Actionable framing for each engagement factor: where to go + reward. */
const CHALLENGE_META: Record<
  Exclude<WellnessMileageFactor['id'], 'base'>,
  { href: string; titleKey: string; descKey: string; ctaKey: string }
> = {
  telemedicine: {
    href: '/services',
    titleKey: 'home.wmChallengeTeleTitle',
    descKey: 'home.wmChallengeTeleDesc',
    ctaKey: 'home.wmChallengeTeleCta',
  },
  mentalHealth: {
    href: '/services',
    titleKey: 'home.wmChallengeMindTitle',
    descKey: 'home.wmChallengeMindDesc',
    ctaKey: 'home.wmChallengeMindCta',
  },
  screening: {
    href: '/digital-health/program',
    titleKey: 'home.wmChallengeScreenTitle',
    descKey: 'home.wmChallengeScreenDesc',
    ctaKey: 'home.wmChallengeScreenCta',
  },
  gym: {
    href: '/plans/wellness-pack',
    titleKey: 'home.wmChallengeGymTitle',
    descKey: 'home.wmChallengeGymDesc',
    ctaKey: 'home.wmChallengeGymCta',
  },
  claims: {
    href: '/claims?new=true',
    titleKey: 'home.wmChallengeClaimTitle',
    descKey: 'home.wmChallengeClaimDesc',
    ctaKey: 'home.wmChallengeClaimCta',
  },
  voluntary: {
    href: '/top-up',
    titleKey: 'home.wmChallengeVolTitle',
    descKey: 'home.wmChallengeVolDesc',
    ctaKey: 'home.wmChallengeVolCta',
  },
}

const TIER_PERK_KEYS: Record<WellnessMileageTier, string> = {
  explorer: 'home.wmPerkExplorer',
  silver: 'home.wmPerkSilver',
  gold: 'home.wmPerkGold',
  platinum: 'home.wmPerkPlatinum',
}

const TIER_LADDER: WellnessMileageTier[] = ['explorer', 'silver', 'gold', 'platinum']

function resolveMileageTier(score: number): {
  tier: WellnessMileageTier
  nextTier: WellnessMileageTier | null
  milesToNextTier: number | null
} {
  if (score >= 85) return { tier: 'platinum', nextTier: null, milesToNextTier: null }
  if (score >= 70) return { tier: 'gold', nextTier: 'platinum', milesToNextTier: 85 - score }
  if (score >= 55) return { tier: 'silver', nextTier: 'gold', milesToNextTier: 70 - score }
  return { tier: 'explorer', nextTier: 'silver', milesToNextTier: 55 - score }
}

function mileageTierLabel(locale: Locale, tier: WellnessMileageTier): string {
  const keys: Record<WellnessMileageTier, string> = {
    platinum: 'home.wellnessMileageTierPlatinum',
    gold: 'home.wellnessMileageTierGold',
    silver: 'home.wellnessMileageTierSilver',
    explorer: 'home.wellnessMileageTierExplorer',
  }
  return translate(locale, keys[tier])
}

export function getWellnessMileage(locale: Locale = 'en'): WellnessMileageResult {
  const profile = employee.utilizationProfile
  const hasWellness = !!getWellnessContract()

  const telemedicineEarned = !!profile?.telemedicineUsed
  const mentalHealthEarned = (profile?.mentalHealthSessionsUsed ?? 0) > 0
  const screeningEarned =
    !!profile?.lastWellnessScreening && monthsSince(profile.lastWellnessScreening) < 12
  const gymEarned = hasWellness && !!profile?.gymSubsidyUsedThisMonth
  const claimsEarned = getClaimsForEmployee().some(
    (c) => c.status === 'Approved' || c.status === 'Paid'
  )
  const voluntaryEarned = (employee.voluntaryBenefits?.enrolledOptions.length ?? 0) > 0

  const factors: WellnessMileageFactor[] = [
    { id: 'base', points: 55, earned: true },
    { id: 'telemedicine', points: 8, earned: telemedicineEarned },
    { id: 'mentalHealth', points: 12, earned: mentalHealthEarned },
    { id: 'screening', points: 15, earned: screeningEarned },
    ...(hasWellness ? [{ id: 'gym' as const, points: 10, earned: gymEarned }] : []),
    { id: 'claims', points: 10, earned: claimsEarned },
    { id: 'voluntary', points: 5, earned: voluntaryEarned },
  ]

  let score = factors.reduce((sum, f) => sum + (f.earned ? f.points : 0), 0)
  score = Math.min(100, score)

  let tip = translate(locale, 'wellnessMileage.tipDefault')
  if (!profile?.gymSubsidyUsedThisMonth && hasWellness) {
    tip = translate(locale, 'wellnessMileage.tipGym')
  } else if (
    !profile?.lastWellnessScreening ||
    monthsSince(profile.lastWellnessScreening) >= 12
  ) {
    tip = translate(locale, 'wellnessMileage.tipScreening')
  } else if ((profile?.mentalHealthSessionsUsed ?? 0) < 3) {
    tip = translate(locale, 'wellnessMileage.tipMentalHealth')
  }

  const { tier, nextTier, milesToNextTier } = resolveMileageTier(score)
  const label = mileageTierLabel(locale, tier)

  // Turn every engagement factor into an actionable, trackable challenge.
  const challenges: WellnessChallenge[] = factors
    .filter((f): f is WellnessMileageFactor & { id: keyof typeof CHALLENGE_META } => f.id !== 'base')
    .map((f) => {
      const meta = CHALLENGE_META[f.id]
      return {
        id: f.id,
        title: translate(locale, meta.titleKey),
        desc: translate(locale, meta.descKey),
        rewardMiles: f.points,
        current: f.earned ? 1 : 0,
        target: 1,
        done: f.earned,
        ctaLabel: translate(locale, meta.ctaKey),
        href: meta.href,
      }
    })
    .sort((a, b) => Number(a.done) - Number(b.done) || b.rewardMiles - a.rewardMiles)

  // Streak: a motivating, deterministic proxy from sustained engagement.
  const earnedEngagement = factors.filter((f) => f.id !== 'base' && f.earned).length
  const streakWeeks = Math.max(1, 2 + earnedEngagement * 2)

  // Next best action = highest-reward open challenge.
  const openChallenge = challenges.find((c) => !c.done) ?? null
  const nextAction: WellnessNextAction | null = openChallenge
    ? {
        title: openChallenge.title,
        rewardMiles: openChallenge.rewardMiles,
        ctaLabel: openChallenge.ctaLabel,
        href: openChallenge.href,
      }
    : null

  const tierPerks: WellnessTierPerk[] = TIER_LADDER.map((t) => ({
    tier: t,
    label: translate(locale, TIER_PERK_KEYS[t]),
  }))
  const tierPerk = translate(locale, TIER_PERK_KEYS[tier])
  const nextTierPerk = nextTier ? translate(locale, TIER_PERK_KEYS[nextTier]) : null

  return {
    score,
    label,
    tier,
    nextTier,
    milesToNextTier,
    tip,
    factors,
    streakWeeks,
    challenges,
    nextAction,
    tierPerk,
    nextTierPerk,
    tierPerks,
  }
}

/** @deprecated Use getWellnessMileage */
export type WellnessIndexFactor = WellnessMileageFactor
/** @deprecated Use getWellnessMileage */
export type WellnessIndexResult = WellnessMileageResult

/** @deprecated Use getWellnessMileage */
export function getWellnessIndex(locale: Locale = 'en'): WellnessMileageResult {
  return getWellnessMileage(locale)
}

/** @deprecated Use getWellnessMileage */
export function getBenefitsHealthScore(locale: Locale = 'en'): {
  score: number
  label: string
  tip: string
} {
  const { score, label, tip } = getWellnessMileage(locale)
  return { score, label, tip }
}

export function getDailyInsight(locale: Locale = 'en'): DailyInsight {
  const recs = getServiceRecommendations(locale)
  const health = getWellnessMileage(locale)

  if (recs[0]?.serviceId) {
    return {
      title: translate(locale, 'insight.todaysPick', { name: recs[0].name }),
      body: recs[0].reason,
      ctaLabel: translate(locale, 'common.learnMore'),
      chatPrompt: `Tell me more about ${recs[0].name}`,
    }
  }

  return {
    title: translate(locale, 'insight.makeMostTitle'),
    body: health.tip,
    ctaLabel: translate(locale, 'home.askBenefitsAssistant'),
    chatPrompt: 'What services do you recommend for me?',
  }
}

export function getRecentActivity() {
  const claims = getClaimsForEmployee()
  return claims
    .flatMap((claim) => {
      const timeline = (claim as { timeline?: { date: string; event: string; note: string }[] }).timeline ?? []
      return timeline.slice(-1).map((entry) => ({
        id: `${claim.claimId}-${entry.date}`,
        claimId: claim.claimId,
        type: claim.type,
        event: entry.event,
        note: entry.note,
        date: entry.date,
        status: claim.status,
      }))
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4)
}

export function getFaqs() {
  return faqData.faqs
}

export function getGlossary() {
  return coverageData.glossary
}

export function getTopUpFlexiProgram() {
  return {
    programId: topUpFlexiData.programId,
    programName: topUpFlexiData.programName,
    programType: topUpFlexiData.programType,
    description: topUpFlexiData.description,
    effectiveDateNote: topUpFlexiData.effectiveDateNote,
    categories: topUpFlexiData.categories,
    currency: topUpFlexiData.currency,
    billingCycle: topUpFlexiData.billingCycle,
  }
}

export function getTopUpFlexiOptions(): TopUpFlexiOption[] {
  return topUpFlexiData.options as TopUpFlexiOption[]
}

export function getTopUpOptionById(optionId: string) {
  return getTopUpFlexiOptions().find((o) => o.optionId === optionId)
}

export function getEnrolledVoluntaryBenefits() {
  return employee.voluntaryBenefits?.enrolledOptions ?? []
}

export function getEligibleTopUpOptions() {
  const basePlanId = getPrimaryContract().productId
  const enrolledIds = new Set(getEnrolledVoluntaryBenefits().map((e) => e.optionId))
  return getTopUpFlexiOptions().filter(
    (o) => o.compatibleBasePlans.includes(basePlanId) && !enrolledIds.has(o.optionId)
  )
}

export function getTopUpRecommendations() {
  const basePlanId = getPrimaryContract().productId
  const enrolledIds = new Set(getEnrolledVoluntaryBenefits().map((e) => e.optionId))
  return getTopUpFlexiOptions().filter(
    (o) =>
      o.compatibleBasePlans.includes(basePlanId) &&
      !enrolledIds.has(o.optionId) &&
      (o.recommendedForPlans?.includes(basePlanId) || o.popular)
  )
}

export interface ImportantDateItem {
  id: string
  icon: string
  label: string
  date: string
  note: string
  accent?: 'teal' | 'coral' | 'navy'
}

export function getImportantDates(locale: Locale = 'en'): ImportantDateItem[] {
  const primary = getPrimaryContract()
  const profile = employee.utilizationProfile
  const screeningOverdue =
    !profile?.lastWellnessScreening ||
    monthsSince(profile.lastWellnessScreening) >= 12

  const items: ImportantDateItem[] = [
    {
      id: 'renewal',
      icon: '📅',
      label: translate(locale, 'home.dateRenewal'),
      date: primary.renewalDate,
      note: translate(locale, 'home.dateRenewalNote'),
      accent: 'teal',
    },
    {
      id: 'optical',
      icon: '👓',
      label: translate(locale, 'home.dateOptical'),
      date: '2026-09-15',
      note: translate(locale, 'home.dateOpticalNote'),
      accent: 'navy',
    },
    {
      id: 'screening',
      icon: '🩺',
      label: translate(locale, 'home.dateScreening'),
      date: screeningOverdue
        ? translate(locale, 'home.dateScreeningNow')
        : '2026-11-20',
      note: screeningOverdue
        ? translate(locale, 'utilization.overdueScreening')
        : translate(locale, 'utilization.lastScreening', {
            date: profile!.lastWellnessScreening!,
          }),
      accent: screeningOverdue ? 'coral' : 'teal',
    },
  ]
  return items
}

export { productCatalog, coverageData, servicesData, claimsGuideData, topUpFlexiData }

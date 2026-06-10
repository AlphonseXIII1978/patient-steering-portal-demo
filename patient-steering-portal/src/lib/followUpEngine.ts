import authorizationRulesJson from '@reference-data/care/authorization-rules.json'
import type { Locale } from './i18n/types'
import type {
  AppointmentFollowUpState,
  BookedAppointment,
  FollowUpItem,
} from '../types'

interface AuthorizationRuleRow {
  specialtyId: string
  required: boolean
  leadTimeBusinessDays: number
  penaltyIfMissing: Record<string, string>
}

const authorizationRules = (
  authorizationRulesJson as { rules: AuthorizationRuleRow[] }
).rules

export function getAuthorizationRule(
  specialtyId: string
): AuthorizationRuleRow | undefined {
  return authorizationRules.find((r) => r.specialtyId === specialtyId && r.required)
}

export function appointmentNeedsAuthorization(apt: BookedAppointment): boolean {
  // Teleconsult 24h is a direct-access product — never gated by pre-auth
  if (apt.product === 'teleconsult24') return false
  return apt.status === 'confirmed' && Boolean(getAuthorizationRule(apt.specialtyId))
}

/**
 * Derive the follow-up worklist from appointments + per-appointment state.
 * Order: authorizations first (pre-visit, time-critical), then visit
 * reminders, then post-visit follow-ups.
 */
export function buildFollowUpItems(
  appointments: BookedAppointment[],
  followUps: Record<string, AppointmentFollowUpState>,
  locale: Locale
): FollowUpItem[] {
  const authorizations: FollowUpItem[] = []
  const reminders: FollowUpItem[] = []
  const postVisit: FollowUpItem[] = []

  for (const apt of appointments) {
    const state = followUps[apt.appointmentId]
    if (state?.dismissed) continue

    if (apt.status === 'confirmed') {
      const rule = getAuthorizationRule(apt.specialtyId)
      if (rule && apt.product !== 'teleconsult24') {
        authorizations.push({
          id: `auth-${apt.appointmentId}`,
          kind: 'authorization',
          appointmentId: apt.appointmentId,
          appointment: apt,
          authorization: {
            status: state?.authorizationStatus ?? 'required',
            leadTimeBusinessDays: rule.leadTimeBusinessDays,
            penaltyIfMissing:
              rule.penaltyIfMissing[locale] ?? rule.penaltyIfMissing.en,
          },
        })
      }
      reminders.push({
        id: `reminder-${apt.appointmentId}`,
        kind: 'reminder',
        appointmentId: apt.appointmentId,
        appointment: apt,
      })
    }

    if (apt.status === 'completed') {
      postVisit.push({
        id: `post-${apt.appointmentId}`,
        kind: 'post_visit',
        appointmentId: apt.appointmentId,
        appointment: apt,
      })
    }
  }

  return [...authorizations, ...reminders, ...postVisit]
}

/** Items that still need member action (used for badges / home nudge). */
export function countPendingFollowUps(
  appointments: BookedAppointment[],
  followUps: Record<string, AppointmentFollowUpState>,
  locale: Locale
): number {
  return buildFollowUpItems(appointments, followUps, locale).filter((item) => {
    if (item.kind === 'authorization') {
      return item.authorization?.status !== 'approved'
    }
    if (item.kind === 'post_visit') {
      const st = followUps[item.appointmentId]
      return !(st?.claimStarted && st?.followUpBooked)
    }
    return false
  }).length
}

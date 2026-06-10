import type { JourneyStep } from './careJourneyFlow'
import type { CareFlowPhase } from '../types'

/** Single source: flow phase → screen the assistant opens */
export function routeForPhase(phase: CareFlowPhase): string | null {
  switch (phase) {
    case 'orientation':
    case 'orientation_active':
      return '/care-team'
    case 'symptoms_who':
    case 'symptoms_category':
    case 'symptoms_severity':
    case 'symptoms_redflags':
      return '/symptom-checker'
    case 'recommendation':
      return '/appointments/book'
    case 'booking_provider':
      return '/providers/search'
    case 'booking_confirm':
      return '/appointments/book'
    case 'complete':
    case 'post_care':
      return '/appointments'
    default:
      return null
  }
}

export function phaseForPath(pathname: string): CareFlowPhase | null {
  if (pathname === '/symptom-checker') return 'symptoms_who'
  if (pathname === '/care-recommendation') return 'recommendation'
  if (pathname === '/care-team' || pathname === '/orientation') return 'orientation'
  if (pathname.startsWith('/providers/search')) return 'booking_provider'
  if (pathname.startsWith('/appointments/book')) return 'booking_confirm'
  if (pathname === '/appointments') return 'complete'
  if (pathname === '/digital-health/program') return null
  return null
}

/** Wizard screen → journey strip step (overrides flow phase when user browses directly) */
export function journeyStepForPath(pathname: string): JourneyStep | null {
  if (pathname === '/symptom-checker') return 0
  if (
    pathname === '/care-recommendation' ||
    pathname.startsWith('/providers/search') ||
    pathname.startsWith('/appointments')
  ) {
    return 1
  }
  return null
}

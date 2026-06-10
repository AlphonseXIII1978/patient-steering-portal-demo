import { getSpecialtyLabel, getTriageRules } from './careData'
import type { Locale } from './i18n/types'
import type { SymptomInput, TriageResult } from '../types'

function pickLabel(locale: Locale, field: Record<string, string>): string {
  return field[locale] ?? field.en
}

export function runTriage(input: SymptomInput, locale: Locale): TriageResult {
  const rules = getTriageRules()

  if (input.redFlags) {
    const urgent = rules.outcomes.urgent_same_day
    return buildResult(urgent, 'urgent_same_day', input, locale, rules.redFlagMessage)
  }

  const match = rules.rules.find((rule) => {
    if (rule.categoryId !== input.categoryId) return false
    if (rule.redFlags && !input.redFlags) return false
    if (rule.severity !== 'any' && rule.severity !== input.severity) {
      if (rule.severity === 'severe' && input.severity !== 'severe') return false
      if (rule.severity === 'mild' && input.severity !== 'mild') return false
      if (rule.severity === 'moderate' && input.severity !== 'moderate') return false
    }
    if (rule.duration !== 'any' && rule.duration !== input.duration) {
      if (rule.duration === 'lt48h' && input.duration === 'gt3d') return false
    }
    return true
  })

  const outcomeId = match?.outcomeId ?? 'gp_routine_video'
  const outcome = rules.outcomes[outcomeId as keyof typeof rules.outcomes]
  return buildResult(outcome, outcomeId, input, locale)
}

function buildResult(
  outcome: {
    urgency: string
    urgencyLabel: Record<string, string>
    specialtyId: string
    recommendedChannels: string[]
    summary: Record<string, string>
  },
  outcomeId: string,
  input: SymptomInput,
  locale: Locale,
  summaryOverride?: Record<string, string>
): TriageResult {
  const summary = summaryOverride
    ? pickLabel(locale, summaryOverride)
    : pickLabel(locale, outcome.summary)

  let specialtyId = outcome.specialtyId
  if (
    input.subject === 'child' &&
    specialtyId === 'general-practice' &&
    outcome.urgency !== 'urgent'
  ) {
    specialtyId = 'pediatrics'
  }

  return {
    outcomeId,
    urgency: outcome.urgency as TriageResult['urgency'],
    urgencyLabel: pickLabel(locale, outcome.urgencyLabel),
    specialtyId,
    specialtyLabel: getSpecialtyLabel(specialtyId, locale),
    recommendedChannels: outcome.recommendedChannels as TriageResult['recommendedChannels'],
    summary,
    input,
    evaluatedAt: new Date().toISOString(),
  }
}

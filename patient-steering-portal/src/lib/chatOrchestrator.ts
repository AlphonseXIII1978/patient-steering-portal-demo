import type { ChatResponse, TriageResult } from '../types'
import {
  buildWidgetsForScenario,
  getScenarioByQuestion,
  scenarioAnswer,
  scenarioCitations,
} from './chatWidgets'
import scenariosDataJson from '@reference-data/faq/patient-steering-scenarios.json'
import type { SteeringScenariosFile } from './referenceTypes'
import type { Locale } from './i18n/types'
import { translate } from './i18n/translate'

const scenariosData = scenariosDataJson as SteeringScenariosFile

function t(locale: Locale, key: string, params?: Record<string, string | number>) {
  return translate(locale, key, params)
}

export interface ChatSessionContext {
  locale: Locale
  pathname: string
  triage: TriageResult | null
  upcomingAppointments: number
  hasCompletedTriage: boolean
}

function matchScenario(message: string) {
  const m = message.toLowerCase().trim()
  const exact = getScenarioByQuestion(message)
  if (exact) return exact
  for (const s of scenariosData.scenarios) {
    if (m.includes(s.id.toLowerCase())) return s
    const words = s.question.toLowerCase().split(/\s+/).filter((w: string) => w.length > 4)
    if (words.filter((w: string) => m.includes(w)).length >= 3) return s
  }
  return null
}

/** Benefits / admin topics — does not advance the care journey flow */
export function matchAncillaryTopic(
  message: string,
  ctx: ChatSessionContext
): ChatResponse | null {
  const m = message.toLowerCase()

  if (/suicide|kill myself|self-harm/.test(m)) {
    return {
      content: `${t(ctx.locale, 'conversational.crisis')}\n\n${t(ctx.locale, 'conversational.disclaimerShort')}`,
      escalated: true,
      actions: [],
    }
  }

  if (/emergency|urgent|15|112|samu|chest pain|severe/.test(m)) {
    return {
      content: `${t(ctx.locale, 'conversational.emergency')}\n\n${t(ctx.locale, 'conversational.disclaimerShort')}`,
      escalated: true,
      actions: [
        {
          label: t(ctx.locale, 'conversational.actionUrgent'),
          kind: 'navigate',
          path: '/appointments/book',
          primary: true,
        },
      ],
      widgets: [
        {
          type: 'care_tip',
          title: t(ctx.locale, 'conversational.emergencyTitle'),
          tips: [
            t(ctx.locale, 'conversational.emergencyTip1'),
            t(ctx.locale, 'conversational.emergencyTip2'),
          ],
        },
      ],
    }
  }

  if (/service|wellness|téléconsult|teleconsult|デジタル/.test(m)) {
    return {
      content: t(ctx.locale, 'conversational.servicesIntent'),
      actions: [
        {
          label: t(ctx.locale, 'more.services'),
          kind: 'navigate',
          path: '/services',
          primary: true,
        },
      ],
    }
  }

  const scenario = matchScenario(message)
  if (scenario) {
    return {
      content: scenarioAnswer(scenario),
      citations: scenarioCitations(scenario),
      widgets: buildWidgetsForScenario(scenario, ctx.locale),
      scenarioId: scenario.id,
    }
  }

  return null
}

/** @deprecated Use careJourneyFlow — kept for type compatibility */
export function processConversation(message: string, ctx: ChatSessionContext): ChatResponse {
  return (
    matchAncillaryTopic(message, ctx) ?? {
      content: t(ctx.locale, 'conversational.flow.useChoices'),
      actions: [],
    }
  )
}

export function buildJourneySyncMessage(): ChatResponse {
  return { content: '', actions: [] }
}

export function buildWelcomeMessage(): ChatResponse {
  return { content: '', actions: [] }
}

export function buildRouteContextMessage(): ChatResponse | null {
  return null
}

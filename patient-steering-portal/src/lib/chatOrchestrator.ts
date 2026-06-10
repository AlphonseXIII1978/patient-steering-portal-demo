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
  /** Pending follow-up actions (authorizations + post-visit) for hub nudges */
  pendingFollowUps: number
}

/** Assistant top-level categories (Sanitas-style: app is steering-first, chat covers all three) */
export type AssistantCategory = 'navigation' | 'insurance' | 'market'

/**
 * Classify free text into one of the three assistant categories.
 * Navigation wins on care-journey verbs; insurance on contract/claim words;
 * market on health-system words. Returns null when ambiguous.
 */
export function classifyAssistantIntent(text: string): AssistantCategory | null {
  const m = text.toLowerCase()

  // Health market — system-level questions (checked before insurance:
  // "reimbursement of generics" is a market topic, not a claim)
  if (
    /secteur|sector [12]|médecin traitant|medecin traitant|parcours de soins|100% sant|ehic|ceam|carte européenne|générique|generique|generic|dépistage|depistage|screening|sos médecins|sos medecins|maison médicale|3966|health system|système de santé|systeme de sante|医療制度|かかりつけ医|ジェネリック|検診|セクター/.test(
      m
    )
  ) {
    return 'market'
  }

  // App navigation / patient steering
  if (
    /symptom|symptôme|symptome|feel|pain|mal\b|痛|book|appointment|rendez-vous|rdv|予約|doctor now|right now|tout de suite|maintenant|今すぐ|teleconsult|téléconsult|テレコンサル|24h|24 h|follow-up|follow up|suivi|フォローアップ|authorization|autorisation|事前承認|pre-auth|preauth|accord préalable|map|carte|地図|find care|trouver|探す|cancel|annuler|キャンセル|symptom check|where in the app|どこ|navigate|naviguer/.test(
      m
    )
  ) {
    return 'navigation'
  }

  // Insurance — my contract, product, claims, operations
  if (
    /coverage|couvert|garantie|保障|補償|claim|remboursement|rembourse|還元|請求|contract|contrat|契約|plan\b|policy|police|deductible|franchise|copay|reste à charge|top-up|topup|option|premium|cotisation|保険料|dependent|ayant droit|被扶養|enroll|adhésion|invoice|facture|tiers payant/.test(
      m
    )
  ) {
    return 'insurance'
  }

  return null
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

  if (/wellness|gym|prevention program|デジタルヘルス/.test(m)) {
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

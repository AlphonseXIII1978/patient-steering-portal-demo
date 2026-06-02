import type { ChatResponse } from '../types'
import {
  buildWidgetsForScenario,
  getScenarioById,
  getScenarioByQuestion,
  scenarioAnswer,
  scenarioCitations,
  CHAT_SCENARIOS,
} from './chatWidgets'
import scenariosDataJson from '@reference-data/faq/patient-steering-scenarios.json'
import type { SteeringScenariosFile } from './referenceTypes'
import type { Locale } from './i18n/types'

const scenariosData = scenariosDataJson as SteeringScenariosFile

const DISCLAIMER =
  '**Prototype only** — not medical advice. For emergencies call **15** or **112**.'

function matchScenario(message: string) {
  const m = message.toLowerCase().trim()

  const exact = getScenarioByQuestion(message)
  if (exact) return exact

  for (const s of scenariosData.scenarios) {
    if (m.includes(s.id.toLowerCase())) return s
    const words = s.question.toLowerCase().split(/\s+/).filter((w: string) => w.length > 4)
    const hits = words.filter((w: string) => m.includes(w)).length
    if (hits >= 3) return s
  }

  if (/symptom|checker|triage|evaluate/.test(m)) return getScenarioById('CARE-001')
  if (/diagnos|diagnosis/.test(m)) return getScenarioById('CARE-002')
  if (/video|in-person|in person|channel/.test(m)) return getScenarioById('CARE-003')
  if (/preferred|promoted|network provider/.test(m)) return getScenarioById('CARE-004')
  if (/child|pediatric|lucas/.test(m)) return getScenarioById('CARE-005')
  if (/chest|emergency|severe|15|112|samu/.test(m)) return getScenarioById('CARE-006')
  if (/book online|appointment online|intent/.test(m)) return getScenarioById('BOOK-001')
  if (/cancel|modify|change.*appointment/.test(m)) return getScenarioById('BOOK-002')
  if (/soonest|as soon|same day|urgent appointment/.test(m)) return getScenarioById('BOOK-003')
  if (/near me|lyon|find.*doctor/.test(m)) return getScenarioById('BOOK-004')
  if (/specialist|referral|cover/.test(m)) return getScenarioById('COV-001')
  if (/claim|reimburs|after.*visit/.test(m)) return getScenarioById('COV-002')

  return null
}

export function processMessage(message: string, locale: Locale = 'en'): ChatResponse {
  const m = message.toLowerCase()

  if (/^(hi|hello|hey|bonjour|help)/.test(m)) {
    return {
      content: `Hello! I'm your **care navigation assistant**. I can help with symptoms, booking, and preferred providers — not insurance-heavy claims.\n\n${DISCLAIMER}`,
      suggestedActions: CHAT_SCENARIOS.slice(0, 3).map((s) => ({
        label: s.label,
        prompt: s.question,
      })),
    }
  }

  if (/suicide|kill myself|self-harm/.test(m)) {
    return {
      content: `If you are in crisis, contact emergency services (**15** / **112**) or a crisis line immediately.\n\n${DISCLAIMER}`,
      escalated: true,
    }
  }

  const scenario = matchScenario(message)
  if (scenario) {
    return {
      content: `${scenarioAnswer(scenario)}\n\n${DISCLAIMER}`,
      citations: scenarioCitations(scenario),
      widgets: buildWidgetsForScenario(scenario, locale),
      scenarioId: scenario.id,
      suggestedActions: [
        { label: 'Start symptom checker', prompt: 'How does the symptom checker work?' },
        { label: 'Book appointment', prompt: 'How do I book an appointment online?' },
      ],
    }
  }

  return {
    content: `I couldn't match that to a care navigation topic. Try **Browse topics** or ask about symptoms, booking, or preferred centres.\n\n${DISCLAIMER}`,
    suggestedActions: [
      { label: 'Symptom checker', prompt: CHAT_SCENARIOS[0].question },
      { label: 'Book online', prompt: CHAT_SCENARIOS[6].question },
    ],
  }
}

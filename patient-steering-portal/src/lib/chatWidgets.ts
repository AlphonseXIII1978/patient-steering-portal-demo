import scenariosDataJson from '@reference-data/faq/patient-steering-scenarios.json'
import { getPromotedProviders, getProviders, getSpecialtyLabel } from './careData'
import type { SteeringScenarioRecord, SteeringScenariosFile } from './referenceTypes'
import type { ChatScenario, ChatWidget, ChatWidgetType } from '../types'
import type { Locale } from './i18n/types'

const scenariosData = scenariosDataJson as SteeringScenariosFile

export const CHAT_SCENARIOS: ChatScenario[] = scenariosData.scenarios.map((s) => ({
  id: s.id,
  category: s.category,
  label: s.label,
  question: s.question,
  widgetType: s.widgetType as ChatWidgetType,
}))

export function getScenarioById(id: string): SteeringScenarioRecord | undefined {
  return scenariosData.scenarios.find((s) => s.id === id)
}

export function getScenarioByQuestion(question: string): SteeringScenarioRecord | undefined {
  const q = question.trim().toLowerCase()
  return scenariosData.scenarios.find(
    (s) => s.question.toLowerCase() === q || s.label.toLowerCase() === q
  )
}

export function buildWidgetsForScenario(
  scenario: SteeringScenarioRecord,
  locale: Locale
): ChatWidget[] {
  switch (scenario.widgetType) {
    case 'journey_steps':
      return [
        {
          type: 'journey_steps',
          title: scenario.label,
          steps: [
            { num: 1, title: 'Symptoms', detail: 'Evaluate symptoms (mock triage)' },
            { num: 2, title: 'Recommendation', detail: 'Specialty & channel' },
            { num: 3, title: 'Book', detail: 'Preferred provider & slot' },
          ],
        },
      ]
    case 'provider_cards': {
      const list = getPromotedProviders('general-practice', 'video', 30).slice(0, 3)
      return [
        {
          type: 'provider_cards',
          title: 'Nearby preferred centres',
          providers: list.map((p) => ({
            name: p.name,
            badge: p.promoted ? 'EB Preferred' : p.brand,
            distance: `${p.distanceKm} km`,
            specialties: p.specialties
              .map((id) => getSpecialtyLabel(id, locale))
              .join(', '),
            online: p.onlineBooking,
          })),
        },
      ]
    }
    case 'appointment_slots': {
      const provider = getProviders().find((p) => p.slots.length > 0)
      const slots = provider?.slots.slice(0, 3) ?? []
      return [
        {
          type: 'appointment_slots',
          title: 'Example slots',
          slots: slots.map((s) => ({
            date: s.date,
            time: s.time,
            provider: provider?.name ?? '—',
            channel: s.channel,
          })),
        },
      ]
    }
    case 'triage_summary':
      return [
        {
          type: 'triage_summary',
          title: 'Example triage',
          urgency: 'Routine',
          specialty: getSpecialtyLabel('general-practice', locale),
          channels: ['Video', 'In-person'],
        },
      ]
    case 'care_tip':
    default:
      return [
        {
          type: 'care_tip',
          title: 'Remember',
          tips: [
            'Not a medical diagnosis — booking guidance only',
            'Call 15 / 112 in an emergency',
          ],
        },
      ]
  }
}

export function scenarioAnswer(scenario: SteeringScenarioRecord): string {
  return scenario.answer
}

export function scenarioCitations(scenario: SteeringScenarioRecord): string[] {
  return scenario.citations ?? []
}

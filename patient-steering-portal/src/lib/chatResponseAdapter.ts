import type { ChatAction, ChatResponse } from '../types'
import type { Locale } from './i18n/types'
import { BENEFITS_CHAT_SCENARIOS, getScenarioByQuestion } from './benefitsChatWidgets'
import { translate } from './i18n/translate'

function t(locale: Locale, key: string) {
  return translate(locale, key)
}

/** Map benefits-engine suggested actions to tappable conversation buttons */
export function chatResponseToFlowActions(response: ChatResponse): ChatAction[] {
  if (response.actions?.length) return response.actions
  return (response.suggestedActions ?? []).map((s) => {
    const scenario =
      getScenarioByQuestion(s.prompt) ??
      BENEFITS_CHAT_SCENARIOS.find((sc) => sc.label.toLowerCase() === s.label.toLowerCase())
    if (scenario) {
      return { label: s.label, kind: 'choice' as const, choiceValue: `benefits:${scenario.id}` }
    }
    return { label: s.label, kind: 'prompt' as const, prompt: s.prompt }
  })
}

export function enrichBenefitsChatResponse(
  response: ChatResponse,
  scenarioId: string,
  locale: Locale
): ChatResponse {
  const actions: ChatAction[] = [...chatResponseToFlowActions(response)]

  if (scenarioId === 'SCN-013') {
    actions.push({
      label: t(locale, 'conversational.hubOpenCoverage'),
      kind: 'navigate',
      path: '/coverage',
    })
  }
  if (scenarioId === 'FAQ-004' || scenarioId === 'FAQ-005') {
    actions.push({
      label: t(locale, 'conversational.hubOpenClaims'),
      kind: 'navigate',
      path: '/claims',
      primary: true,
    })
  }

  actions.push({
    label: t(locale, 'conversational.hubBack'),
    kind: 'choice',
    choiceValue: 'hub:home',
  })

  return { ...response, actions, suggestedActions: undefined }
}

export function withFlowActions(response: ChatResponse): ChatResponse {
  return {
    ...response,
    actions: chatResponseToFlowActions(response),
  }
}

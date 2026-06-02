import type { ChatWidgetType } from '../types'

export interface SteeringScenarioRecord {
  id: string
  pillar: string
  category: string
  label: string
  question: string
  widgetType: ChatWidgetType
  answer: string
  citations?: string[]
}

export interface SteeringScenariosFile {
  scenarios: SteeringScenarioRecord[]
}

import healthMarketJson from '@reference-data/faq/health-market-faq.json'
import type { Locale } from './i18n/types'

interface HealthMarketTopic {
  id: string
  keywords: string[]
  label: Record<string, string>
  answer: Record<string, string>
}

const data = healthMarketJson as {
  source: string
  topics: HealthMarketTopic[]
}

export interface HealthMarketAnswer {
  topicId: string
  label: string
  answer: string
  source: string
  /** Other topics to suggest next */
  related: { id: string; label: string }[]
}

export function getHealthMarketTopics(locale: Locale): { id: string; label: string }[] {
  return data.topics.map((topic) => ({
    id: topic.id,
    label: topic.label[locale] ?? topic.label.en,
  }))
}

export function answerHealthMarketTopic(
  topicId: string,
  locale: Locale
): HealthMarketAnswer | null {
  const topic = data.topics.find((t) => t.id === topicId)
  if (!topic) return null
  const related = data.topics
    .filter((t) => t.id !== topicId)
    .slice(0, 3)
    .map((t) => ({ id: t.id, label: t.label[locale] ?? t.label.en }))
  return {
    topicId: topic.id,
    label: topic.label[locale] ?? topic.label.en,
    answer: topic.answer[locale] ?? topic.answer.en,
    source: data.source,
    related,
  }
}

/** Free-text match against topic keywords (case-insensitive substring). */
export function matchHealthMarketQuestion(
  text: string,
  locale: Locale
): HealthMarketAnswer | null {
  const m = text.toLowerCase()
  let best: HealthMarketTopic | null = null
  let bestScore = 0
  for (const topic of data.topics) {
    const score = topic.keywords.filter((k) => m.includes(k.toLowerCase())).length
    if (score > bestScore) {
      best = topic
      bestScore = score
    }
  }
  if (!best) return null
  return answerHealthMarketTopic(best.id, locale)
}

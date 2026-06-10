import { mergeMessageTrees } from './mergeTranslations'
import { translations as careTranslations } from './translations'
import { benefitsTranslations } from './translationsBenefits'
import type { Locale } from './types'

const translations = {
  en: mergeMessageTrees(benefitsTranslations.en, careTranslations.en),
  fr: mergeMessageTrees(benefitsTranslations.fr, careTranslations.fr),
  ja: mergeMessageTrees(benefitsTranslations.ja, careTranslations.ja),
} as const

type TranslationTree = (typeof translations)[Locale]

function getPath(obj: TranslationTree, path: string): string | undefined {
  const keys = path.split('.')
  let current: unknown = obj
  for (const key of keys) {
    if (current == null || typeof current !== 'object') return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return typeof current === 'string' ? current : undefined
}

export function translate(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>
): string {
  const template =
    getPath(translations[locale], key) ??
    getPath(translations.en, key) ??
    key

  if (!params) return template

  return Object.entries(params).reduce(
    (text, [name, value]) => text.replace(new RegExp(`\\{${name}\\}`, 'g'), String(value)),
    template
  )
}

export function greeting(locale: Locale): string {
  const hour = new Date().getHours()
  if (hour < 12) return translate(locale, 'home.greetingMorning')
  if (hour < 17) return translate(locale, 'home.greetingAfternoon')
  return translate(locale, 'home.greetingEvening')
}

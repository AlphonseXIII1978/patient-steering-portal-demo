import type { Locale } from './types'

export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'fr', label: 'FR' },
  { id: 'ja', label: 'JA' },
]

export const LOCALE_BCP47: Record<Locale, string> = {
  en: 'en-GB',
  fr: 'fr-FR',
  ja: 'ja-JP',
}

export function localeTag(locale: Locale): string {
  return LOCALE_BCP47[locale]
}

export function htmlLang(locale: Locale): string {
  return locale
}

export function isValidLocale(value: string | null | undefined): value is Locale {
  return value === 'en' || value === 'fr' || value === 'ja'
}

export function pickLocalized(
  locale: Locale,
  fields: { en: string; fr: string; ja: string }
): string {
  if (locale === 'fr') return fields.fr
  if (locale === 'ja') return fields.ja
  return fields.en
}

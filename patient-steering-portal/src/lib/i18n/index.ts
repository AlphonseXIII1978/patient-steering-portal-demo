import { useCallback, useMemo } from 'react'
import { usePortal } from '../../context/PortalContext'
import { greeting, translate } from './translate'
import { localeTag } from './localeHelpers'

export { translate, greeting } from './translate'
export type { Locale } from './types'

export function useTranslation() {
  const { locale, setLocale } = usePortal()

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale]
  )

  const formatDate = useCallback(
    (date: Date = new Date()) =>
      date.toLocaleDateString(localeTag(locale), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }),
    [locale]
  )

  const formatCurrency = useCallback(
    (amount: number, currency = 'EUR') =>
      new Intl.NumberFormat(localeTag(locale), {
        style: 'currency',
        currency,
      }).format(amount),
    [locale]
  )

  const ts = useCallback(
    (status: string) => translate(locale, `status.${status}`, {}) || status,
    [locale]
  )

  const tc = useCallback(
    (category: string) => translate(locale, `category.${category}`, {}) || category,
    [locale]
  )

  return useMemo(
    () => ({ t, locale, setLocale, formatDate, formatCurrency, ts, tc, greeting: () => greeting(locale) }),
    [t, locale, setLocale, formatDate, formatCurrency, ts, tc]
  )
}

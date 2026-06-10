import { createContext, useContext, useCallback, useState, useEffect, type ReactNode } from 'react'
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, type Locale } from '../lib/i18n/types'
import { htmlLang, isValidLocale } from '../lib/i18n/localeHelpers'

interface PortalContextValue {
  chatOpen: boolean
  setChatOpen: (open: boolean) => void
  openChatWithPrompt: (prompt: string) => void
  pendingPrompt: string | null
  clearPendingPrompt: () => void
  locale: Locale
  setLocale: (locale: Locale) => void
}

const PortalContext = createContext<PortalContextValue | null>(null)

function loadLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (isValidLocale(saved)) return saved
  } catch {
    /* ignore */
  }
  return DEFAULT_LOCALE
}

export function PortalProvider({ children }: { children: ReactNode }) {
  const [chatOpen, setChatOpen] = useState(false)
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null)
  const [locale, setLocaleState] = useState<Locale>(() => loadLocale())

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next)
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = htmlLang(locale)
  }, [locale])

  const openChatWithPrompt = useCallback((prompt: string) => {
    setPendingPrompt(prompt)
    setChatOpen(true)
  }, [])

  const clearPendingPrompt = useCallback(() => setPendingPrompt(null), [])

  return (
    <PortalContext.Provider
      value={{
        chatOpen,
        setChatOpen,
        openChatWithPrompt,
        pendingPrompt,
        clearPendingPrompt,
        locale,
        setLocale,
      }}
    >
      {children}
    </PortalContext.Provider>
  )
}

export function usePortal() {
  const ctx = useContext(PortalContext)
  if (!ctx) throw new Error('usePortal must be used within PortalProvider')
  return ctx
}

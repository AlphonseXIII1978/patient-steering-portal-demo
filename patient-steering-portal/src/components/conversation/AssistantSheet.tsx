import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { ConversationPanel } from './ConversationPanel'
import { useConversation } from '../../context/ConversationContext'
import { getScreenMeta } from '../../lib/screenContext'
import { useTranslation } from '../../lib/i18n'

export function AssistantSheet() {
  const { assistantOpen, closeAssistant } = useConversation()
  const { pathname } = useLocation()
  const { t } = useTranslation()
  const sheetRef = useRef<HTMLDivElement>(null)
  const screen = getScreenMeta(pathname)

  useEffect(() => {
    if (!assistantOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    sheetRef.current?.focus()
    return () => {
      document.body.style.overflow = prev
    }
  }, [assistantOpen])

  if (!assistantOpen) return null

  return (
    <div className="assistant-sheet-root" role="presentation">
      <button
        type="button"
        className="assistant-sheet-backdrop"
        onClick={closeAssistant}
        aria-label={t('conversational.closeAssistant')}
      />
      <div
        id="assistant-sheet"
        ref={sheetRef}
        className="assistant-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="conversation-title"
        tabIndex={-1}
      >
        <div className="assistant-sheet-chrome">
          <div className="assistant-sheet-handle" aria-hidden="true" />
          <p className="assistant-sheet-screen-link">
            {t('conversational.sheetLinkedTo', { screen: t(screen.titleKey) })}
          </p>
        </div>
        <div className="assistant-sheet-body">
          <ConversationPanel variant="sheet" onClose={closeAssistant} />
        </div>
      </div>
    </div>
  )
}

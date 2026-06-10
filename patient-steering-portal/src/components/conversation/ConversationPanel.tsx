import { useRef, useEffect, useState } from 'react'
import type { ChatAction, Message } from '../../types'
import { ChatWidgetRenderer } from '../chat/ChatWidgetRenderer'
import { useConversation } from '../../context/ConversationContext'
import { useTranslation } from '../../lib/i18n'
import { JourneyProgressStrip } from './JourneyProgressStrip'

function formatContent(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>')
}

function TurnView({
  message,
  onAction,
}: {
  message: Message
  onAction: (action: ChatAction) => void
}) {
  const { t } = useTranslation()
  const actions = message.actions ?? []

  return (
    <div className="conversation-turn conversation-turn--assistant">
      <div className="message-avatar message-avatar--care" aria-hidden="true">
        ✦
      </div>
      <div className="message-body">
        {message.escalated && (
          <div className="escalation-banner">{t('chat.escalation')}</div>
        )}
        {message.widgets?.map((widget, i) => (
          <div key={`${widget.type}-${i}`} className="message-widgets">
            <ChatWidgetRenderer widget={widget} onAction={onAction} />
          </div>
        ))}
        {message.content && (
          <div
            className="message-content"
            dangerouslySetInnerHTML={{ __html: formatContent(message.content) }}
          />
        )}
        {actions.length > 0 && (
          <div className="conversation-choices" role="group" aria-label={t('conversational.choicesLabel')}>
            {actions.map((action, i) => (
              <button
                key={`${action.label}-${i}`}
                type="button"
                className={`conversation-choice${action.primary ? ' conversation-choice--primary' : ''}`}
                onClick={() => onAction(action)}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

interface ConversationPanelProps {
  variant?: 'sheet'
  onClose?: () => void
}

export function ConversationPanel({ variant = 'sheet', onClose }: ConversationPanelProps) {
  const {
    flowPhase,
    flowState,
    sessionContext,
    userLine,
    assistantTurn,
    isTyping,
    sendMessage,
    handleAction,
    goToJourneyStep,
  } = useConversation()
  const { t } = useTranslation()
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [assistantTurn, userLine, isTyping, flowPhase])

  useEffect(() => {
    if (variant === 'sheet') inputRef.current?.focus()
  }, [variant, flowPhase])

  const showTextInput = true

  return (
    <section
      id="conversation-panel"
      className={`conversation-panel conversation-panel--${variant} conversation-panel--guided`}
      aria-labelledby="conversation-title"
    >
      <header className="conversation-header">
        <div>
          <h2 id="conversation-title" className="conversation-title">
            {t('conversational.title')}
          </h2>
          <p className="conversation-subtitle">{t('conversational.flow.subtitle')}</p>
        </div>
        {onClose && (
          <button
            type="button"
            className="conversation-close-btn"
            onClick={onClose}
            aria-label={t('conversational.closeAssistant')}
          >
            {t('conversational.closeAssistant')}
          </button>
        )}
      </header>

      {flowPhase !== 'hub_insurance' && flowPhase !== 'hub_market' && (
        <JourneyProgressStrip
          phase={flowPhase}
          flowState={flowState}
          sessionContext={sessionContext}
          onStepSelect={goToJourneyStep}
        />
      )}

      <div className="conversation-scroll" ref={scrollRef}>
        <p className="conversation-disclaimer conversation-disclaimer--compact">
          {t('conversational.disclaimerShort')}
        </p>

        <div
          className="conversation-messages conversation-messages--single-turn"
          role="log"
          aria-live="polite"
        >
          {userLine && (
            <div className="conversation-turn conversation-turn--user">
              <div className="message-content">{userLine}</div>
            </div>
          )}
          {assistantTurn && !isTyping && (
            <TurnView message={assistantTurn} onAction={handleAction} />
          )}
          {isTyping && (
            <div className="conversation-turn conversation-turn--assistant">
              <div className="message-avatar message-avatar--care" aria-hidden="true">
                ✦
              </div>
              <div className="typing-indicator">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="conversation-footer">
        {showTextInput ? (
          <form
            className="conversation-input-form"
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage(input)
              setInput('')
            }}
          >
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage(input)
                  setInput('')
                }
              }}
              placeholder={t('conversational.flow.inputHint')}
              disabled={isTyping}
              aria-label={t('chat.messageLabel')}
            />
            <button type="submit" className="btn btn-primary" disabled={!input.trim() || isTyping}>
              {t('common.send')}
            </button>
          </form>
        ) : (
          <p className="conversation-tap-hint">{t('conversational.flow.tapChoice')}</p>
        )}
      </div>
    </section>
  )
}

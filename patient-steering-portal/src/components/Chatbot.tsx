import { useState, useRef, useEffect, useCallback } from 'react'
import type { Message, SuggestedAction, ChatScenario } from '../types'
import { processMessage } from '../lib/chatEngine'
import { CHAT_SCENARIOS } from '../lib/chatWidgets'
import { ChatWidgetRenderer } from './chat/ChatWidgetRenderer'
import { PredefinedQuestions } from './chat/PredefinedQuestions'
import { useChatPanelPosition } from '../hooks/useChatPanelPosition'
import { usePortal } from '../context/PortalContext'
import { useTranslation } from '../lib/i18n'

interface ChatbotProps {
  isOpen: boolean
  onClose: () => void
  initialPrompt?: string | null
  onPromptConsumed?: () => void
}

function formatContent(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>')
}

function MessageBubble({ message }: { message: Message }) {
  const { t } = useTranslation()
  const isUser = message.role === 'user'

  return (
    <div className={`message ${isUser ? 'message-user' : 'message-assistant'}`}>
      {!isUser && (
        <div className="message-avatar" aria-hidden="true">
          AI
        </div>
      )}
      <div className="message-body">
        {message.escalated && (
          <div className="escalation-banner">{t('chat.escalation')}</div>
        )}
        {message.widgets && message.widgets.length > 0 && (
          <div className="message-widgets" aria-label="Care information">
            {message.widgets.map((widget, i) => (
              <ChatWidgetRenderer key={`${widget.type}-${i}`} widget={widget} />
            ))}
          </div>
        )}
        {message.content && (
          <div
            className="message-content"
            dangerouslySetInnerHTML={{ __html: formatContent(message.content) }}
          />
        )}
        {message.citations && message.citations.length > 0 && (
          <div className="citations">
            <span className="citations-label">{t('chat.sources')}</span>
            {message.citations.map((c) => (
              <span key={c} className="citation-tag">
                {c}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function Chatbot({ isOpen, onClose, initialPrompt, onPromptConsumed }: ChatbotProps) {
  const { locale } = usePortal()
  const { t } = useTranslation()
  const [messages, setMessages] = useState<Message[]>([])
  const [welcomeShown, setWelcomeShown] = useState(false)
  const [browseTopicsOpen, setBrowseTopicsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelPosition = useChatPanelPosition(isOpen)

  useEffect(() => {
    if (isOpen) setBrowseTopicsOpen(false)
  }, [isOpen])

  const dispatchResponse = useCallback(
    (userText: string) => {
      const response = processMessage(userText, locale)
      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.content,
        citations: response.citations,
        suggestedActions: response.suggestedActions,
        escalated: response.escalated,
        widgets: response.widgets,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMsg])
      setIsTyping(false)
    },
    [locale]
  )

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim()
      if (!trimmed) return

      const userMsg: Message = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, userMsg])
      setInput('')
      setIsTyping(true)
      setTimeout(() => dispatchResponse(trimmed), 500 + Math.random() * 300)
    },
    [dispatchResponse]
  )

  const handleScenarioSelect = useCallback(
    (scenario: ChatScenario) => {
      if (isTyping) return
      sendMessage(scenario.question)
    },
    [isTyping, sendMessage]
  )

  useEffect(() => {
    if (isOpen && !welcomeShown) {
      setWelcomeShown(true)
      const greeting = processMessage('hello', locale)
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: greeting.content,
          suggestedActions: greeting.suggestedActions,
          timestamp: new Date(),
        },
      ])
    }
  }, [isOpen, welcomeShown, locale])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    if (isOpen) inputRef.current?.focus()
  }, [isOpen])

  useEffect(() => {
    if (isOpen && initialPrompt) {
      sendMessage(initialPrompt)
      onPromptConsumed?.()
    }
  }, [isOpen, initialPrompt, sendMessage, onPromptConsumed])

  const handleSuggestedAction = (action: SuggestedAction) => {
    if (!isTyping) sendMessage(action.prompt)
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant')
  const hasUserMessage = messages.some((m) => m.role === 'user')
  const showSuggestedActions =
    !isTyping &&
    hasUserMessage &&
    lastAssistant?.suggestedActions &&
    lastAssistant.suggestedActions.length > 0

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="chat-backdrop"
          aria-label={t('chat.closeBackdrop')}
          onClick={onClose}
        />
      )}

      {isOpen && (
        <div
          id="benefits-assistant-panel"
          className="chat-panel chat-panel--anchored"
          style={panelPosition}
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-dialog-title"
        >
          <header className="chat-header">
            <div>
              <h2 id="chat-dialog-title">{t('chat.title')}</h2>
              <p className="chat-subtitle">
                {t('chat.subtitle', { count: CHAT_SCENARIOS.length })}
              </p>
            </div>
            <button className="chat-close" onClick={onClose} aria-label={t('common.closeAssistant')}>
              ✕
            </button>
          </header>

          <div className="chat-disclaimer">{t('chat.disclaimer')}</div>

          <div className="chat-messages">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {isTyping && (
              <div className="message message-assistant">
                <div className="message-avatar">AI</div>
                <div className="typing-indicator">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {showSuggestedActions && (
            <div className="suggested-actions">
              {lastAssistant!.suggestedActions!.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  className="suggested-chip"
                  onClick={() => handleSuggestedAction(action)}
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}

          <PredefinedQuestions
            expanded={browseTopicsOpen}
            onExpandedChange={setBrowseTopicsOpen}
            onSelect={handleScenarioSelect}
            disabled={isTyping}
          />

          <form
            className="chat-input-form"
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage(input)
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('chat.inputPlaceholder')}
              disabled={isTyping}
              aria-label={t('chat.messageLabel')}
            />
            <button type="submit" disabled={!input.trim() || isTyping}>
              {t('common.send')}
            </button>
          </form>
        </div>
      )}
    </>
  )
}

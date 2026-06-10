import { useConversation } from '../context/ConversationContext'

/** Opens the care assistant sheet and sends a prompt. */
export function useAskAI() {
  const { sendMessage, openAssistant } = useConversation()

  return (prompt: string) => {
    openAssistant()
    window.setTimeout(() => sendMessage(prompt), 50)
  }
}

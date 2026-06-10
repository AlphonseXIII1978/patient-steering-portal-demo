import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { CareFlowPhase, ChatAction, Message } from '../types'
import type { ChatSessionContext } from '../lib/chatOrchestrator'
import {
  advanceFlowWithChoice,
  advanceFlowWithText,
  advanceQuickClaim,
  buildTurnForPhase,
  goToJourneyStep,
  initialChatPhase,
  type FlowState,
  type JourneyStep,
} from '../lib/careJourneyFlow'
import { phaseForPath, routeForPhase } from '../lib/careJourneyRoutes'
import { countPendingFollowUps } from '../lib/followUpEngine'
import { usePortal } from './PortalContext'
import { useCareJourney } from './CareJourneyContext'

interface ConversationContextValue {
  flowPhase: CareFlowPhase
  userLine: string | null
  assistantTurn: Message | null
  isTyping: boolean
  sendMessage: (text: string) => void
  handleAction: (action: ChatAction) => void
  applyChoice: (choiceValue: string) => void
  goToJourneyStep: (step: JourneyStep) => void
  resetCareFlow: () => void
  flowState: FlowState
  assistantOpen: boolean
  openAssistant: () => void
  closeAssistant: () => void
  hasUnreadAssistant: boolean
  sessionContext: ChatSessionContext
  triggerQuickClaimPhoto: () => void
  confirmBookingFromWizard: (providerId: string, slotId: string) => void
}

const ConversationContext = createContext<ConversationContextValue | null>(null)

function toAssistantMessage(response: ReturnType<typeof buildTurnForPhase>, route: string): Message {
  return {
    id: `assistant-${Date.now()}`,
    role: 'assistant',
    content: response.content,
    citations: response.citations,
    actions: response.actions,
    escalated: response.escalated,
    widgets: response.widgets,
    timestamp: new Date(),
    route,
  }
}

function mergeFlowState(prev: FlowState, patch: FlowState): FlowState {
  return {
    phase: patch.phase,
    draft: patch.draft,
    pendingProviderId: patch.pendingProviderId,
    pendingSlotId: patch.pendingSlotId,
    recommendationSeen: patch.recommendationSeen ?? prev.recommendationSeen,
    orientationDone: patch.orientationDone ?? prev.orientationDone,
    orientationMode: patch.orientationMode ?? prev.orientationMode,
    journeyBranch: patch.journeyBranch ?? prev.journeyBranch,
    quickClaimStatus: patch.quickClaimStatus ?? prev.quickClaimStatus,
    quickClaimId: patch.quickClaimId ?? prev.quickClaimId,
  }
}

export function ConversationProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { locale } = usePortal()
  const { triage, appointments, followUps, setTriage, addAppointment, updateBooking } =
    useCareJourney()

  const [flowState, setFlowState] = useState<FlowState>(() => ({
    phase: initialChatPhase(),
    draft: {},
    orientationDone: false,
  }))
  const [userLine, setUserLine] = useState<string | null>(null)
  const [assistantTurn, setAssistantTurn] = useState<Message | null>(null)
  const [isTyping, setIsTyping] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [hasUnreadAssistant, setHasUnreadAssistant] = useState(false)
  const lastTriageId = useRef<string | null>(null)
  const syncedApptIds = useRef<Set<string>>(new Set())
  const apptSyncReady = useRef(false)
  const initialized = useRef(false)
  const quickClaimTimers = useRef<ReturnType<typeof setTimeout>[]>([])

  const sessionContext: ChatSessionContext = useMemo(
    () => ({
      locale,
      pathname: location.pathname,
      triage,
      upcomingAppointments: appointments.filter((a) => a.status === 'confirmed').length,
      hasCompletedTriage: !!triage,
      pendingFollowUps: countPendingFollowUps(appointments, followUps, locale),
    }),
    [locale, location.pathname, triage, appointments, followUps]
  )

  const pendingOpts = useMemo(
    () => ({
      providerId: flowState.pendingProviderId,
      slotId: flowState.pendingSlotId,
    }),
    [flowState.pendingProviderId, flowState.pendingSlotId]
  )

  const showTurn = useCallback(
    (response: ReturnType<typeof buildTurnForPhase>, userText: string | null, openSheet: boolean) => {
      setUserLine(userText)
      setAssistantTurn(toAssistantMessage(response, location.pathname))
      if (!openSheet) setHasUnreadAssistant(true)
    },
    [location.pathname]
  )

  const scheduleQuickClaimProgress = useCallback(
    (startState: FlowState) => {
      quickClaimTimers.current.forEach(clearTimeout)
      quickClaimTimers.current = []
      const steps = ['submitted', 'processing', 'paid'] as const
      let current = startState
      steps.forEach((_, i) => {
        const timer = setTimeout(() => {
          const result = advanceQuickClaim(current, sessionContext)
          current = result.state
          setFlowState((prev) => mergeFlowState(prev, result.state))
          showTurn(result.response, null, false)
        }, (i + 1) * 1400)
        quickClaimTimers.current.push(timer)
      })
    },
    [sessionContext, showTurn]
  )

  const openAssistant = useCallback(() => {
    setAssistantOpen(true)
    setHasUnreadAssistant(false)
    const midSymptom =
      flowState.phase.startsWith('symptoms') &&
      !!(flowState.draft.categoryId || flowState.draft.severity)
    const phase: CareFlowPhase = midSymptom ? flowState.phase : 'assistant_hub'
    const nextState = midSymptom ? flowState : { ...flowState, phase }
    if (!midSymptom) setFlowState(nextState)
    const turn = buildTurnForPhase(
      phase,
      sessionContext,
      nextState.draft,
      pendingOpts,
      nextState
    )
    showTurn(turn, userLine, true)
  }, [flowState, sessionContext, userLine, showTurn, pendingOpts])

  const closeAssistant = useCallback(() => {
    setAssistantOpen(false)
  }, [])

  const applyFlowResult = useCallback(
    (
      result: ReturnType<typeof advanceFlowWithChoice>,
      userText: string | null,
      opts?: { keepSheetOpen?: boolean; skipNavigate?: boolean }
    ) => {
      setFlowState((prev) => mergeFlowState(prev, result.state))
      if (result.triage !== undefined) {
        setTriage(result.triage)
      }
      if (result.appointment) addAppointment(result.appointment)
      if (result.state.pendingProviderId && result.state.pendingSlotId) {
        updateBooking({
          providerId: result.state.pendingProviderId,
          slotId: result.state.pendingSlotId,
        })
      }
      showTurn(result.response, userText, !!opts?.keepSheetOpen)

      const target =
        result.navigateTo ?? routeForPhase(result.state.phase)
      if (!opts?.skipNavigate && target && target !== location.pathname) {
        navigate(target)
        setAssistantOpen(false)
      } else if (!opts?.keepSheetOpen) {
        setAssistantOpen(false)
      }

      if (result.state.quickClaimStatus === 'uploading') {
        scheduleQuickClaimProgress(result.state)
      }
    },
    [
      showTurn,
      setTriage,
      addAppointment,
      updateBooking,
      navigate,
      location.pathname,
      scheduleQuickClaimProgress,
    ]
  )

  const applyChoice = useCallback(
    (choiceValue: string, userLabel?: string) => {
      const result = advanceFlowWithChoice(flowState, choiceValue, sessionContext)
      const keepSheet =
        choiceValue.startsWith('benefits:') ||
        choiceValue.startsWith('hub:') ||
        choiceValue.startsWith('market:') ||
        choiceValue.startsWith('symptom:')
      applyFlowResult(result, userLabel ?? null, { keepSheetOpen: keepSheet })
    },
    [flowState, sessionContext, applyFlowResult]
  )

  const jumpToStep = useCallback(
    (step: JourneyStep) => {
      const result = goToJourneyStep(step, flowState, sessionContext)
      applyFlowResult(result, null, { keepSheetOpen: true })
    },
    [flowState, sessionContext, applyFlowResult]
  )

  const resetCareFlow = useCallback(() => {
    jumpToStep(0)
    openAssistant()
  }, [jumpToStep, openAssistant])

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || isTyping) return
      setIsTyping(true)
      setTimeout(() => {
        const result = advanceFlowWithText(flowState, trimmed, sessionContext)
        applyFlowResult(result, trimmed, { keepSheetOpen: true })
        setIsTyping(false)
      }, 380)
    },
    [isTyping, flowState, sessionContext, applyFlowResult]
  )

  const handleAction = useCallback(
    (action: ChatAction) => {
      if (action.kind === 'prompt' && action.prompt) {
        sendMessage(action.prompt)
        return
      }
      if (action.kind === 'choice' && action.choiceValue) {
        applyChoice(action.choiceValue, action.label)
        return
      }
      const path = action.path
      if ((action.kind === 'navigate' || action.kind === 'journey') && path) {
        navigate(path)
        setAssistantOpen(false)
      }
    },
    [sendMessage, applyChoice, navigate, location.pathname]
  )

  const triggerQuickClaimPhoto = useCallback(() => {
    applyChoice('quickclaim:start')
  }, [applyChoice])

  const confirmBookingFromWizard = useCallback(
    (providerId: string, slotId: string) => {
      const patched: FlowState = {
        ...flowState,
        pendingProviderId: providerId,
        pendingSlotId: slotId,
        phase: 'booking_confirm',
        recommendationSeen: true,
      }
      const result = advanceFlowWithChoice(patched, 'book:confirm', sessionContext)
      applyFlowResult(result, null, { keepSheetOpen: false })
    },
    [flowState, sessionContext, applyFlowResult]
  )

  useEffect(() => {
    const phase = phaseForPath(location.pathname)
    if (!phase) return
    setFlowState((prev) => (prev.phase === phase ? prev : { ...prev, phase }))
  }, [location.pathname])

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    try {
      localStorage.removeItem('eb-conversation-v1')
    } catch {
      /* ignore legacy */
    }
    const phase = initialChatPhase()
    const init: FlowState = { phase, draft: {}, orientationDone: false }
    setFlowState(init)
    showTurn(buildTurnForPhase(phase, sessionContext, {}, undefined, init), null, false)
  }, [sessionContext, showTurn])

  useEffect(() => {
    const evaluatedAt = triage?.evaluatedAt
    if (!evaluatedAt || evaluatedAt === lastTriageId.current) return
    lastTriageId.current = evaluatedAt
    const phase: CareFlowPhase = 'recommendation'
    setFlowState((prev) => ({ ...prev, phase, recommendationSeen: true }))
    const next: FlowState = { ...flowState, phase, recommendationSeen: true }
    showTurn(
      buildTurnForPhase(phase, sessionContext, next.draft, pendingOpts, next),
      null,
      false
    )
    if (!location.pathname.startsWith('/appointments/book')) {
      navigate('/appointments/book')
    }
  }, [triage?.evaluatedAt])

  useEffect(() => {
    if (!apptSyncReady.current) {
      appointments.forEach((a) => syncedApptIds.current.add(a.appointmentId))
      apptSyncReady.current = true
      return
    }
    for (const apt of appointments) {
      if (apt.status !== 'confirmed' || syncedApptIds.current.has(apt.appointmentId)) continue
      syncedApptIds.current.add(apt.appointmentId)
      const phase: CareFlowPhase = 'post_care'
      setFlowState((prev) => {
        const next = { ...prev, phase, quickClaimStatus: prev.quickClaimStatus ?? 'idle' }
        showTurn(
          buildTurnForPhase(phase, { ...sessionContext, upcomingAppointments: sessionContext.upcomingAppointments + 1 }, next.draft, pendingOpts, next),
          null,
          false
        )
        return next
      })
    }
  }, [appointments, sessionContext, showTurn, pendingOpts])

  useEffect(() => {
    return () => {
      quickClaimTimers.current.forEach(clearTimeout)
    }
  }, [])

  const value = useMemo(
    () => ({
      flowPhase: flowState.phase,
      flowState,
      userLine,
      assistantTurn,
      isTyping,
      sendMessage,
      handleAction,
      applyChoice,
      goToJourneyStep: jumpToStep,
      resetCareFlow,
      assistantOpen,
      openAssistant,
      closeAssistant,
      hasUnreadAssistant,
      sessionContext,
      triggerQuickClaimPhoto,
      confirmBookingFromWizard,
    }),
    [
      flowState,
      userLine,
      assistantTurn,
      isTyping,
      sendMessage,
      handleAction,
      applyChoice,
      jumpToStep,
      resetCareFlow,
      assistantOpen,
      openAssistant,
      closeAssistant,
      hasUnreadAssistant,
      sessionContext,
      triggerQuickClaimPhoto,
      confirmBookingFromWizard,
    ]
  )

  return (
    <ConversationContext.Provider value={value}>{children}</ConversationContext.Provider>
  )
}

export function useConversation() {
  const ctx = useContext(ConversationContext)
  if (!ctx) throw new Error('useConversation must be used within ConversationProvider')
  return ctx
}

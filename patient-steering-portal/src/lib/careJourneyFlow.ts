import type {
  BookedAppointment,
  CareFlowPhase,
  ChatAction,
  ChatResponse,
  ChatWidget,
  SymptomInput,
  TriageResult,
} from '../types'
import { getPromotedProviders, getProviderById, getSymptomCategories } from './careData'
import { getDemoMember } from './demoMember'
import { runTriage } from './triageEngine'
import type { Locale } from './i18n/types'
import { translate } from './i18n/translate'
import { processBenefitsMessage, processBenefitsScenario } from './benefitsChatEngine'
import { enrichBenefitsChatResponse, withFlowActions } from './chatResponseAdapter'
import { classifyAssistantIntent, matchAncillaryTopic } from './chatOrchestrator'
import type { ChatSessionContext } from './chatOrchestrator'
import {
  answerHealthMarketTopic,
  getHealthMarketTopics,
  matchHealthMarketQuestion,
  type HealthMarketAnswer,
} from './healthMarketEngine'

function t(locale: Locale, key: string, params?: Record<string, string | number>) {
  return translate(locale, key, params)
}

/** Care journey UI: 0 = symptom check, 1 = appointment booking */
export type JourneyStep = 0 | 1

export interface FlowState {
  phase: CareFlowPhase
  draft: Partial<SymptomInput>
  pendingProviderId?: string
  pendingSlotId?: string
  /** Step 2 viewed at least once this chat session (Sanitas: recommendation before booking) */
  recommendationSeen?: boolean
  /** Care team (orientation) completed */
  orientationDone?: boolean
  orientationMode?: 'video' | 'nurse'
  /** Branch chosen after symptom check */
  journeyBranch?: 'care_team' | 'appointments'
  /** Post-visit quick claim prototype */
  quickClaimStatus?: 'idle' | 'uploading' | 'submitted' | 'processing' | 'paid'
  quickClaimId?: string
}

/** Default assistant entry — care + insurance Q&A */
export function initialChatPhase(): CareFlowPhase {
  return 'assistant_hub'
}

function safetyWidget(): ChatWidget {
  return { type: 'medical_safety' }
}

function withSafety(response: ChatResponse): ChatResponse {
  const widgets = [safetyWidget(), ...(response.widgets ?? [])]
  return { ...response, widgets, escalated: response.escalated ?? false }
}

function choice(label: string, value: string, primary?: boolean): ChatAction {
  return { label, kind: 'choice', choiceValue: value, primary }
}

function response(
  locale: Locale,
  contentKey: string,
  actions: ChatAction[],
  widgets?: ChatWidget[],
  params?: Record<string, string | number>
): ChatResponse {
  return withSafety({
    content: t(locale, contentKey, params),
    actions,
    widgets,
  })
}

export function buildTurnForPhase(
  phase: CareFlowPhase,
  ctx: ChatSessionContext,
  draft: Partial<SymptomInput>,
  pending?: { providerId?: string; slotId?: string },
  state: Partial<FlowState> = {}
): ChatResponse {
  const member = getDemoMember()

  switch (phase) {
    case 'welcome':
      return buildTurnForPhase('assistant_hub', ctx, draft, pending, state)

    case 'assistant_hub': {
      const member = getDemoMember()
      const actions: ChatAction[] = [
        choice(t(ctx.locale, 'conversational.hub.catNavigation'), 'hub:navigation', true),
        choice(t(ctx.locale, 'conversational.hub.catInsurance'), 'hub:insurance'),
        choice(t(ctx.locale, 'conversational.hub.catMarket'), 'hub:market'),
      ]
      if (ctx.pendingFollowUps > 0) {
        actions.push(
          choice(
            t(ctx.locale, 'conversational.hub.followUpNudge', {
              count: ctx.pendingFollowUps,
            }),
            'nav:followup'
          )
        )
      }
      return withSafety({
        content: t(ctx.locale, 'conversational.hubWelcome', { name: member.firstName }),
        actions,
      })
    }

    case 'hub_navigation': {
      const actions: ChatAction[] = [
        choice(t(ctx.locale, 'conversational.hub.navSymptoms'), 'goto:0', true),
        choice(t(ctx.locale, 'conversational.hub.navTeleconsult'), 'nav:teleconsult'),
        choice(
          ctx.triage
            ? t(ctx.locale, 'conversational.hub.navBook')
            : t(ctx.locale, 'conversational.hub.navBookNoTriage'),
          ctx.triage ? 'goto:1' : 'nav:book-direct'
        ),
        choice(t(ctx.locale, 'conversational.hub.navMap'), 'nav:map'),
        choice(t(ctx.locale, 'conversational.hub.navAppointments'), 'nav:appointments'),
      ]
      if (ctx.pendingFollowUps > 0) {
        actions.splice(
          3,
          0,
          choice(
            t(ctx.locale, 'conversational.hub.followUpNudge', {
              count: ctx.pendingFollowUps,
            }),
            'nav:followup'
          )
        )
      } else {
        actions.push(choice(t(ctx.locale, 'conversational.hub.navFollowUp'), 'nav:followup'))
      }
      actions.push(choice(t(ctx.locale, 'conversational.hub.back'), 'hub:home'))
      return response(ctx.locale, 'conversational.hub.navigationIntro', actions)
    }

    case 'hub_insurance':
      return response(ctx.locale, 'conversational.hub.insuranceIntro', [
        choice(t(ctx.locale, 'conversational.hubMyPlan'), 'benefits:SCN-013', true),
        choice(t(ctx.locale, 'conversational.hubPrivateRoom'), 'benefits:FAQ-001'),
        choice(t(ctx.locale, 'conversational.hubClaimHelp'), 'benefits:FAQ-004'),
        choice(t(ctx.locale, 'conversational.hub.insPreauth'), 'nav:followup'),
        choice(t(ctx.locale, 'conversational.hub.insCoveragePage'), 'nav:coverage'),
        choice(t(ctx.locale, 'conversational.hub.insTopup'), 'nav:topup'),
        choice(t(ctx.locale, 'conversational.hub.back'), 'hub:home'),
      ])

    case 'hub_market': {
      const topics = getHealthMarketTopics(ctx.locale)
      return response(ctx.locale, 'conversational.hub.marketIntro', [
        ...topics.map((topic, i) => choice(topic.label, `market:${topic.id}`, i === 0)),
        choice(t(ctx.locale, 'conversational.hub.back'), 'hub:home'),
      ])
    }

    case 'orientation': {
      const actions: ChatAction[] = [
        choice(t(ctx.locale, 'conversational.flow.orientationVideo'), 'orientation:video', true),
        choice(t(ctx.locale, 'conversational.flow.orientationNurse'), 'orientation:nurse'),
      ]
      if (ctx.triage) {
        actions.push(
          choice(t(ctx.locale, 'journey.pathAppointments'), 'path:appointments'),
          choice(t(ctx.locale, 'conversational.flow.viewRecommendation'), 'goto:1')
        )
      } else {
        actions.push(
          choice(t(ctx.locale, 'conversational.flow.startSymptoms'), 'goto:0', true)
        )
      }
      return response(ctx.locale, 'conversational.flow.orientationIntro', actions, undefined, {
        name: member.firstName,
      })
    }

    case 'orientation_active': {
      const mode = state.orientationMode ?? 'video'
      return withSafety({
        content: t(ctx.locale, 'conversational.flow.orientationConnected', {
          mode: t(ctx.locale, `conversational.flow.orientationMode.${mode}`),
        }),
        actions: [
          choice(t(ctx.locale, 'conversational.flow.orientationContinue'), 'orientation:continue', true),
          choice(t(ctx.locale, 'conversational.flow.orientationEscalate'), 'orientation:escalate'),
        ],
        widgets: [
          safetyWidget(),
          {
            type: 'orientation_status',
            title: t(ctx.locale, 'conversational.flow.orientationLive'),
            mode,
            status: 'connected',
          },
        ],
      })
    }

    case 'symptoms_who':
      return response(ctx.locale, 'conversational.flow.who', [
        choice(t(ctx.locale, 'symptom.whoSelf'), 'who:self', true),
        choice(t(ctx.locale, 'symptom.whoChild'), 'who:child'),
      ])

    case 'symptoms_category': {
      const cats = getSymptomCategories(ctx.locale).slice(0, 6)
      return response(ctx.locale, 'conversational.flow.category', [
        ...cats.map((c) => choice(`${c.icon} ${c.label}`, `category:${c.id}`)),
      ])
    }

    case 'symptoms_severity':
      return response(ctx.locale, 'conversational.flow.severity', [
        choice(t(ctx.locale, 'symptom.severity.mild'), 'severity:mild'),
        choice(t(ctx.locale, 'symptom.severity.moderate'), 'severity:moderate', true),
        choice(t(ctx.locale, 'symptom.severity.severe'), 'severity:severe'),
      ])

    case 'symptoms_redflags':
      return response(ctx.locale, 'conversational.flow.redflags', [
        choice(t(ctx.locale, 'conversational.flow.redflagsNo'), 'redflags:no', true),
        choice(t(ctx.locale, 'conversational.flow.redflagsYes'), 'redflags:yes'),
      ])

    case 'recommendation': {
      if (!ctx.triage) {
        return buildTurnForPhase('symptoms_who', ctx, draft, pending, state)
      }
      const triage = ctx.triage
      return withSafety({
        content: t(ctx.locale, 'conversational.flow.recommendation', {
          specialty: triage.specialtyLabel,
        }),
        actions: [
          choice(t(ctx.locale, 'conversational.flow.bookNow'), 'book:start', true),
          choice(t(ctx.locale, 'conversational.flow.redoSymptoms'), 'goto:0'),
          choice(t(ctx.locale, 'journey.pathCareTeam'), 'nav:care-team'),
        ],
        widgets: [
          {
            type: 'triage_summary',
            title: t(ctx.locale, 'conversational.triageReady'),
            urgency: triage.urgencyLabel,
            specialty: triage.specialtyLabel,
            channels: triage.recommendedChannels.map((c) =>
              t(ctx.locale, `booking.channel.${c}`)
            ),
          },
        ],
      })
    }

    case 'booking_provider': {
      if (!ctx.triage) {
        return withSafety({
          content: t(ctx.locale, 'conversational.flow.gateSymptoms'),
          actions: [
            choice(t(ctx.locale, 'conversational.flow.startSymptoms'), 'goto:0', true),
          ],
        })
      }
      const specialtyId = ctx.triage.specialtyId
      const channel = ctx.triage.recommendedChannels[0] ?? 'video'
      const providers = getPromotedProviders(specialtyId, channel, 30)
        .filter((p) => p.onlineBooking && p.slots.length > 0)
        .slice(0, 3)
      return withSafety({
        content: t(ctx.locale, 'conversational.flow.pickProvider'),
        actions: [
          choice(t(ctx.locale, 'conversational.flow.openMap'), 'nav:map', true),
          ...providers.map((p, i) => {
            const pct = p.reimbursementPct ?? 80
            return choice(
              `${p.name} · ${p.distanceKm} km · ${pct}%`,
              `provider:${p.providerId}`,
              i === 0
            )
          }),
        ],
        widgets: [
          {
            type: 'provider_cards',
            title: t(ctx.locale, 'conversational.suggestedProviders'),
            providers: providers.map((p) => ({
              name: p.name,
              badge: p.promoted ? t(ctx.locale, 'map.preferred') : t(ctx.locale, 'map.network'),
              distance: `${p.distanceKm} km`,
              specialties: `${p.reimbursementPct ?? 80}% ${t(ctx.locale, 'map.reimbursed')}`,
              online: p.slots.length > 0,
            })),
          },
        ],
      })
    }

    case 'booking_confirm': {
      const provider = pending?.providerId
        ? getProviderById(pending.providerId)
        : undefined
      const slot = provider?.slots.find((s) => s.slotId === pending?.slotId)
      if (!provider || !slot) {
        return buildTurnForPhase('booking_provider', ctx, draft, pending, state)
      }
      return withSafety({
        content: t(ctx.locale, 'conversational.flow.confirm', {
          provider: provider.name,
          date: slot.date,
          time: slot.time,
        }),
        actions: [
          choice(t(ctx.locale, 'booking.confirmBtn'), 'book:confirm', true),
          choice(t(ctx.locale, 'common.back'), 'book:back'),
        ],
      })
    }

    case 'complete':
      return withSafety({
        content: t(ctx.locale, 'conversational.flow.complete'),
        actions: [
          choice(t(ctx.locale, 'conversational.flow.quickClaim'), 'quickclaim:start', true),
          choice(t(ctx.locale, 'conversational.hub.navFollowUp'), 'nav:followup'),
          choice(t(ctx.locale, 'conversational.actionAppts'), 'nav:appointments'),
          choice(t(ctx.locale, 'conversational.flow.newJourney'), 'goto:0'),
        ],
      })

    case 'post_care': {
      const status = state.quickClaimStatus ?? 'idle'
      const widgets: ChatWidget[] = [
        safetyWidget(),
        {
          type: 'quick_claim',
          title: t(ctx.locale, 'quickClaim.title'),
          status,
          claimId: state.quickClaimId,
        },
      ]
      const actions: ChatAction[] = []
      if (status === 'idle' || status === 'uploading') {
        actions.push(choice(t(ctx.locale, 'quickClaim.snapPhoto'), 'quickclaim:start', true))
      }
      if (status === 'submitted' || status === 'processing') {
        actions.push(choice(t(ctx.locale, 'quickClaim.viewStatus'), 'nav:claims'))
      }
      if (status === 'paid') {
        actions.push(
          choice(t(ctx.locale, 'conversational.flow.newJourney'), 'goto:0', true),
          choice(t(ctx.locale, 'conversational.hub.navFollowUp'), 'nav:followup'),
          choice(t(ctx.locale, 'digitalHealth.programCta'), 'nav:prevention')
        )
      }
      return withSafety({
        content: t(ctx.locale, `quickClaim.status.${status}`),
        actions,
        widgets,
      })
    }

    default:
      return buildTurnForPhase('orientation', ctx, draft, pending, state)
  }
}

/** Health market answer → chat response (category 3) */
function marketResponse(
  answer: HealthMarketAnswer,
  locale: Locale,
  state: FlowState
): FlowAdvanceResult {
  return {
    state: { ...state, phase: 'hub_market' },
    response: withSafety({
      content: `**${answer.label}**\n\n${answer.answer}`,
      citations: [answer.source],
      actions: [
        ...answer.related.map((r) => choice(r.label, `market:${r.id}`)),
        choice(t(locale, 'conversational.hub.back'), 'hub:home'),
      ],
    }),
  }
}

function gateSymptomsFirst(ctx: ChatSessionContext): FlowAdvanceResult {
  const next: FlowState = { phase: 'symptoms_who', draft: {}, orientationDone: false }
  return {
    state: next,
    response: withSafety({
      content: t(ctx.locale, 'conversational.flow.gateSymptoms'),
      actions: [
        choice(t(ctx.locale, 'conversational.flow.startSymptoms'), 'goto:0', true),
      ],
    }),
    navigateTo: '/symptom-checker',
  }
}

export interface FlowAdvanceResult {
  state: FlowState
  response: ChatResponse
  triage?: TriageResult | null
  appointment?: BookedAppointment
  navigateTo?: string
}

function completeSymptoms(
  draft: Partial<SymptomInput>,
  locale: Locale
): { triage: TriageResult; input: SymptomInput } {
  const input: SymptomInput = {
    subject: draft.subject ?? 'self',
    categoryId: draft.categoryId ?? 'general',
    duration: draft.duration ?? 'lt48h',
    severity: draft.severity ?? 'moderate',
    redFlags: draft.redFlags ?? false,
  }
  return { triage: runTriage(input, locale), input }
}

/** 0 Symptom check → 1 Appointment booking */
export function goToJourneyStep(
  step: JourneyStep,
  state: FlowState,
  ctx: ChatSessionContext
): FlowAdvanceResult {
  if (step === 0) {
    const next: FlowState = {
      phase: 'symptoms_who',
      draft: {},
      recommendationSeen: false,
      pendingProviderId: undefined,
      pendingSlotId: undefined,
      journeyBranch: undefined,
    }
    return {
      state: next,
      response: buildTurnForPhase('symptoms_who', { ...ctx, triage: null }, {}, undefined, next),
      triage: null,
      navigateTo: '/symptom-checker',
    }
  }

  if (!ctx.triage) {
    return gateSymptomsFirst(ctx)
  }
  const next: FlowState = {
    ...state,
    phase: 'booking_confirm',
    recommendationSeen: true,
    journeyBranch: 'appointments',
  }
  return {
    state: next,
    response: buildTurnForPhase('recommendation', ctx, next.draft, undefined, next),
    navigateTo: '/appointments/book',
  }
}

export function advanceFlowWithChoice(
  state: FlowState,
  choiceValue: string,
  ctx: ChatSessionContext
): FlowAdvanceResult {
  const { phase, draft } = state
  const next: FlowState = { ...state }
  let triage: TriageResult | null | undefined
  let appointment: BookedAppointment | undefined

  if (choiceValue === 'hub:home') {
    return {
      state: { ...state, phase: 'assistant_hub' },
      response: buildTurnForPhase('assistant_hub', ctx, draft, undefined, state),
    }
  }

  if (
    choiceValue === 'hub:navigation' ||
    choiceValue === 'hub:insurance' ||
    choiceValue === 'hub:market'
  ) {
    const phase: CareFlowPhase =
      choiceValue === 'hub:navigation'
        ? 'hub_navigation'
        : choiceValue === 'hub:insurance'
          ? 'hub_insurance'
          : 'hub_market'
    const nextState: FlowState = { ...state, phase }
    return {
      state: nextState,
      response: buildTurnForPhase(phase, ctx, draft, undefined, nextState),
    }
  }

  if (choiceValue.startsWith('market:')) {
    const answer = answerHealthMarketTopic(choiceValue.slice(7), ctx.locale)
    if (answer) return marketResponse(answer, ctx.locale, state)
    return {
      state: { ...state, phase: 'hub_market' },
      response: buildTurnForPhase('hub_market', ctx, draft, undefined, state),
    }
  }

  if (choiceValue.startsWith('benefits:')) {
    const scenarioId = choiceValue.slice(9)
    const raw = processBenefitsScenario(scenarioId, ctx.locale)
    const response = enrichBenefitsChatResponse(raw, scenarioId, ctx.locale)
    return { state: { ...state, phase: 'hub_insurance' }, response }
  }

  if (choiceValue === 'goto:0') {
    return goToJourneyStep(0, state, ctx)
  }
  if (choiceValue === 'goto:1' || choiceValue === 'goto:2' || choiceValue === 'goto:3') {
    return goToJourneyStep(1, state, ctx)
  }
  if (choiceValue === 'start') {
    return goToJourneyStep(0, state, ctx)
  }

  if (choiceValue === 'symptom:back:who') {
    next.phase = 'symptoms_who'
    return {
      state: next,
      response: buildTurnForPhase('symptoms_who', ctx, next.draft, undefined, next),
      navigateTo: '/symptom-checker',
    }
  }
  if (choiceValue === 'symptom:back:category') {
    next.phase = 'symptoms_category'
    return {
      state: next,
      response: buildTurnForPhase('symptoms_category', ctx, next.draft, undefined, next),
      navigateTo: '/symptom-checker',
    }
  }
  if (choiceValue === 'symptom:back:severity') {
    next.phase = 'symptoms_severity'
    return {
      state: next,
      response: buildTurnForPhase('symptoms_severity', ctx, next.draft, undefined, next),
      navigateTo: '/symptom-checker',
    }
  }

  if (choiceValue === 'path:appointments' || choiceValue === 'book:start') {
    return goToJourneyStep(1, { ...state, recommendationSeen: true, journeyBranch: 'appointments' }, ctx)
  }

  if (choiceValue === 'path:care_team' || choiceValue === 'nav:care-team') {
    const next: FlowState = { ...state, phase: 'orientation', journeyBranch: 'care_team' }
    return {
      state: next,
      response: buildTurnForPhase('orientation', ctx, next.draft, undefined, next),
      navigateTo: '/care-team',
    }
  }

  if (choiceValue === 'orientation:video' || choiceValue === 'orientation:nurse') {
    const mode = choiceValue === 'orientation:video' ? 'video' : 'nurse'
    next.phase = 'orientation_active'
    next.orientationMode = mode
    next.orientationDone = true
    next.journeyBranch = 'care_team'
    return {
      state: next,
      response: buildTurnForPhase('orientation_active', ctx, next.draft, undefined, next),
      navigateTo: '/care-team',
    }
  }

  if (choiceValue === 'orientation:skip' || choiceValue === 'orientation:continue') {
    return ctx.triage ? goToJourneyStep(1, next, ctx) : goToJourneyStep(0, next, ctx)
  }

  if (choiceValue === 'orientation:escalate') {
    return {
      state: next,
      response: withSafety({
        content: t(ctx.locale, 'conversational.emergency'),
        actions: [
          choice('15 (SAMU)', 'tel:15', true),
          choice('112', 'tel:112'),
          choice(t(ctx.locale, 'conversational.flow.orientationContinue'), 'orientation:continue'),
        ],
        escalated: true,
      }),
    }
  }

  if (choiceValue === 'quickclaim:start') {
    next.phase = 'post_care'
    next.quickClaimStatus = 'uploading'
    next.quickClaimId = `CLM-${Date.now()}`
    return {
      state: next,
      response: buildTurnForPhase('post_care', ctx, next.draft, undefined, next),
      navigateTo: '/claims',
    }
  }

  if (choiceValue.startsWith('nav:')) {
    const pathMap: Record<string, string> = {
      'nav:appointments': '/appointments',
      'nav:map': '/providers/search',
      'nav:claims': '/claims',
      'nav:prevention': '/digital-health/program',
      'nav:teleconsult': '/teleconsult',
      'nav:followup': '/follow-up',
      'nav:coverage': '/coverage',
      'nav:topup': '/top-up',
      'nav:book-direct': '/appointments/book',
    }
    const path = pathMap[choiceValue] ?? '/'
    if (choiceValue === 'nav:map') {
      next.phase = 'booking_provider'
    }
    return {
      state: next,
      response: buildTurnForPhase(next.phase, ctx, next.draft, undefined, next),
      navigateTo: path,
    }
  }

  if (choiceValue.startsWith('tel:')) {
    return {
      state: next,
      response: withSafety({
        content: t(ctx.locale, 'conversational.emergency'),
        actions: [],
        escalated: true,
      }),
    }
  }

  if (phase === 'symptoms_who' && choiceValue.startsWith('who:')) {
    next.draft = { ...draft, subject: choiceValue === 'who:child' ? 'child' : 'self' }
    next.phase = 'symptoms_category'
    return {
      state: next,
      response: buildTurnForPhase(next.phase, ctx, next.draft, undefined, next),
      navigateTo: '/symptom-checker',
    }
  }

  if (phase === 'symptoms_category' && choiceValue.startsWith('category:')) {
    next.draft = { ...draft, categoryId: choiceValue.slice(9) }
    next.phase = 'symptoms_severity'
    return {
      state: next,
      response: buildTurnForPhase(next.phase, ctx, next.draft, undefined, next),
      navigateTo: '/symptom-checker',
    }
  }

  if (phase === 'symptoms_severity' && choiceValue.startsWith('severity:')) {
    next.draft = {
      ...draft,
      severity: choiceValue.slice(9) as SymptomInput['severity'],
      duration: 'lt48h',
    }
    next.phase = 'symptoms_redflags'
    return {
      state: next,
      response: buildTurnForPhase(next.phase, ctx, next.draft, undefined, next),
      navigateTo: '/symptom-checker',
    }
  }

  if (phase === 'symptoms_redflags' && choiceValue.startsWith('redflags:')) {
    next.draft = { ...draft, redFlags: choiceValue === 'redflags:yes' }
    if (choiceValue === 'redflags:yes') {
      return {
        state: { ...next, phase: 'orientation', journeyBranch: 'care_team' },
        response: withSafety({
          content: t(ctx.locale, 'conversational.flow.redflagEscalate'),
          actions: [
            choice('15 (SAMU)', 'tel:15', true),
            choice('112', 'tel:112'),
            choice(t(ctx.locale, 'journey.pathCareTeam'), 'path:care_team'),
            choice(t(ctx.locale, 'conversational.flow.redflagsNo'), 'redflags:no'),
          ],
          escalated: true,
        }),
        navigateTo: '/care-team',
      }
    }
    const done = completeSymptoms(next.draft, ctx.locale)
    triage = done.triage
    next.phase = 'recommendation'
    next.recommendationSeen = true
    const recCtx = { ...ctx, triage, hasCompletedTriage: true }
    return {
      state: next,
      response: buildTurnForPhase('recommendation', recCtx, next.draft, undefined, next),
      triage,
      navigateTo: '/appointments/book',
    }
  }

  if (phase === 'recommendation' && choiceValue === 'book:start') {
    return goToJourneyStep(1, { ...next, recommendationSeen: true, journeyBranch: 'appointments' }, ctx)
  }

  if (phase === 'booking_provider' && choiceValue.startsWith('provider:')) {
    const parts = choiceValue.slice(9).split(':')
    const providerId = parts[0]
    const provider = getProviderById(providerId)
    const slot =
      provider?.slots.find((s) => s.slotId === parts[1]) ??
      provider?.slots.find((s) => s.slotId === state.pendingSlotId) ??
      provider?.slots[0]
    next.pendingProviderId = providerId
    next.pendingSlotId = slot?.slotId
    next.phase = 'booking_confirm'
    return {
      state: next,
      response: buildTurnForPhase(next.phase, ctx, next.draft, {
        providerId,
        slotId: slot?.slotId,
      }, next),
      navigateTo: '/appointments/book',
    }
  }

  if (phase === 'booking_confirm') {
    if (choiceValue === 'book:back') {
      next.phase = 'booking_provider'
      next.pendingProviderId = undefined
      next.pendingSlotId = undefined
      return {
        state: next,
        response: buildTurnForPhase(next.phase, ctx, next.draft, undefined, next),
        navigateTo: '/providers/search',
      }
    }
    if (choiceValue === 'book:confirm' && state.pendingProviderId && state.pendingSlotId) {
      const provider = getProviderById(state.pendingProviderId)
      const slot = provider?.slots.find((s) => s.slotId === state.pendingSlotId)
      if (provider && slot) {
        appointment = {
          appointmentId: `APT-${Date.now()}`,
          providerId: provider.providerId,
          providerName: provider.name,
          specialtyId: slot.specialtyId,
          channel: slot.channel as BookedAppointment['channel'],
          date: slot.date,
          time: slot.time,
          status: 'confirmed',
        }
        next.phase = 'post_care'
        next.quickClaimStatus = 'idle'
        return {
          state: next,
          response: withSafety({
            content: t(ctx.locale, 'conversational.flow.booked', {
              provider: provider.name,
              date: slot.date,
              time: slot.time,
            }),
            actions: [
              choice(t(ctx.locale, 'conversational.flow.quickClaim'), 'quickclaim:start', true),
              choice(t(ctx.locale, 'conversational.hub.navFollowUp'), 'nav:followup'),
              choice(t(ctx.locale, 'conversational.actionAppts'), 'nav:appointments'),
            ],
            widgets: [
              safetyWidget(),
              {
                type: 'quick_claim',
                title: t(ctx.locale, 'quickClaim.title'),
                status: 'idle',
              },
            ],
          }),
          appointment,
          navigateTo: '/appointments',
        }
      }
    }
  }

  return { state, response: buildTurnForPhase(phase, ctx, draft, undefined, state) }
}

/** Insurance free text → benefits engine (category 2) */
function insuranceTextResult(
  state: FlowState,
  text: string,
  ctx: ChatSessionContext
): FlowAdvanceResult | null {
  const benefits = processBenefitsMessage(text, ctx.locale)
  if (!benefits.handled) return null
  if (benefits.response.scenarioId) {
    return {
      state: { ...state, phase: 'hub_insurance' },
      response: enrichBenefitsChatResponse(
        benefits.response,
        benefits.response.scenarioId,
        ctx.locale
      ),
    }
  }
  return {
    state: { ...state, phase: 'hub_insurance' },
    response: enrichBenefitsChatResponse(
      withFlowActions(benefits.response),
      'general',
      ctx.locale
    ),
  }
}

/** Navigation free text → steer to the right journey action (category 1) */
function navigationTextResult(
  state: FlowState,
  lower: string,
  ctx: ChatSessionContext
): FlowAdvanceResult {
  // 24h teleconsult — immediate access product
  if (/teleconsult|téléconsult|テレコンサル|24h|24 h|right now|tout de suite|maintenant|今すぐ/.test(lower)) {
    return advanceFlowWithChoice(state, 'nav:teleconsult', ctx)
  }

  // Follow-up / authorization
  if (/follow-up|follow up|suivi|フォローアップ|authorization|autorisation|事前承認|pre-auth|preauth|accord préalable/.test(lower)) {
    return advanceFlowWithChoice(state, 'nav:followup', ctx)
  }

  if (/map|carte|地図|find care|trouver|探す/.test(lower)) {
    return advanceFlowWithChoice(state, 'nav:map', ctx)
  }

  if (/cancel|annuler|キャンセル|my appointments|mes rendez-vous|予約一覧|予約の確認/.test(lower)) {
    return advanceFlowWithChoice(state, 'nav:appointments', ctx)
  }

  if (/care team|nurse|infirm|équipe|チーム|相談/.test(lower)) {
    if (!ctx.triage) return gateSymptomsFirst(ctx)
    return advanceFlowWithChoice(state, 'nav:care-team', ctx)
  }

  if (/symptom|symptôme|symptome|feel|pain|mal\b|痛|check/.test(lower)) {
    return goToJourneyStep(0, { ...state, draft: state.draft }, ctx)
  }

  if (/book|appointment|rendez-vous|rdv|予約|doctor|médecin|specialist|spécialiste|専門医/.test(lower)) {
    if (!ctx.triage) return gateSymptomsFirst(ctx)
    return goToJourneyStep(1, { ...state, recommendationSeen: true }, ctx)
  }

  // Generic navigation ask — show the navigation submenu
  const next: FlowState = { ...state, phase: 'hub_navigation' }
  return {
    state: next,
    response: buildTurnForPhase('hub_navigation', ctx, next.draft, undefined, next),
  }
}

export function advanceFlowWithText(
  state: FlowState,
  text: string,
  ctx: ChatSessionContext
): FlowAdvanceResult {
  const ancillary = matchAncillaryTopic(text, ctx)
  if (ancillary?.escalated) {
    return { state, response: ancillary }
  }

  const lower = text.toLowerCase()

  // Mid symptom-flow yes/no style answers stay in the wizard
  if (state.phase === 'recommendation' && /^(yes|ok|oui|はい|book|予約)/.test(lower)) {
    return advanceFlowWithChoice(
      { ...state, recommendationSeen: true },
      'book:start',
      ctx
    )
  }

  // Category context stickiness: free text while inside a category submenu
  if (state.phase === 'hub_insurance') {
    const insurance = insuranceTextResult(state, text, ctx)
    if (insurance) return insurance
  }
  if (state.phase === 'hub_market') {
    const market = matchHealthMarketQuestion(text, ctx.locale)
    if (market) return marketResponse(market, ctx.locale, state)
  }

  // Three-category classification (Sanitas: app steering-first, chat covers all)
  const category = classifyAssistantIntent(text)

  if (category === 'market') {
    const market = matchHealthMarketQuestion(text, ctx.locale)
    if (market) return marketResponse(market, ctx.locale, state)
    const next: FlowState = { ...state, phase: 'hub_market' }
    return {
      state: next,
      response: buildTurnForPhase('hub_market', ctx, next.draft, undefined, next),
    }
  }

  if (category === 'insurance') {
    const insurance = insuranceTextResult(state, text, ctx)
    if (insurance) return insurance
    const next: FlowState = { ...state, phase: 'hub_insurance' }
    return {
      state: next,
      response: buildTurnForPhase('hub_insurance', ctx, next.draft, undefined, next),
    }
  }

  if (category === 'navigation') {
    return navigationTextResult(state, lower, ctx)
  }

  // Unclassified: scenario FAQ → benefits → market → top-level hub
  if (ancillary) {
    return { state, response: ancillary }
  }
  const insurance = insuranceTextResult(state, text, ctx)
  if (insurance) return insurance
  const market = matchHealthMarketQuestion(text, ctx.locale)
  if (market) return marketResponse(market, ctx.locale, state)

  const next: FlowState = { ...state, phase: 'assistant_hub' }
  return {
    state: next,
    response: buildTurnForPhase('assistant_hub', ctx, next.draft, undefined, next),
  }
}

export function flowPhaseToJourneyStep(phase: CareFlowPhase): JourneyStep {
  if (
    phase.startsWith('symptoms') ||
    phase.startsWith('hub_') ||
    phase === 'welcome' ||
    phase === 'assistant_hub'
  ) {
    return 0
  }
  return 1
}

export function canAccessJourneyStep(
  step: JourneyStep,
  ctx: ChatSessionContext,
  _state: FlowState
): boolean {
  if (step === 0) return true
  return !!ctx.triage
}

export function journeyStepStatus(
  step: JourneyStep,
  phase: CareFlowPhase,
  ctx: ChatSessionContext,
  state: FlowState,
  pathStep?: JourneyStep | null
): 'done' | 'current' | 'locked' | 'available' {
  const current = pathStep ?? flowPhaseToJourneyStep(phase)
  if (step === current) return 'current'
  if (step < current) return 'done'
  if (step === 0 && ctx.triage) return 'done'
  if (step === 1 && (state.phase === 'complete' || state.phase === 'post_care')) return 'done'
  if (!canAccessJourneyStep(step, ctx, state)) return 'locked'
  return 'available'
}

/** Simulate quick claim progressing after photo upload */
export function advanceQuickClaim(state: FlowState, ctx: ChatSessionContext): FlowAdvanceResult {
  const order: FlowState['quickClaimStatus'][] = ['uploading', 'submitted', 'processing', 'paid']
  const idx = order.indexOf(state.quickClaimStatus ?? 'idle')
  if (idx < 0 || idx >= order.length - 1) {
    return { state, response: buildTurnForPhase('post_care', ctx, state.draft, undefined, state) }
  }
  const nextStatus = order[idx + 1]
  const next: FlowState = {
    ...state,
    phase: 'post_care',
    quickClaimStatus: nextStatus,
  }
  return {
    state: next,
    response: buildTurnForPhase('post_care', ctx, next.draft, undefined, next),
  }
}

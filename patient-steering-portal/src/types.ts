export type ChatActionKind = 'prompt' | 'navigate' | 'journey' | 'choice'

export interface ChatAction {
  label: string
  kind: ChatActionKind
  prompt?: string
  path?: string
  journey?: 'symptoms' | 'recommendation' | 'book' | 'appointments' | 'services' | 'claims' | 'coverage'
  /** Guided flow selection (symptom / booking steps) */
  choiceValue?: string
  primary?: boolean
}

export type CareFlowPhase =
  | 'welcome'
  | 'assistant_hub'
  | 'hub_navigation'
  | 'hub_insurance'
  | 'hub_market'
  | 'orientation'
  | 'orientation_active'
  | 'symptoms_who'
  | 'symptoms_category'
  | 'symptoms_severity'
  | 'symptoms_redflags'
  | 'recommendation'
  | 'booking_provider'
  | 'booking_confirm'
  | 'complete'
  | 'post_care'

export interface SuggestedAction {
  label: string
  prompt: string
}

export interface ChatResponse {
  content: string
  citations?: string[]
  suggestedActions?: SuggestedAction[]
  actions?: ChatAction[]
  escalated?: boolean
  widgets?: ChatWidget[]
  scenarioId?: string
  navigateTo?: string
}

export interface ChatScenario {
  id: string
  category: string
  label: string
  question: string
  widgetType: ChatWidgetType
  faqId?: string | null
}

export type BenefitsChatWidgetType =
  | 'coverage_highlight'
  | 'coverage_limits'
  | 'process_steps'
  | 'workflow_timeline'
  | 'claims_board'
  | 'usage_meter'
  | 'allowance_tracker'
  | 'service_access'
  | 'dependent_benefit'
  | 'benefit_tiles'
  | 'comparison_split'
  | 'checklist_alert'
  | 'plan_summary'
  | 'recommendation_cards'
  | 'topup_teaser'

export type ChatWidgetType =
  | 'journey_steps'
  | 'journey_actions'
  | 'triage_summary'
  | 'provider_cards'
  | 'appointment_slots'
  | 'care_tip'
  | 'conversation_status'
  | 'medical_safety'
  | 'quick_claim'
  | 'orientation_status'
  | BenefitsChatWidgetType

export interface ChatWidgetBase {
  title?: string
  subtitle?: string
}

export interface JourneyStepsWidget extends ChatWidgetBase {
  type: 'journey_steps'
  steps: { num: number; title: string; detail: string; status?: 'done' | 'current' | 'upcoming' }[]
}

export interface JourneyActionsWidget extends ChatWidgetBase {
  type: 'journey_actions'
  actions: ChatAction[]
}

export interface ConversationStatusWidget extends ChatWidgetBase {
  type: 'conversation_status'
  phase: 'idle' | 'symptoms' | 'recommendation' | 'booking' | 'complete'
  lines: string[]
}

export interface TriageSummaryWidget extends ChatWidgetBase {
  type: 'triage_summary'
  urgency: string
  specialty: string
  channels: string[]
}

export interface ProviderCardsWidget extends ChatWidgetBase {
  type: 'provider_cards'
  providers: {
    name: string
    badge: string
    distance: string
    specialties: string
    online: boolean
  }[]
}

export interface AppointmentSlotsWidget extends ChatWidgetBase {
  type: 'appointment_slots'
  slots: { date: string; time: string; provider: string; channel: string }[]
}

export interface CareTipWidget extends ChatWidgetBase {
  type: 'care_tip'
  tips: string[]
}

export interface MedicalSafetyWidget extends ChatWidgetBase {
  type: 'medical_safety'
}

export interface OrientationStatusWidget extends ChatWidgetBase {
  type: 'orientation_status'
  mode: 'video' | 'nurse'
  status: 'connecting' | 'connected'
}

export interface QuickClaimWidget extends ChatWidgetBase {
  type: 'quick_claim'
  claimId?: string
  status: 'idle' | 'uploading' | 'submitted' | 'processing' | 'paid'
}

export interface CoverageHighlightWidget extends ChatWidgetBase {
  type: 'coverage_highlight'
  planName: string
  highlight: string
  limit: string
  unit: string
  covered: boolean
  details: string[]
  compareNote?: string
}

export interface CoverageLimitsWidget extends ChatWidgetBase {
  type: 'coverage_limits'
  limits: { label: string; value: string; percent: number; color: string }[]
  exclusions: string[]
}

export interface ProcessStepsWidget extends ChatWidgetBase {
  type: 'process_steps'
  steps: { num: number; title: string; detail: string }[]
  deadline?: string
}

export interface WorkflowTimelineWidget extends ChatWidgetBase {
  type: 'workflow_timeline'
  steps: { step: number; title: string; detail: string; icon: string }[]
  processingDays: string
}

export interface ClaimsBoardWidget extends ChatWidgetBase {
  type: 'claims_board'
  claims: {
    id: string
    type: string
    status: string
    date: string
    amount?: string
    action?: string
  }[]
}

export interface UsageMeterWidget extends ChatWidgetBase {
  type: 'usage_meter'
  label: string
  used: number
  limit: number
  unit: string
  copay: string
  networkNote: string
}

export interface AllowanceTrackerWidget extends ChatWidgetBase {
  type: 'allowance_tracker'
  allowance: string
  frequency: string
  lastClaim: string
  nextEligible: string
  progress: number
  items: { label: string; value: string }[]
}

export interface ServiceAccessWidget extends ChatWidgetBase {
  type: 'service_access'
  serviceName: string
  availability: string
  copay: string
  accessPaths: string[]
  emergencyNote: string
}

export interface DependentBenefitWidget extends ChatWidgetBase {
  type: 'dependent_benefit'
  dependents: { name: string; age: string; covered: boolean; limit: string }[]
  coverageRate: string
  requirements: string[]
}

export interface BenefitTilesWidget extends ChatWidgetBase {
  type: 'benefit_tiles'
  tiles: { icon: string; title: string; value: string; enrolled: boolean }[]
}

export interface ComparisonSplitWidget extends ChatWidgetBase {
  type: 'comparison_split'
  left: { title: string; steps: string[]; badge: string }
  right: { title: string; steps: string[]; badge: string }
}

export interface ChecklistAlertWidget extends ChatWidgetBase {
  type: 'checklist_alert'
  required: { title: string; items: string[] }
  notRequired: { title: string; items: string[] }
  contact: string
  penalty?: string
}

export interface PlanSummaryWidget extends ChatWidgetBase {
  type: 'plan_summary'
  memberName: string
  primaryPlan: string
  status: string
  contractId: string
  effectiveDate: string
  renewalDate: string
  addons: string[]
  dependents: string[]
  premiumSplit: string
}

export interface RecommendationCardsWidget extends ChatWidgetBase {
  type: 'recommendation_cards'
  items: { name: string; reason: string; access: string; priority: 'high' | 'medium' }[]
}

export interface TopUpTeaserWidget extends ChatWidgetBase {
  type: 'topup_teaser'
  enrolled: { name: string; cost: string }[]
  available: { name: string; cost: string; highlight: string }[]
}

export type ChatWidget =
  | JourneyStepsWidget
  | JourneyActionsWidget
  | TriageSummaryWidget
  | ProviderCardsWidget
  | AppointmentSlotsWidget
  | CareTipWidget
  | ConversationStatusWidget
  | MedicalSafetyWidget
  | OrientationStatusWidget
  | QuickClaimWidget
  | CoverageHighlightWidget
  | CoverageLimitsWidget
  | ProcessStepsWidget
  | WorkflowTimelineWidget
  | ClaimsBoardWidget
  | UsageMeterWidget
  | AllowanceTrackerWidget
  | ServiceAccessWidget
  | DependentBenefitWidget
  | BenefitTilesWidget
  | ComparisonSplitWidget
  | ChecklistAlertWidget
  | PlanSummaryWidget
  | RecommendationCardsWidget
  | TopUpTeaserWidget

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  citations?: string[]
  suggestedActions?: SuggestedAction[]
  actions?: ChatAction[]
  escalated?: boolean
  widgets?: ChatWidget[]
  timestamp: Date
  /** Route context when message was created */
  route?: string
}

export type SymptomSubject = 'self' | 'child'
export type SymptomSeverity = 'mild' | 'moderate' | 'severe'
export type SymptomDuration = 'lt24h' | 'lt48h' | 'gt3d'

export interface SymptomInput {
  subject: SymptomSubject
  categoryId: string
  duration: SymptomDuration
  severity: SymptomSeverity
  redFlags: boolean
}

export interface TriageResult {
  outcomeId: string
  urgency: 'routine' | 'prompt' | 'urgent'
  urgencyLabel: string
  specialtyId: string
  specialtyLabel: string
  recommendedChannels: ('f2f' | 'video' | 'phone')[]
  summary: string
  input: SymptomInput
  evaluatedAt: string
}

export type BookingIntent = 'online' | 'network_phone'
export type BookingChannel = 'f2f' | 'video' | 'phone'
export type BookingTiming = 'asap' | 'specific'

export interface BookingDraft {
  intent: BookingIntent
  specialtyId: string
  channel: BookingChannel
  timing: BookingTiming
  /** Specialty from symptom checker — used to show “modified” state */
  suggestedSpecialtyId?: string
  specialtyModified?: boolean
  preferredDate?: string
  providerId?: string
  slotId?: string
}

export interface BookedAppointment {
  appointmentId: string
  providerId: string
  providerName: string
  specialtyId: string
  channel: BookingChannel
  date: string
  time: string
  status: 'confirmed' | 'completed' | 'cancelled'
  /** '24h immediate teleconsult' sessions are flagged to keep the two products distinct */
  product?: 'teleconsult24' | 'appointment'
  /** Set when the member moved the appointment (Sanitas parity: self-service reschedule) */
  rescheduledFrom?: { date: string; time: string }
}

/* —— Post-visit follow-up & authorization (Sanitas virtuous cycle) —— */

export type AuthorizationStatus = 'required' | 'requested' | 'approved'

export interface AppointmentFollowUpState {
  appointmentId: string
  /** Pre-visit authorization journey (only for specialties that need it) */
  authorizationStatus?: AuthorizationStatus
  authorizationRequestedAt?: string
  /** Post-visit checklist done flags */
  claimStarted?: boolean
  followUpBooked?: boolean
  dismissed?: boolean
}

export type FollowUpItemKind = 'authorization' | 'reminder' | 'post_visit'

export interface FollowUpItem {
  id: string
  kind: FollowUpItemKind
  appointmentId: string
  appointment: BookedAppointment
  /** Authorization metadata when kind === 'authorization' */
  authorization?: {
    status: AuthorizationStatus
    leadTimeBusinessDays: number
    penaltyIfMissing: string
  }
}

/* —— 24h immediate teleconsultation (separate product) —— */

export type TeleconsultService = 'gp' | 'nurse' | 'pediatrics'
export type TeleconsultChannel = 'video' | 'phone'

export interface TeleconsultSession {
  sessionId: string
  service: TeleconsultService
  channel: TeleconsultChannel
  status: 'connecting' | 'in_call' | 'completed'
  startedAt: string
}

export interface Provider {
  providerId: string
  name: string
  brand: string
  promoted: boolean
  tier: string
  specialties: string[]
  channels: string[]
  address: string
  distanceKm: number
  lat?: number
  lng?: number
  /** Estimated % of visit fee reimbursed under demo plan (Alan Map style) */
  reimbursementPct?: number
  rating: number
  onlineBooking: boolean
  phone: string
  slots: ProviderSlot[]
}

export type OrientationMode = 'video' | 'nurse' | 'skip'

export interface QuickClaimState {
  claimId: string
  status: 'uploading' | 'submitted' | 'processing' | 'paid'
  submittedAt: string
  amountClaimed: number
  amountReimbursed?: number
}

export interface ProviderSlot {
  slotId: string
  date: string
  time: string
  channel: string
  specialtyId: string
}

/* —— Benefits / member record (Project 6 parity) —— */

export interface Employee {
  employeeId: string
  firstName: string
  lastName: string
  email: string
  company: string
  department: string
  workLocation: string
  hireDate?: string
  country?: string
  mutuelleCardNumber?: string
  socialSecurityNumberMasked?: string
  contracts: Contract[]
  recentClaims?: RecentClaim[]
  utilizationProfile?: UtilizationProfile
  voluntaryBenefits?: VoluntaryBenefits
}

export interface Contract {
  contractId: string
  productId: string
  productName: string
  status: string
  effectiveDate: string
  renewalDate: string
  coverageStart?: string
  premiumSplit?: {
    employerPercent: number
    employeePercent: number
  }
  dependents?: Dependent[]
}

export interface Dependent {
  dependentId: string
  firstName: string
  lastName: string
  relationship: string
  dateOfBirth?: string
  status: string
}

export interface RecentClaim {
  claimId: string
  type: string
  status: string
  submittedDate: string
  amountClaimed: number
  amountReimbursed?: number
  currency: string
}

export interface UtilizationProfile {
  lastWellnessScreening: string | null
  telemedicineUsed: boolean
  mentalHealthSessionsUsed?: number
  mentalHealthSessionsLimit?: number
  gymSubsidyUsedThisMonth?: boolean
}

export interface VoluntaryBenefitEnrollment {
  optionId: string
  name: string
  status: string
  enrolledDate: string
  monthlyPremiumEmployee: number
}

export interface VoluntaryBenefits {
  programId: string
  enrolledOptions: VoluntaryBenefitEnrollment[]
}

export interface TopUpFlexiOption {
  optionId: string
  name: string
  category: string
  description: string
  coverageHighlight: string
  monthlyPremiumEmployee: number
  employerSubsidyPercent: number
  eligibleAudience: string[]
  compatibleBasePlans: string[]
  waitingPeriodDays: number
  popular?: boolean
  underwritingRequired?: boolean
  recommendedForPlans?: string[]
  features: string[]
}

export interface Service {
  serviceId: string
  name: string
  category: string
  description: string
  accessMethod: string
  copay?: string
}

export interface FAQ {
  id: string
  intent: string
  category: string
  question: string
  answer: string
  source: string
}

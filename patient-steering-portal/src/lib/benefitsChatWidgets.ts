import scenariosData from '../../../reference-data/faq/chat-scenarios.json'
import faqData from '../../../reference-data/faq/employee-faq.json'
import faqLookup from '../data/faq-lookup.json'
import type { ChatScenario, ChatWidget } from '../types'
import type { Locale } from './i18n/types'
import {
  employee,
  getPrimaryContract,
  getWellnessContract,
  getClaimsForEmployee,
  getServiceRecommendations,
  getEnrolledVoluntaryBenefits,
  getEligibleTopUpOptions,
} from './benefitsData'

export const BENEFITS_CHAT_SCENARIOS = scenariosData.scenarios as ChatScenario[]
/** @deprecated Use BENEFITS_CHAT_SCENARIOS */
export const CHAT_SCENARIOS = BENEFITS_CHAT_SCENARIOS

export function getScenarioById(id: string): ChatScenario | undefined {
  return BENEFITS_CHAT_SCENARIOS.find((s) => s.id === id)
}

export function getScenarioByQuestion(question: string): ChatScenario | undefined {
  const normalized = question.trim().toLowerCase()
  return BENEFITS_CHAT_SCENARIOS.find((s) => s.question.toLowerCase() === normalized)
}

export function getFaqAnswer(faqId: string): string | null {
  const fromLookup = faqLookup[faqId as keyof typeof faqLookup]
  if (fromLookup?.answer) return fromLookup.answer
  const faq = faqData.faqs.find((f) => f.id === faqId)
  return faq?.answer ?? null
}

export function getFaqSource(faqId: string): string | null {
  const fromLookup = faqLookup[faqId as keyof typeof faqLookup]
  if (fromLookup?.source) return fromLookup.source
  const faq = faqData.faqs.find((f) => f.id === faqId)
  return faq?.source ?? null
}

function statusColor(status: string): string {
  const map: Record<string, string> = {
    Approved: 'success',
    Paid: 'success',
    'In Review': 'info',
    Submitted: 'info',
    'Pending Documents': 'warning',
  }
  return map[status] ?? 'neutral'
}

export function buildWidgetsForScenario(scenarioId: string, locale: Locale = 'en'): ChatWidget[] {
  const scenario = getScenarioById(scenarioId)
  if (!scenario) return []

  const primary = getPrimaryContract()
  const wellness = getWellnessContract()
  const profile = employee.utilizationProfile

  switch (scenario.widgetType) {
    case 'coverage_highlight':
      return [
        {
          type: 'coverage_highlight',
          title: 'Private Hospital Room',
          planName: primary.productName,
          highlight: primary.productId === 'FR-EHP-002' ? '450' : '0',
          limit: primary.productId === 'FR-EHP-002' ? '€450' : 'Not covered',
          unit: '/day',
          covered: primary.productId === 'FR-EHP-002',
          details: [
            'After Assurance Maladie (CPAM) deduction',
            'Subject to medical necessity review',
            'Semi-private room covered at 100% BRSS on all plans',
          ],
          compareNote:
            primary.productId === 'FR-EHP-002'
              ? 'Your Global Health Plus plan includes private room upgrade.'
              : 'Upgrade to Global Health Plus for private room coverage.',
        },
      ]

    case 'coverage_limits':
      return [
        {
          type: 'coverage_limits',
          title: 'International Emergency Coverage',
          subtitle: primary.productName,
          limits: [
            { label: 'Emergency medical', value: '€50,000', percent: 100, color: 'teal' },
            { label: 'Trip duration', value: '90 days max', percent: 75, color: 'navy' },
            { label: 'Claim window', value: '60 days after return', percent: 60, color: 'coral' },
          ],
          exclusions: [
            'Planned treatment abroad',
            'Medical tourism',
            'Non-emergency dental (except pain relief)',
          ],
        },
      ]

    case 'process_steps':
      return [
        {
          type: 'process_steps',
          title: 'Add a Dependent',
          deadline: 'Within 30 days of qualifying event',
          steps: [
            { num: 1, title: 'Qualifying event', detail: 'Marriage, birth, adoption, or open enrollment' },
            { num: 2, title: 'Portal > My Coverage', detail: 'Select "Add Dependent" and enter details' },
            { num: 3, title: 'Upload proof', detail: 'Marriage certificate, birth certificate, or PACS proof' },
            { num: 4, title: 'Payroll update', detail: 'Premium adjustment on next pay cycle' },
          ],
        },
      ]

    case 'workflow_timeline':
      return [
        {
          type: 'workflow_timeline',
          title: 'Claim Submission Workflow',
          processingDays: '10–12 business days average',
          steps: [
            { step: 1, title: 'Receive care', detail: 'Visit provider & pay if non-network', icon: '🏥' },
            { step: 2, title: 'Get CPAM décompte', detail: 'Download from ameli.fr', icon: '📄' },
            { step: 3, title: 'Gather documents', detail: 'Facture, ordonnance, décompte', icon: '📎' },
            { step: 4, title: 'Portal > New Claim', detail: 'Select type & upload files', icon: '✓' },
          ],
        },
      ]

    case 'claims_board': {
      const claims = getClaimsForEmployee()
      return [
        {
          type: 'claims_board',
          title: 'Your Recent Claims',
          claims: claims.map((c) => ({
            id: c.claimId,
            type: c.type,
            status: c.status,
            date: c.submittedDate,
            amount:
              c.amountMutuelleReimbursed != null
                ? `€${c.amountMutuelleReimbursed} reimbursed`
                : undefined,
            action:
              'pendingDocuments' in c && c.pendingDocuments
                ? (c.pendingDocuments as string[])[0]
                : undefined,
          })),
        },
      ]
    }

    case 'usage_meter':
      return [
        {
          type: 'usage_meter',
          title: 'Mental Health Sessions',
          label: 'Network psychologist sessions',
          used: profile?.mentalHealthSessionsUsed ?? 0,
          limit: profile?.mentalHealthSessionsLimit ?? 12,
          unit: 'sessions / year',
          copay: '€0 with network provider',
          networkNote: 'Non-network: 50% up to €60/session, max 6 sessions',
        },
      ]

    case 'allowance_tracker':
      return [
        {
          type: 'allowance_tracker',
          title: 'Optical Allowance',
          allowance: primary.productId === 'FR-EHP-002' ? '€350' : '€200',
          frequency: 'Every 24 months',
          lastClaim: '2026-02-10 (Optical claim approved)',
          nextEligible: '2028-02-10',
          progress: 8,
          items: [
            { label: 'Frames', value: primary.productId === 'FR-EHP-002' ? '€350 allowance' : '€200 allowance' },
            { label: 'Lenses', value: '100% BRSS + progressive upgrade' },
            { label: 'Trigger', value: 'Rx change > 0.25D or 24-month renewal' },
          ],
        },
      ]

    case 'service_access':
      return [
        {
          type: 'service_access',
          title: '24/7 GP Telemedicine',
          serviceName: 'Teleconsultation GP',
          availability: '24 hours · 7 days · French & English',
          copay: '€0 — included in your plan',
          accessPaths: [
            'Portal > Services > Telemedicine',
            'EB Solutions mobile app',
            'Direct line: +33 1 800 555 0188',
          ],
          emergencyNote: 'Not for emergencies — call 15 (SAMU) or 112',
        },
      ]

    case 'dependent_benefit': {
      const deps = primary.dependents ?? []
      const children = deps.filter((d) => d.relationship === 'Child')
      return [
        {
          type: 'dependent_benefit',
          title: 'Orthodontics — Dependents',
          coverageRate: '300% BRSS',
          dependents: children.map((d) => ({
            name: `${d.firstName} ${d.lastName}`,
            age: d.relationship === 'Child' ? 'Under 18' : '—',
            covered: primary.productId === 'FR-EHP-002',
            limit: '€2,500 / year',
          })),
          requirements: [
            'Treatment plan from orthodontist required',
            'Medical justification letter',
            'Pre-treatment devis for amounts over €500',
          ],
        },
      ]
    }

    case 'benefit_tiles':
      return [
        {
          type: 'benefit_tiles',
          title: 'Your Wellness Benefits',
          tiles: [
            {
              icon: '🏋️',
              title: 'Gym subsidy',
              value: wellness ? '€40/month' : 'Not enrolled',
              enrolled: !!wellness,
            },
            {
              icon: '🥗',
              title: 'Nutrition coaching',
              value: wellness ? '4 sessions/year' : '—',
              enrolled: !!wellness,
            },
            {
              icon: '🧘',
              title: 'Mindfulness app',
              value: wellness ? 'Premium access' : '—',
              enrolled: !!wellness,
            },
            {
              icon: '🩺',
              title: 'Wellness screening',
              value: profile?.lastWellnessScreening ? 'Completed Nov 2025' : 'Due now',
              enrolled: true,
            },
            {
              icon: '📞',
              title: 'EAP helpline',
              value: '24/7 confidential',
              enrolled: true,
            },
            {
              icon: '🪑',
              title: 'Ergonomic assessment',
              value: wellness ? '1/year included' : '—',
              enrolled: !!wellness,
            },
          ],
        },
      ]

    case 'comparison_split':
      return [
        {
          type: 'comparison_split',
          title: 'Tiers Payant Explained',
          left: {
            title: 'Network — Tiers payant',
            badge: 'Recommended',
            steps: [
              'Present mutuelle card at checkout',
              'Provider bills mutuelle directly',
              'You pay only the non-covered portion',
              'No upfront reimbursement needed',
            ],
          },
          right: {
            title: 'Non-network — Reimbursement',
            badge: 'Pay upfront',
            steps: [
              'Pay provider in full at visit',
              'Get CPAM décompte from ameli.fr',
              'Submit claim via Portal > Claims',
              'Reimbursement in 10–12 business days',
            ],
          },
        },
      ]

    case 'checklist_alert':
      return [
        {
          type: 'checklist_alert',
          title: 'Hospital Pre-authorization',
          required: {
            title: 'Pre-authorization required',
            items: [
              'Elective hospitalizations over 2 nights',
              'Scheduled surgery with overnight stay',
              'Request at least 5 business days before admission',
            ],
          },
          notRequired: {
            title: 'No pre-authorization needed',
            items: ['Emergency admissions', 'Day surgery (same-day discharge)', 'Maternity emergencies'],
          },
          contact: '+33 1 800 555 0199 · Portal > Pre-auth request',
          penalty: 'Without pre-auth, elective stay reimbursement may be reduced by 20%',
        },
      ]

    case 'plan_summary': {
      const deps = primary.dependents ?? []
      return [
        {
          type: 'plan_summary',
          title: 'Your Coverage Summary',
          memberName: `${employee.firstName} ${employee.lastName}`,
          primaryPlan: primary.productName,
          status: primary.status,
          contractId: primary.contractId,
          effectiveDate: primary.effectiveDate,
          renewalDate: primary.renewalDate,
          addons: wellness ? [wellness.productName] : [],
          dependents: deps.map((d) => `${d.firstName} ${d.lastName} (${d.relationship})`),
          premiumSplit: `Employer ${primary.premiumSplit?.employerPercent ?? 75}% · You ${primary.premiumSplit?.employeePercent ?? 25}%`,
        },
      ]
    }

    case 'recommendation_cards': {
      const recs = getServiceRecommendations(locale)
      return [
        {
          type: 'recommendation_cards',
          title: 'Recommended for You',
          items: recs.map((r, i) => ({
            name: r.name,
            reason: r.reason,
            access: r.access,
            priority: i === 0 ? 'high' : 'medium',
          })),
        },
      ]
    }

    case 'topup_teaser': {
      const enrolled = getEnrolledVoluntaryBenefits()
      const available = getEligibleTopUpOptions().slice(0, 3)
      return [
        {
          type: 'topup_teaser',
          title: 'Top-Up Flexi — Voluntary Benefits',
          enrolled: enrolled.map((e) => ({
            name: e.name,
            cost: `€${e.monthlyPremiumEmployee.toFixed(2)}/mo`,
          })),
          available: available.map((o) => ({
            name: o.name,
            cost: `€${o.monthlyPremiumEmployee.toFixed(2)}/mo`,
            highlight: o.coverageHighlight,
          })),
        },
      ]
    }

    default:
      return []
  }
}

export { statusColor }

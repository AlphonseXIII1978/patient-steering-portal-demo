import type { ChatAction, ChatWidget } from '../../types'
import { BenefitsChatWidgetRenderer } from './BenefitsChatWidgetRenderer'
import { MedicalSafetyBanner } from '../care/MedicalSafetyBanner'
import { QuickClaimCapture } from '../care/QuickClaimCapture'
import { useConversation } from '../../context/ConversationContext'

const BENEFITS_WIDGET_TYPES = new Set([
  'coverage_highlight',
  'coverage_limits',
  'process_steps',
  'workflow_timeline',
  'claims_board',
  'usage_meter',
  'allowance_tracker',
  'service_access',
  'dependent_benefit',
  'benefit_tiles',
  'comparison_split',
  'checklist_alert',
  'plan_summary',
  'recommendation_cards',
  'topup_teaser',
])

function WidgetShell({
  title,
  subtitle,
  children,
}: {
  title?: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div className="cw-widget">
      {(title || subtitle) && (
        <header className="cw-header">
          {title && <h3 className="cw-title">{title}</h3>}
          {subtitle && <p className="cw-subtitle">{subtitle}</p>}
        </header>
      )}
      {children}
    </div>
  )
}

interface ChatWidgetRendererProps {
  widget: ChatWidget
  onAction?: (action: ChatAction) => void
}

export function ChatWidgetRenderer({ widget, onAction }: ChatWidgetRendererProps) {
  const { flowState, triggerQuickClaimPhoto } = useConversation()

  if (BENEFITS_WIDGET_TYPES.has(widget.type)) {
    return <BenefitsChatWidgetRenderer widget={widget} />
  }

  switch (widget.type) {
    case 'medical_safety':
      return <MedicalSafetyBanner compact />
    case 'orientation_status':
      return (
        <WidgetShell title={widget.title}>
          <p className="cw-orientation-mode">
            {widget.mode === 'video' ? '📹' : '💬'} {widget.status}
          </p>
        </WidgetShell>
      )
    case 'quick_claim':
      return (
        <QuickClaimCapture
          status={widget.status}
          claimId={widget.claimId ?? flowState.quickClaimId}
          onCapture={triggerQuickClaimPhoto}
        />
      )
    case 'journey_steps':
      return (
        <WidgetShell title={widget.title}>
          <ol className="cw-steps">
            {widget.steps.map((s) => (
              <li
                key={s.num}
                className={
                  s.status === 'done'
                    ? 'cw-step--done'
                    : s.status === 'current'
                      ? 'cw-step--current'
                      : ''
                }
              >
                <span className="cw-step-num">{s.num}</span>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </WidgetShell>
      )
    case 'journey_actions':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-journey-actions">
            {widget.actions.map((action, i) => (
              <button
                key={`${action.label}-${i}`}
                type="button"
                className={`conversation-action-btn${action.primary ? ' conversation-action-btn--primary' : ''}`}
                onClick={() => onAction?.(action)}
              >
                {action.label}
              </button>
            ))}
          </div>
        </WidgetShell>
      )
    case 'conversation_status':
      return (
        <WidgetShell title={widget.title}>
          <ul className="cw-status-lines">
            {widget.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </WidgetShell>
      )
    case 'triage_summary':
      return (
        <WidgetShell title={widget.title}>
          <p>
            <strong>{widget.urgency}</strong> — {widget.specialty}
          </p>
          <p>{widget.channels.join(' · ')}</p>
        </WidgetShell>
      )
    case 'provider_cards':
      return (
        <WidgetShell title={widget.title}>
          <ul className="cw-provider-cards">
            {widget.providers.map((p) => (
              <li key={p.name} className="cw-provider-card">
                <span className="cw-provider-badge">{p.badge}</span>
                <strong>{p.name}</strong>
                <span>
                  {p.distance} · {p.specialties}
                </span>
                {p.online && <span className="cw-online">Online booking</span>}
              </li>
            ))}
          </ul>
        </WidgetShell>
      )
    case 'appointment_slots':
      return (
        <WidgetShell title={widget.title}>
          <ul className="cw-slots">
            {widget.slots.map((s, i) => (
              <li key={i}>
                <strong>
                  {s.date} {s.time}
                </strong>
                <span>
                  {s.provider} · {s.channel}
                </span>
              </li>
            ))}
          </ul>
        </WidgetShell>
      )
    case 'care_tip':
      return (
        <WidgetShell title={widget.title}>
          <ul className="cw-tips">
            {widget.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </WidgetShell>
      )
    default:
      return null
  }
}

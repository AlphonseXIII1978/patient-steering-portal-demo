import { Link } from 'react-router-dom'
import type { CSSProperties } from 'react'
import type { ChatWidget } from '../../types'
import { statusColor } from '../../lib/benefitsChatWidgets'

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

export function BenefitsChatWidgetRenderer({ widget }: { widget: ChatWidget }) {
  switch (widget.type) {
    case 'coverage_highlight':
      return (
        <WidgetShell title={widget.title}>
          <div className={`cw-highlight${widget.covered ? ' cw-highlight--covered' : ' cw-highlight--excluded'}`}>
            <span className="cw-plan-badge">{widget.planName}</span>
            {widget.covered ? (
              <div className="cw-highlight-amount">
                <span className="cw-highlight-value">{widget.limit}</span>
                <span className="cw-highlight-unit">{widget.unit}</span>
              </div>
            ) : (
              <div className="cw-highlight-na">Not included</div>
            )}
            <ul className="cw-detail-list">
              {widget.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            {widget.compareNote && <p className="cw-note">{widget.compareNote}</p>}
          </div>
        </WidgetShell>
      )

    case 'coverage_limits':
      return (
        <WidgetShell title={widget.title} subtitle={widget.subtitle}>
          <div className="cw-limits">
            {widget.limits.map((l) => (
              <div key={l.label} className="cw-limit-row">
                <div className="cw-limit-label">
                  <span>{l.label}</span>
                  <strong>{l.value}</strong>
                </div>
                <div className="cw-limit-bar">
                  <div
                    className={`cw-limit-fill cw-limit-fill--${l.color}`}
                    style={{ width: `${l.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {widget.exclusions.length > 0 && (
            <div className="cw-exclusions">
              <span className="cw-exclusions-label">Exclusions</span>
              <ul>
                {widget.exclusions.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          )}
        </WidgetShell>
      )

    case 'process_steps':
      return (
        <WidgetShell title={widget.title}>
          {widget.deadline && <div className="cw-deadline-badge">{widget.deadline}</div>}
          <ol className="cw-steps">
            {widget.steps.map((s) => (
              <li key={s.num} className="cw-step">
                <span className="cw-step-num">{s.num}</span>
                <div>
                  <strong>{s.title}</strong>
                  <span>{s.detail}</span>
                </div>
              </li>
            ))}
          </ol>
        </WidgetShell>
      )

    case 'workflow_timeline':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-timeline">
            {widget.steps.map((s, i) => (
              <div key={s.step} className="cw-timeline-item">
                <div className="cw-timeline-icon" aria-hidden="true">{s.icon}</div>
                <div className="cw-timeline-content">
                  <strong>{s.title}</strong>
                  <span>{s.detail}</span>
                </div>
                {i < widget.steps.length - 1 && (
                  <div className="cw-timeline-connector" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
          <p className="cw-processing-note">Avg. processing: {widget.processingDays}</p>
        </WidgetShell>
      )

    case 'claims_board':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-claims">
            {widget.claims.map((c) => (
              <div key={c.id} className={`cw-claim-card cw-claim-card--${statusColor(c.status)}`}>
                <div className="cw-claim-top">
                  <span className="cw-claim-type">{c.type}</span>
                  <span className={`cw-status cw-status--${statusColor(c.status)}`}>{c.status}</span>
                </div>
                <code className="cw-claim-id">{c.id}</code>
                <div className="cw-claim-meta">
                  <span>{c.date}</span>
                  {c.amount && <strong>{c.amount}</strong>}
                </div>
                {c.action && <div className="cw-claim-action">⚠ {c.action}</div>}
              </div>
            ))}
          </div>
        </WidgetShell>
      )

    case 'usage_meter':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-meter">
            <div
              className="cw-meter-ring"
              style={{ '--pct': `${(widget.used / widget.limit) * 100}%` } as CSSProperties}
            >
              <div className="cw-meter-inner">
                <span className="cw-meter-used">{widget.used}</span>
                <span className="cw-meter-of">of {widget.limit}</span>
              </div>
            </div>
            <div className="cw-meter-info">
              <p className="cw-meter-label">{widget.label}</p>
              <p className="cw-meter-unit">{widget.unit}</p>
              <div className="cw-meter-tags">
                <span className="cw-tag cw-tag--teal">{widget.copay}</span>
              </div>
              <p className="cw-note">{widget.networkNote}</p>
            </div>
          </div>
        </WidgetShell>
      )

    case 'allowance_tracker':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-allowance">
            <div className="cw-allowance-hero">
              <span className="cw-allowance-amount">{widget.allowance}</span>
              <span className="cw-allowance-freq">{widget.frequency}</span>
            </div>
            <div className="cw-progress-track">
              <div className="cw-progress-fill" style={{ width: `${widget.progress}%` }} />
            </div>
            <div className="cw-allowance-dates">
              <div>
                <span>Last claim</span>
                <strong>{widget.lastClaim}</strong>
              </div>
              <div>
                <span>Next eligible</span>
                <strong>{widget.nextEligible}</strong>
              </div>
            </div>
            <dl className="cw-kv-list">
              {widget.items.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </WidgetShell>
      )

    case 'service_access':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-service-card">
            <div className="cw-service-hero">
              <span className="cw-service-name">{widget.serviceName}</span>
              <span className="cw-availability-badge">{widget.availability}</span>
            </div>
            <div className="cw-service-copay">{widget.copay}</div>
            <ul className="cw-access-list">
              {widget.accessPaths.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div className="cw-emergency-note">{widget.emergencyNote}</div>
          </div>
        </WidgetShell>
      )

    case 'dependent_benefit':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-coverage-rate">{widget.coverageRate} reimbursement</div>
          <div className="cw-dep-list">
            {widget.dependents.map((d) => (
              <div key={d.name} className={`cw-dep-card${d.covered ? '' : ' cw-dep-card--excluded'}`}>
                <div className="cw-dep-name">{d.name}</div>
                <div className="cw-dep-meta">{d.age} · Limit {d.limit}</div>
                <span className={`cw-tag${d.covered ? ' cw-tag--teal' : ' cw-tag--muted'}`}>
                  {d.covered ? 'Covered' : 'Not covered'}
                </span>
              </div>
            ))}
          </div>
          <ul className="cw-req-list">
            {widget.requirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </WidgetShell>
      )

    case 'benefit_tiles':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-tiles">
            {widget.tiles.map((t) => (
              <div key={t.title} className={`cw-tile${t.enrolled ? ' cw-tile--active' : ' cw-tile--inactive'}`}>
                <span className="cw-tile-icon" aria-hidden="true">{t.icon}</span>
                <strong>{t.title}</strong>
                <span>{t.value}</span>
              </div>
            ))}
          </div>
        </WidgetShell>
      )

    case 'comparison_split':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-split">
            <div className="cw-split-col cw-split-col--left">
              <span className="cw-split-badge cw-split-badge--teal">{widget.left.badge}</span>
              <h4>{widget.left.title}</h4>
              <ol>
                {widget.left.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
            <div className="cw-split-col cw-split-col--right">
              <span className="cw-split-badge cw-split-badge--navy">{widget.right.badge}</span>
              <h4>{widget.right.title}</h4>
              <ol>
                {widget.right.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          </div>
        </WidgetShell>
      )

    case 'checklist_alert':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-checklist">
            <div className="cw-check-block cw-check-block--required">
              <h4>{widget.required.title}</h4>
              <ul>
                {widget.required.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
            <div className="cw-check-block cw-check-block--ok">
              <h4>{widget.notRequired.title}</h4>
              <ul>
                {widget.notRequired.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="cw-contact-bar">{widget.contact}</div>
          {widget.penalty && <div className="cw-penalty-note">{widget.penalty}</div>}
        </WidgetShell>
      )

    case 'plan_summary':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-plan-card">
            <div className="cw-plan-member">{widget.memberName}</div>
            <div className="cw-plan-name">{widget.primaryPlan}</div>
            <span className="cw-tag cw-tag--teal">{widget.status}</span>
            <dl className="cw-plan-dl">
              <div>
                <dt>Contract</dt>
                <dd><code>{widget.contractId}</code></dd>
              </div>
              <div>
                <dt>Effective</dt>
                <dd>{widget.effectiveDate}</dd>
              </div>
              <div>
                <dt>Renewal</dt>
                <dd>{widget.renewalDate}</dd>
              </div>
              <div>
                <dt>Premium</dt>
                <dd>{widget.premiumSplit}</dd>
              </div>
            </dl>
            {widget.addons.length > 0 && (
              <div className="cw-plan-section">
                <span className="cw-plan-section-label">Add-ons</span>
                {widget.addons.map((a) => (
                  <span key={a} className="cw-addon-chip">{a}</span>
                ))}
              </div>
            )}
            {widget.dependents.length > 0 && (
              <div className="cw-plan-section">
                <span className="cw-plan-section-label">Dependents</span>
                <ul className="cw-dep-names">
                  {widget.dependents.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </WidgetShell>
      )

    case 'recommendation_cards':
      return (
        <WidgetShell title={widget.title}>
          <div className="cw-rec-cards">
            {widget.items.map((item) => (
              <div key={item.name} className={`cw-rec-card cw-rec-card--${item.priority}`}>
                {item.priority === 'high' && <span className="cw-rec-priority">Top pick</span>}
                <strong>{item.name}</strong>
                <p>{item.reason}</p>
                <span className="cw-rec-access">→ {item.access}</span>
              </div>
            ))}
          </div>
        </WidgetShell>
      )

    case 'topup_teaser':
      return (
        <WidgetShell title={widget.title}>
          {widget.enrolled.length > 0 && (
            <div className="cw-topup-section">
              <span className="cw-topup-label">Active top-ups</span>
              {widget.enrolled.map((e) => (
                <div key={e.name} className="cw-topup-row cw-topup-row--active">
                  <span>{e.name}</span>
                  <strong>{e.cost}</strong>
                </div>
              ))}
            </div>
          )}
          {widget.available.length > 0 && (
            <div className="cw-topup-section">
              <span className="cw-topup-label">Available to add</span>
              {widget.available.map((a) => (
                <div key={a.name} className="cw-topup-row">
                  <div>
                    <strong>{a.name}</strong>
                    <span>{a.highlight}</span>
                  </div>
                  <strong className="cw-topup-price">{a.cost}</strong>
                </div>
              ))}
            </div>
          )}
          <Link to="/top-up" className="cw-topup-cta">Explore Top-Up Flexi →</Link>
        </WidgetShell>
      )

    default:
      return null
  }
}

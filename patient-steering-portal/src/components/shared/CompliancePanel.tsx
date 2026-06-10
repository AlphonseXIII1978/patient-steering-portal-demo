import { useTranslation } from '../../lib/i18n'

/**
 * Pre-contractual & regulatory information block, shared by Coverage and Top-Up.
 * Reflects French Insurance Distribution Directive (DDA) / Code des assurances
 * disclosure expectations: IPID & terms, duty of advice, right of renunciation,
 * insurer/intermediary identity (ORIAS/ACPR), mediation and GDPR.
 */
export function CompliancePanel() {
  const { t } = useTranslation()

  const docs = [
    { id: 'ipid', label: t('compliance.docIpid') },
    { id: 'terms', label: t('compliance.docTerms') },
    { id: 'schedule', label: t('compliance.docSchedule') },
  ]

  const notes = [
    { id: 'advice', title: t('compliance.adviceTitle'), body: t('compliance.adviceBody'), icon: '🧭' },
    { id: 'withdrawal', title: t('compliance.withdrawalTitle'), body: t('compliance.withdrawalBody'), icon: '↩️' },
    { id: 'regulator', title: t('compliance.regulatorTitle'), body: t('compliance.regulatorBody'), icon: '🏛️' },
    { id: 'mediation', title: t('compliance.mediationTitle'), body: t('compliance.mediationBody'), icon: '⚖️' },
    { id: 'data', title: t('compliance.dataTitle'), body: t('compliance.dataBody'), icon: '🔒' },
  ]

  return (
    <section className="compliance-panel" aria-labelledby="compliance-heading">
      <div className="compliance-head">
        <span className="compliance-badge" aria-hidden="true">
          DDA
        </span>
        <div>
          <h2 id="compliance-heading" className="compliance-title">
            {t('compliance.title')}
          </h2>
          <p className="compliance-sub">{t('compliance.subtitle')}</p>
        </div>
      </div>

      <div className="compliance-docs">
        <span className="compliance-docs-label">{t('compliance.docsTitle')}</span>
        <ul className="compliance-doc-list">
          {docs.map((doc) => (
            <li key={doc.id}>
              <button type="button" className="compliance-doc" disabled>
                <span className="compliance-doc-icon" aria-hidden="true">
                  📄
                </span>
                <span className="compliance-doc-label">{doc.label}</span>
                <span className="compliance-doc-action">{t('compliance.download')}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <ul className="compliance-notes">
        {notes.map((note) => (
          <li key={note.id} className="compliance-note">
            <span className="compliance-note-icon" aria-hidden="true">
              {note.icon}
            </span>
            <div>
              <h3 className="compliance-note-title">{note.title}</h3>
              <p className="compliance-note-body">{note.body}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="compliance-proto">{t('compliance.prototypeNote')}</p>
    </section>
  )
}

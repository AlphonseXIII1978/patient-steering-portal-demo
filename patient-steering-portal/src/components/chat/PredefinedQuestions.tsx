import { useState } from 'react'
import { CHAT_SCENARIOS } from '../../lib/chatWidgets'
import type { ChatScenario } from '../../types'
import { useTranslation } from '../../lib/i18n'

interface PredefinedQuestionsProps {
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  onSelect: (scenario: ChatScenario) => void
  disabled?: boolean
}

export function PredefinedQuestions({
  expanded,
  onExpandedChange,
  onSelect,
  disabled,
}: PredefinedQuestionsProps) {
  const { t, tc } = useTranslation()
  const [activeCategory, setActiveCategory] = useState('All')

  const categories = ['All', ...Array.from(new Set(CHAT_SCENARIOS.map((s) => s.category)))]

  const filtered =
    activeCategory === 'All'
      ? CHAT_SCENARIOS
      : CHAT_SCENARIOS.filter((s) => s.category === activeCategory)

  return (
    <div className={`pq-panel${expanded ? '' : ' pq-panel--collapsed'}`}>
      <button
        type="button"
        className="pq-toggle"
        onClick={() => onExpandedChange(!expanded)}
        aria-expanded={expanded}
        aria-controls="pq-topics-body"
      >
        <span className="pq-toggle-label">
          <span className="pq-toggle-icon" aria-hidden="true">✦</span>
          {t('chat.browseTopics')}
        </span>
        <span className="pq-toggle-count">{t('chat.topicsCount', { count: CHAT_SCENARIOS.length })}</span>
        <span className="pq-chevron" aria-hidden="true">{expanded ? '▾' : '▸'}</span>
      </button>

      {expanded ? (
        <div id="pq-topics-body" className="pq-body">
          <div className="pq-categories">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pq-cat-chip${activeCategory === cat ? ' pq-cat-chip--active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat === 'All' ? 'All' : tc(cat)}
              </button>
            ))}
          </div>
          <ul className="pq-list">
            {filtered.map((scenario) => (
              <li key={scenario.id}>
                <button
                  type="button"
                  className="pq-item"
                  disabled={disabled}
                  onClick={() => onSelect(scenario)}
                >
                  <span className="pq-item-id">{scenario.id}</span>
                  <span className="pq-item-label">{scenario.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

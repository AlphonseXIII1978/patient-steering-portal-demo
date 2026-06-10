import { useId, useState, type KeyboardEvent } from 'react'

interface AccordionItemProps {
  id: string
  title: string
  subtitle?: string
  children: React.ReactNode
  defaultOpen?: boolean
}

export function AccordionItem({ id, title, subtitle, children, defaultOpen = false }: AccordionItemProps) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setOpen((o) => !o)
    }
  }

  return (
    <div className={`accordion-item${open ? ' accordion-item--open' : ''}`}>
      <h3 className="accordion-heading">
        <button
          type="button"
          id={id}
          className="accordion-trigger"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          onKeyDown={handleKeyDown}
        >
          <span className="accordion-trigger-text">
            <span className="accordion-title">{title}</span>
            {subtitle && <span className="accordion-subtitle">{subtitle}</span>}
          </span>
          <span className="accordion-icon" aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={id}
        className="accordion-panel"
        hidden={!open}
      >
        {children}
      </div>
    </div>
  )
}

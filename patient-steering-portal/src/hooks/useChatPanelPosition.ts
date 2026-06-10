import { useLayoutEffect, useState, type CSSProperties } from 'react'

export const CHAT_ANCHOR_ID = 'bottom-nav-assistant-anchor'

const GAP = 12
const VIEWPORT_MARGIN = 12
const DESKTOP_WIDTH = 520
const DESKTOP_HEIGHT = 720
const MOBILE_WIDTH = 400
const MOBILE_HEIGHT = 640

export function useChatPanelPosition(isOpen: boolean) {
  const [style, setStyle] = useState<CSSProperties>({})

  useLayoutEffect(() => {
    if (!isOpen) {
      setStyle({})
      return
    }

    const update = () => {
      const anchor = document.getElementById(CHAT_ANCHOR_ID)
      if (!anchor) return

      const rect = anchor.getBoundingClientRect()
      const isDesktop = window.matchMedia('(min-width: 900px)').matches
      const width = isDesktop
        ? DESKTOP_WIDTH
        : Math.min(MOBILE_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2)
      const spaceAbove = rect.top - GAP - VIEWPORT_MARGIN
      const maxHeight = isDesktop ? DESKTOP_HEIGHT : MOBILE_HEIGHT
      const height = Math.max(280, Math.min(maxHeight, spaceAbove))

      let left = rect.left + rect.width / 2 - width / 2
      left = Math.max(
        VIEWPORT_MARGIN,
        Math.min(left, window.innerWidth - width - VIEWPORT_MARGIN)
      )

      const bottom = window.innerHeight - rect.top + GAP

      setStyle({
        '--chat-panel-left': `${left}px`,
        '--chat-panel-bottom': `${bottom}px`,
        '--chat-panel-width': `${width}px`,
        '--chat-panel-height': `${height}px`,
      } as CSSProperties)
    }

    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)

    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [isOpen])

  return style
}

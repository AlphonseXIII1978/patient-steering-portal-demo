import type { SVGProps } from 'react'

export type WellnessMileageIconVariant = 'onDark' | 'onGold' | 'onLight'

interface WellnessMileageIconProps extends SVGProps<SVGSVGElement> {
  variant?: WellnessMileageIconVariant
  size?: number
  title?: string
}

const PALETTES = {
  onDark: { fill: '#2C7A7B', disc: '#38B2AC', rim: '#F6E05E', mark: '#FFFFFF', spark: '#F6E05E' },
  onGold: { fill: '#16294a', disc: '#1B365D', rim: '#F6E05E', mark: '#FFFFFF', spark: '#F6E05E' },
  onLight: { fill: '#C8F2EC', disc: '#E6FFFA', rim: '#1B365D', mark: '#1B365D', spark: '#2C7A7B' },
} as const

const PULSE = 'M11.5 29 H18 L21 16.5 L24.8 34 L29.5 13.5'
const SPARK =
  'M34 9.5 L35.4 13 L39 14.4 L35.4 15.8 L34 19.3 L32.6 15.8 L29 14.4 L32.6 13 Z'

export function WellnessMileageIcon({
  variant = 'onDark',
  size = 40,
  title,
  className,
  ...props
}: WellnessMileageIconProps) {
  const titleId = title ? 'wm-mark-title' : undefined
  const { fill, disc, rim, mark, spark } = PALETTES[variant]

  return (
    <svg
      {...props}
      className={`wm-mark${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-labelledby={titleId}
    >
      {title && <title id={titleId}>{title}</title>}
      <circle cx="24" cy="24" r="21" fill={disc} />
      <circle cx="24" cy="30" r="21" fill={fill} opacity="0.35" />
      <circle cx="24" cy="24" r="21" fill="none" stroke={rim} strokeWidth="4.5" />
      <path
        d={PULSE}
        fill="none"
        stroke={mark}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={SPARK} fill={spark} />
    </svg>
  )
}

import type { SVGProps } from 'react'

export type WellnessMileageIconVariant = 'onDark' | 'onGold' | 'onLight'

interface WellnessMileageIconProps extends SVGProps<SVGSVGElement> {
  variant?: WellnessMileageIconVariant
  size?: number
  title?: string
}

const PALETTES = {
  onDark: { fill: '#5D5FEF', disc: '#4655C4', rim: '#7E96C4', mark: '#FFFFFF', spark: '#F3C5DC' },
  onGold: { fill: '#ED8678', disc: '#23268F', rim: '#4655C4', mark: '#FFFFFF', spark: '#F3C5DC' },
  onLight: { fill: '#C7CDF0', disc: '#E6E6F7', rim: '#23268F', mark: '#23268F', spark: '#4655C4' },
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

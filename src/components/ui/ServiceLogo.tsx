import { initials } from '../../lib/format'

interface ServiceLogoProps {
  name: string
  color: string
  size?: 'sm' | 'md'
}

/** Neutral monogram tile; avoids shipping third-party brand logos. */
export function ServiceLogo({ name, color, size = 'md' }: ServiceLogoProps) {
  const dimension = size === 'sm' ? 'size-6 text-[10px]' : 'size-8 text-[11px]'
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-md font-semibold text-white ${dimension}`}
      style={{ backgroundColor: color }}
    >
      {initials(name)}
    </span>
  )
}

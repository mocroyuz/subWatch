/**
 * The pictures of the blog. No stock photograph: each one is a piece of a bank statement or of the calendar of the app,
 * drawn with the fact of the article. Sizes are in `cqw`, so that one drawing serves the list, the article and the sharing card.
 */
import type { CSSProperties, ReactNode } from 'react'
import type { CoverKind } from './posts'

const INK = '#161513', YELLOW = '#f9cf1f', PALE = '#fff3c0'
const size = (value: number, more?: CSSProperties): CSSProperties => ({ fontSize: `${value}cqw`, lineHeight: 1, letterSpacing: '-.05em', fontWeight: 500, ...more })

const Row = ({ name, price, lit }: { name: string; price: string; lit?: boolean }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '11cqw', padding: '0 4cqw', borderRadius: '3cqw', background: lit ? INK : 'transparent', color: lit ? YELLOW : 'rgba(22,21,19,.45)', ...(lit && { transform: 'scale(1.09)' }) }}>
    <span style={size(4.3, { letterSpacing: '-.03em' })}>{name}</span><span style={size(4.3, { letterSpacing: '-.03em', fontVariantNumeric: 'tabular-nums' })}>{price}</span>
  </div>
)

const drawings: Record<CoverKind, { back: string; ink: string; draw: ReactNode }> = {
  // Two prices, one over the other: what is paid today, what will be paid in February.
  price: { back: INK, ink: YELLOW, draw: (
    <div style={{ position: 'absolute', inset: '0 7cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2.5cqw' }}>
      <span style={size(11, { opacity: .5, textDecoration: 'line-through', textDecorationThickness: '.7cqw' })}>19,99 €</span>
      <span style={size(25, { letterSpacing: '-.065em' })}>21,99 €</span>
      <span style={size(5, { letterSpacing: '-.03em', marginTop: '1.5cqw' })}>par mois, dès février 2027</span>
    </div>
  ) },
  unknown: { back: '#f4efe0', ink: INK, draw: (
    <div style={{ position: 'absolute', inset: '0 9cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '1.4cqw' }}>
      <Row name="Loyer" price="−640,00 €" /><Row name="Électricité" price="−58,20 €" /><Row name="???" price="−9,99 €" lit /><Row name="Mobile" price="−12,99 €" /><Row name="Courses" price="−43,75 €" />
    </div>
  ) },
  // The word that should have ended it, and the same payment that comes back under it.
  again: { back: YELLOW, ink: INK, draw: (
    <div style={{ position: 'absolute', inset: '0 8cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2.2cqw' }}>
      <span style={size(17, { letterSpacing: '-.06em', marginBottom: '2.5cqw' })}>Résilié.</span>
      {['mars', 'avril', 'mai'].map((month, index) => <span key={month} style={size(6.4, { display: 'flex', justifyContent: 'space-between', letterSpacing: '-.035em', paddingTop: '2.2cqw', borderTop: '.35cqw solid rgba(22,21,19,.24)', opacity: .5 + index * .25 })}><span>{month}</span><span>−9,99 €</span></span>)}
    </div>
  ) },
  // A bar of the calendar: the paid period, then nothing.
  end: { back: PALE, ink: INK, draw: (
    <div style={{ position: 'absolute', inset: '0 0 0 9cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '5cqw' }}>
      <span style={size(12.5)}>Fin de la<br />période payée</span>
      <div style={{ position: 'relative', height: '13cqw', width: '100%', background: 'repeating-linear-gradient(90deg, rgba(22,21,19,.13) 0 .35cqw, transparent .35cqw 9cqw)' }}>
        <div style={{ position: 'absolute', inset: '0 38% 0 0', borderRadius: '3.4cqw 0 0 3.4cqw', background: INK }} />
        <div style={{ position: 'absolute', top: '-2cqw', bottom: '-2cqw', left: '62%', width: '1cqw', borderRadius: '1cqw', background: '#e0a800' }} />
      </div>
    </div>
  ) },
  // Fifty-two weeks. The dark ones are done, and the subscription stops there.
  weeks: { back: YELLOW, ink: INK, draw: (
    <div style={{ position: 'absolute', inset: '0 8cqw', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '5cqw' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(13, 1fr)', gap: '1.5cqw' }}>
        {Array.from({ length: 52 }, (_, week) => <span key={week} style={{ aspectRatio: '1', borderRadius: '1.4cqw', background: week < 23 ? INK : 'transparent', boxShadow: week < 23 ? undefined : 'inset 0 0 0 .45cqw rgba(22,21,19,.38)' }} />)}
      </div>
      <span style={size(8)}>52 semaines, ou moins</span>
    </div>
  ) },
  // Twelve months of statements. One payment, that eleven of them do not show.
  yearly: { back: INK, ink: '#ffffff', draw: (
    <div style={{ position: 'absolute', inset: '9cqw 8cqw 0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <span style={size(8)}>Onze mois<br />sans rien voir</span>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1.6cqw', height: '38cqw' }}>
        {Array.from({ length: 12 }, (_, month) => <span key={month} style={{ flex: 1, height: month === 8 ? '100%' : '9%', borderRadius: '1.6cqw 1.6cqw 0 0', background: month === 8 ? YELLOW : 'rgba(255,255,255,.2)' }} />)}
      </div>
    </div>
  ) },
}

/** A picture that says nothing the title does not: hidden from screen readers. */
export function Cover({ kind, className = '' }: { kind: CoverKind; className?: string }) {
  const { back, ink, draw } = drawings[kind]
  return <div aria-hidden="true" className={`@container relative aspect-[4/3] w-full select-none overflow-hidden rounded-[26px] ${className}`} style={{ containerType: 'inline-size', background: back, color: ink }}>{draw}</div>
}

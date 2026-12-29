import type { Card } from '../data/cards.ts'
import type { CSSProperties } from 'react'
import { art, isMob, monsterArt } from '../data/art.ts'
import { heroes, isHero, type Id } from '../data/units.ts'
import { sigilSrc } from '../sanctuary/sigilMap.ts'

export const css = (vars: Record<string, string | number>) => vars as CSSProperties
export function Star({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-25 -25 50 50"
      fill="#24152e"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M0 -24 Q2 -3 22 0 Q2 2 0 24 Q-2 2 -22 0 Q-2 -3 0 -24Z" />
      <path fill="#fff3bc" d="M0 -9 3 0 0 9 -3 0Z" />
    </svg>
  )
}
export function Edge({ wide = false }: { wide?: boolean }) {
  return (
    <svg className="edge" viewBox="0 0 140 210" preserveAspectRatio="none" fill="none" stroke="currentColor">
      <path fill="#130d20" strokeWidth={wide ? 1.5 : 2} d="M10 2H130L138 10V200L130 208H10L2 200V10Z" />
      <path d="M14 5H126L135 14V196L126 205H14L5 196V14Z" />
      {[0, 1, 2, 3].map((i) => (
        <g
          key={i}
          transform={
            'translate(' +
            (i % 2 ? 140 : 0) +
            ' ' +
            (i > 1 ? 210 : 0) +
            ') scale(' +
            (i % 2 ? -1 : 1) +
            ' ' +
            (i > 1 ? -1 : 1) +
            ')'
          }
        >
          <path d="M4 44Q4 14 29 9L46 5 M4 30Q17 16 24 6M4 16L16 4M8 24L12 12 23 8M23 7Q24 19 14 14Q13 24 6 25" />
          <path fill="#ffdb8d" d="M7 31L10 36 7 42 5 36ZM32 5L39 4 35 9Z" />
        </g>
      ))}
      <path d="M42 5L60 8 70 14 80 8 98 5M60 4L70 10 80 4M70 5V24M67 16H73" />
    </svg>
  )
}
export function Portrait({ id }: { id: Id }) {
  if (isMob(id)) return <span className="portrait mob-icon" style={monsterArt(id)} />
  return <img draggable="false" className="portrait" src={art.actors[id].portrait} alt="" />
}
export function Spell({ card }: { card: Card }) {
  const image = card.slot === 'U' ? art.ultimate(card.owner) : art.card(`${card.owner}-${card.slot}`)
  return <div className="spell" style={{ backgroundImage: 'url(' + image + ')' }} />
}
export function Ring({ progress = 100 }: { progress?: number }) {
  return (
    <svg className="ring" viewBox="-100 -100 200 200" stroke="currentColor" fill="none">
      <circle r="77" strokeWidth="2" />
      <circle r="73" />
      <circle r="69" stroke="#67476b" strokeWidth="4" />
      <circle
        r="69"
        transform="rotate(-90)"
        pathLength="100"
        strokeDasharray={progress + ' 100'}
        stroke="#ffcd69"
        strokeWidth="4"
      />
      <circle r="66" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={'rotate(' + i * 45 + ')'}>
          <path d="M-21 -74Q-5 -81 0 -90Q5 -81 21 -74M-13 -76L0 -85 13 -76" />
          <path d="M0 -98L3 -83 10 -77 3 -76 0 -64 -3 -76 -10 -77 -3 -83Z" fill="#261329" strokeWidth="1.6" />
          <path fill="#ffe2a0" d="M0 -88L2 -79 0 -73 -2 -79Z" />
        </g>
      ))}
    </svg>
  )
}
export function Icon({ name }: { name: string }) {
  if (art.icons[name]) return <img draggable="false" alt="" className="icon" src={art.icons[name]} />
  const paths: Record<string, string> = {
    shield: 'M16 3L28 7V14Q27 24 16 29Q5 24 4 14V7ZM16 4V28',
    cards: 'M6 22L2 6 17 2 18 6 M10 26L7 6 23 4 24 8 M13 10L27 8 30 27 15 29ZM21 13L25 18 22 24 18 19Z',
    discard: 'M3 9L24 5 29 25 8 29ZM9 13L23 20M12 23L20 10',
    book: 'M16 8Q9 3 2 6V25Q9 22 16 27Q23 22 30 25V6Q23 3 16 8V27',
    target: 'M16 1V9M16 23V31M1 16H9M23 16H31M16 5A11 11 0 1 1 15.99 5M16 13A3 3 0 1 1 15.99 13',
    fire: 'M16 29Q1 25 8 10L12 15Q17 10 15 2Q33 16 23 26L16 29ZM16 29Q10 24 18 17Q24 27 16 29Z',
    wind: 'M2 12H20C30 12 26 1 20 5L18 7M3 17H25C32 17 31 8 28 8M7 22H19C26 22 24 31 17 28',
    pause: 'M9 5H13V27H9ZM20 5H24V27H20Z',
    bolt: 'M19 2L5 18H14L12 30 27 12H18Z',
  }
  return (
    <svg
      className="icon"
      viewBox="0 0 32 32"
      stroke="currentColor"
      fill={['pause', 'bolt'].includes(name) ? 'currentColor' : 'none'}
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export function Sigil({ id }: { id: Id }) {
  const newSigil = isHero(id) && !['lilith', 'varek', 'soren', 'elowen'].includes(id) ? sigilSrc(heroes[id].job) : undefined
  if (newSigil) {
    return (
      <img
        className="sigil"
        src={newSigil}
        alt=""
        aria-hidden="true"
        style={{ width: '64%', height: '64%', objectFit: 'contain' }}
      />
    )
  }
  const rays = Array.from({ length: 16 }, (_, i) => (
    <path
      key={i}
      d={i % 2 ? 'M0 -47 L0 -35' : 'M0 -51 L2 -39 L0 -28 L-2 -39 Z'}
      transform={'rotate(' + 22.5 * i + ')'}
    />
  ))
  return (
    <svg
      className="sigil"
      viewBox="-65 -65 130 130"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <g className="rays">
        {rays}
        <circle r="38" strokeDasharray="1 3" />
      </g>
      {id === 'lilith' ? (
        <>
          <circle r="26" fill="#130716" strokeWidth="3" />
          <path d="M-23 2Q0 -28 23 2Q0 23 -23 2ZM0 -15Q10 1 0 15Q-10 1 0 -15Z" fill="#b01a3d" />
          <path d="M0 -12Q6 1 0 13Q-6 1 0 -12Z" fill="#fff5c3" />
        </>
      ) : id === 'varek' ? (
        <>
          <path
            fill="#260d44"
            d="M-27 -17L-16 -5 -12 -23 -6 -11 0 -34 6 -11 12 -23 16 -5 27 -17 18 2 0 9 -18 2Z"
          />
          <path d="M-22 8L0 15 22 8M0 15V37M-16 10L0 35 16 10" strokeWidth="3" />
        </>
      ) : id === 'soren' ? (
        <>
          <circle r="26" />
          <ellipse rx="12" ry="33" transform="rotate(-42)" />
          <ellipse rx="12" ry="33" transform="rotate(58)" />
          <path d="M0 -23 5 -4 21 0 5 4 0 23 -5 4 -21 0 -5 -4Z" fill="#d2fbff" />
        </>
      ) : (
        <>
          {[-65, -35, 0, 35, 65].map((angle) => (
            <path
              key={angle}
              d="M0 15Q-19 -5 0 -30Q19 -5 0 15Z"
              transform={'rotate(' + angle + ' 0 15)'}
              fill="#154535"
              fillOpacity=".75"
            />
          ))}
          <path d="M-25 16Q0 13 0 31Q0 13 25 16M0 -17V18" />
        </>
      )}
    </svg>
  )
}

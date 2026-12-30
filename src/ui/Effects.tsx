import { memo, useEffect, useRef } from 'react'
import { locationOf, art, battleScene, type SceneId } from '../data/art.ts'
import { hostile, heroes, type Id } from '../data/units.ts'
import type { Shot } from './sequence.ts'
import { Star, css } from './Ornaments.tsx'

const tau = Math.PI * 2
const clamp = (v: number) => Math.max(0, Math.min(v, 1))
const tint = {
  blade: '#d09cff',
  fire: '#ff5339',
  wind: '#75eaff',
  thorn: '#79edb2',
  royal: '#dd91ff',
  ward: '#ffd980',
  heal: '#80ffad',
  aura: '#9ee7ff',
  status: '#ff9650',
  break: '#c49cff',
  pass: '#ffcf73',
}
export const Atmosphere = memo(function Atmosphere({ scene }: { scene: SceneId }) {
  return (
    <div className={'atmosphere ' + scene} aria-hidden="true">
      {Array.from({ length: 42 }, (_, i) => (
        <i
          key={i}
          style={css({
            left: ((i * 83) % 101) + '%',
            top: ((i * 47) % 79) + '%',
            animationDelay: -i * 0.61 + 's',
            '--span': 4 + (i % 9) + 's',
            '--drift': 60 + (i % 7) * 29 + 'px',
            '--size': 2 + (i % 3) + 'px',
          })}
        />
      ))}
    </div>
  )
})
export function Cinematic({ shot }: { shot: Shot }) {
  const hero = shot.card?.owner
  if (!hero || shot.frame.kind !== 'ultimate') return null
  const cutArt = art.actors[hero].portrait
  return (
    <div
      className={'cinematic ' + hero + (shot.card?.target === 'enemy' ? '' : ' supportive')}
      style={css({ '--accent': heroes[hero].color })}
    >
      <img className="fix-power" alt="" src={art.ultimate(hero)} />
      <div className="cut">
        <img src={cutArt} alt="" />
        <i />
        <span className="edge-light" />
      </div>
      <div className="signature">
        <div>
          <Star />
          {heroes[hero].name}
          <Star />
        </div>
        <strong>{shot.card?.name}</strong>
        <Star />
      </div>
    </div>
  )
}
function draw(ctx: CanvasRenderingContext2D, s: Shot, t: number) {
  const { frame: f, style } = s
  const scene = battleScene(f.state)
  function center(id: Id) {
    const pos = locationOf(f.state, id)
    return { x: pos.x, y: scene.ground - pos.height * 0.51 }
  }
  const src = f.kind === 'ultimate' ? { x: 704, y: scene.ground - 150 } : center(f.source),
    ult = f.kind === 'ultimate',
    knight = style === 'blade',
    royal = style === 'royal'
  const color = ult && !hostile(f.source) ? heroes[f.source].color : tint[style]
  const strike = clamp((t - 0.52) / 0.48),
    charge = clamp(t / 0.52),
    flight = clamp((t - (ult ? 0.37 : 0.25)) / (ult ? 0.15 : 0.27))
  const heavy = ult || royal || s.finishing
  const strength = heavy ? 1.32 : 1
  ctx.clearRect(0, 0, 1536, 864)
  ctx.globalCompositeOperation = 'lighter'
  function glow(x: number, y: number, r: number, c: string, alpha: number) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r))
    g.addColorStop(0, '#fff6db')
    g.addColorStop(0.24, c)
    g.addColorStop(1, c + '00')
    ctx.fillStyle = g
    ctx.globalAlpha = clamp(alpha)
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function arc(
    x: number,
    y: number,
    rx: number,
    ry: number,
    angle: number,
    a: number,
    b: number,
    alpha: number,
    width = 2,
    c = color,
  ) {
    ctx.globalAlpha = clamp(alpha)
    ctx.lineWidth = width
    ctx.strokeStyle = c
    ctx.beginPath()
    ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), angle, a, b)
    ctx.stroke()
  }
  function motes(x: number, y: number, n: number, r: number, p: number, inward = false) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        d = r * (0.25 + (0.75 * (i % 11)) / 10) * (inward ? 1 - p : 1 - (1 - p) ** 3)
      const px = x + d * Math.cos(a),
        py = y + d * Math.sin(a) + (inward ? 0 : 42 * p * p)
      ctx.globalAlpha = clamp((1 - p) * 1.6)
      ctx.fillStyle = i % 3 ? color : '#fff8ca'
      ctx.fillRect(Math.round(px), Math.round(py), (i % 4) + 2, (i % 3) + 2)
    }
  }
  const fade = 1 - strike ** 2
  if (ult) {
    const x = src.x,
      y = scene.ground - 10
    const spread = clamp(t * 4) * fade
    for (let i = 0; i < 5; i++) {
      const r = (185 + i * 29) * spread
      arc(x, y, r, r * 0.18, 0, t * 8 + i, t * 8 + i + 5.9, fade, 0.9 + (i % 3), i % 2 ? color : '#ffc172')
    }
    for (let i = 0; i < 18; i++) {
      const a = t * 3 + (i * tau) / 18
      glow(x + 275 * spread * Math.cos(a), y + 46 * spread * Math.sin(a), 12, color, spread)
    }
    if (f.source === 'varek') {
      for (let i = 0; i < 4; i++)
        arc(
          555,
          scene.ground - 10,
          390 * spread,
          280 * spread,
          (i - 1.5) * 0.11,
          Math.PI,
          tau,
          0.86 * fade,
          2,
          i % 2 ? '#ffc278' : color,
        )
      glow(626, scene.ground - 10, 138, color, spread * 0.41)
    } else if (f.source === 'lilith') {
      const r = 96 * spread
      glow(987, 202, r * 1.65, color, spread)
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = '#160b29'
      ctx.globalAlpha = spread
      ctx.beginPath()
      ctx.arc(987, 202, r, 0, tau)
      ctx.fill()
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 3; i++)
        arc(987, 202, r + i * 3, r + i * 3, 0, t * 6 + i, 6 + t * 6 + i, fade, 2, '#ff9348')
      motes(987, 202, 100, 255, strike)
    } else if (f.source === 'soren') {
      for (let i = 0; i < 6; i++)
        arc(
          765,
          300,
          215 * spread,
          215 * spread * Math.abs(Math.cos(i + t * 4)),
          t * 3 + i,
          0,
          tau,
          fade,
          1.8,
          i % 2 ? '#ffcd83' : color,
        )
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12
        glow(765 + 202 * spread * Math.cos(a), 300 + 202 * spread * Math.sin(a), 14, '#ffe391', fade)
      }
    } else if (f.source === 'elowen') {
      for (let i = 0; i < 12; i++)
        arc(680, 406, 191 * spread, 47 * spread, (i * Math.PI) / 12 + t * 0.5, 0, tau, 0.75 * fade, 2)
      for (let i = 0; i < 44; i++)
        glow(60 + ((i * 77) % 696), scene.ground - 10 - ((t * 470 + i * 61) % 400), 8, color, spread)
    } else if (!hostile(f.source)) {
      const h = f.source
      const victims = f.affected.filter(hostile)
      const cx = victims.length ? victims.reduce((sum, id) => sum + center(id).x, 0) / victims.length : 652
      const cy = scene.ground - 135
      ctx.save()
      ctx.translate(cx, cy)
      ctx.scale(Math.max(0.01, spread), Math.max(0.01, spread))
      if (h === 'kael') {
        for (let i = -1; i <= 1; i++) {
          arc(42 * i, 0, 24, 202, 0.72, t * 2 - 2, t * 2 + 0.75, fade, 9)
          glow(42 * i - 126 * Math.sin(t * 3), 140 * Math.cos(t * 3), 42, color, fade)
        }
      } else if (h === 'nyx') {
        for (const dir of [-1, 1])
          for (let i = 0; i < 4; i++)
            arc(0, i * 6, 235, 13, dir * 0.65, 3 * t, 3 * t + 3.2, fade / (i + 1), 4)
      } else if (h === 'garenne') {
        ctx.globalAlpha = fade
        ctx.strokeStyle = color
        ctx.lineWidth = 3
        for (let i = -3; i <= 3; i++) {
          const top = -170 + Math.abs(i) * 28
          ctx.strokeRect(i * 68 - 30, top, 60, 120 - top)
          glow(i * 68, top, 26, color, fade)
        }
      } else if (h === 'solenne') {
        glow(0, -82, 125, '#ffefac', fade)
        for (const dir of [-1, 1])
          for (let i = 0; i < 8; i++)
            arc(dir * 113, -45 + i * 16, 145 - i * 7, 26, -dir * (0.25 + 0.6 * t), 0, tau, fade, 2)
      } else if (h === 'esther') {
        for (const dir of [-1, 1]) {
          arc(dir * 150, 100, 150, 210, 0, dir < 0 ? -1.6 : Math.PI, dir < 0 ? 0 : 4.75, fade, 6)
          for (let i = 1; i < 10; i++) {
            const a = i * 0.16
            glow(dir * 150 * (1 - Math.cos(a)), 100 - 210 * Math.sin(a), 10 + i, color, fade)
          }
        }
        motes(0, -95, 50, 185, t)
      } else if (h === 'carmilla') {
        arc(0, -56, 90, 90, -0.8, 0, Math.PI * 1.28, fade, 16)
        for (let i = -6; i <= 6; i++) glow(27 * i, -65 + ((t * 320 + (i + 6) * 67) % 200), 13, color, fade)
      } else if (h === 'abel') {
        for (const dir of [-1, 1])
          for (let i = 0; i < 14; i++) {
            const a = (i * tau) / 14 + dir * t * 3
            arc(76 * dir, 0, 74, 74, a, 0, 0.32, fade, 9)
            arc(76 * dir, 0, 61, 61, a, 0, 0.45, fade, 2)
          }
      } else if (h === 'morrigan') {
        for (let i = -2; i <= 2; i++) {
          const y = Math.abs(i) * 37 - 96
          arc(i * 94, y, 44, 24 * Math.abs(Math.sin(t * 5 + i)), i * 0.3, 0, tau, fade, 3)
          glow(i * 94, y, 17, color, fade)
        }
      }
      ctx.restore()
    }
  }
  const origin = { x: src.x + (royal ? -105 : 56), y: src.y - 38 }
  if (!strike && style !== 'status' && style !== 'break') {
    glow(origin.x, origin.y, 84 * charge, color, 0.85 * charge)
    motes(origin.x, origin.y, 34, 114, charge, true)
  }
  const targets = f.affected.length ? f.affected : [f.source]
  for (const id of targets) {
    const { x, y } = ult && id === f.source ? src : center(id)
    if (flight > 0 && !strike && ['fire', 'wind', 'thorn', 'royal'].includes(style)) {
      const direction = royal ? -1 : 1
      for (let k = 16; k >= 0; k--) {
        const u = clamp(flight - k * 0.019)
        const px = origin.x + (x - origin.x) * u,
          py = origin.y + (y - origin.y) * u - 110 * Math.sin(Math.PI * u)
        if (k === 0) {
          glow(px, py, 58 * strength, color, 1)
          for (let j = 0; j < 3; j++) arc(px, py, 35 + j * 6, 10 + j * 5, j * 0.84 + u * 5, 0, 5, 0.9, 2)
        } else {
          const spin = Math.sin(k * 0.65 + t * 30) * k
          glow(px, py + spin, 23 - k, color, (1 - k / 17) * 0.72)
          ctx.fillStyle = style === 'fire' ? '#ffb239' : color
          ctx.fillRect(px - direction * k * 2, py - spin, 7, 3)
        }
      }
    }
    if (!strike) continue
    const p = strike,
      power = clamp(1 - p * 1.6)
    glow(x, y, 114 * strength, color, power * 0.56)
    motes(x, y, heavy ? 69 : 37, 174 * strength, p)
    if (style === 'ward') {
      arc(x, y, 96, 131, 0, 0, tau, fade, 2.4, '#ffce87')
      for (let i = 0; i < 4; i++)
        arc(x, y, 100, 130, Math.sin(t * 7 + i) * 0.7, t * 7 + i, t * 7 + i + 4, fade * 0.9, 1.5)
      glow(x, scene.ground - 10, 97, '#ffcc6c', fade * 0.6)
    } else if (style === 'heal' || style === 'aura') {
      for (let i = 0; i < 5; i++)
        arc(
          x,
          scene.ground - 10 - ((i * 35 + p * 110) % 215),
          80,
          17,
          0,
          t * 9 + i,
          t * 9 + i + 4,
          fade * 0.8,
        )
      for (let i = 0; i < 14; i++)
        glow(x + Math.sin(i * 42) * 65, scene.ground - 10 - ((i * 16 + p * 193) % 235), 9, color, fade)
    } else {
      for (let j = 0; j < 3; j++)
        arc(x, y, (90 + p * 96) * strength, (90 + p * 96) * strength, t * 7 + j * 2, 0, 1.53, power * 1.2, 3)
      if (knight || royal || style === 'wind' || style === 'thorn') {
        for (let i = 0; i < (royal || s.card?.bleed ? 2 : 1); i++) {
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(i ? 0.8 : -0.79)
          ctx.globalAlpha = power
          ctx.shadowColor = color
          ctx.shadowBlur = 15
          for (let j = 0; j < 3; j++) {
            ctx.fillStyle = j ? '#fffbd4' : color
            ctx.beginPath()
            ctx.ellipse(0, j * 6, (140 + 55 * p) * strength, 6 - j * 2, 0, 0, tau)
            ctx.fill()
          }
          ctx.restore()
        }
      }
    }
    if (!f.state.actors[id].hp) {
      for (let i = 0; i < 68; i++)
        glow(x + Math.sin(i * 9.71) * 90 * (1 + p), 500 - ((i * 71) % 215) - p * 130, 6, '#ffd392', fade)
    }
  }
}
export function Effects({ shot, reduced }: { shot?: Shot; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx || !shot || reduced || shot.style === 'pass') return
    let request = 0
    function paint() {
      const elapsed = clamp((performance.now() - shot!.started) / shot!.duration)
      const p = elapsed < 0.52 ? elapsed : Math.max(0.523, 1 - ((1 - elapsed) * 0.48) / 0.43)
      draw(ctx!, shot!, p)
      if (p < 1) request = requestAnimationFrame(paint)
    }
    paint()
    return () => {
      cancelAnimationFrame(request)
      ctx.clearRect(0, 0, 1536, 864)
    }
  }, [shot?.started, reduced])
  return <canvas aria-hidden="true" className="effects" ref={ref} width={1536} height={864} />
}

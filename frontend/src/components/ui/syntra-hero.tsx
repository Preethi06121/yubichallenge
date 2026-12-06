'use client'

/**
 * Hero adapted from the 21st.dev "syntra-hero" component for this bond-valuation product.
 * Changes: Tailwind v4-only class syntax ported to v3 arbitrary values; router links, i18n and auth-aware nav;
 * copy/stages rewritten for the valuation pipeline; third-party app logos and invented marketing stats removed
 * (no such integrations or numbers exist); `cn` from the project's utils.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent as ReactPointerEvent, ReactNode, SVGProps } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, LazyMotion, animate, domAnimation, m, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import { ArrowRight, Calculator, ChartNoAxesColumnIncreasing, ClipboardList, Gauge, Layers, Menu, MousePointer2, Play, Ruler, ShieldCheck, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { LanguageSwitcher } from '@/components/Controls'

// Block stylesheet, inlined so the component stays a single file.
const BLOCK_CSS = `
:root {
  --color-n3-page: #f8f7f3;
  --color-n3-ink: #171717;
  --color-n3-grey: #74716c;
  --color-n3-line: #d9d6d0;
  --color-n3-accent: #ff7a2f;
  --font-n3-sans: 'Onest', ui-sans-serif, system-ui, sans-serif;
}

.n3-root { --n3-gutter: 20px; --n3-nav-space: 76px; }
@media (min-width: 640px) { .n3-root { --n3-gutter: 32px; } }
@media (min-width: 1024px) { .n3-root { --n3-gutter: 56px; } }

.n3-frame { padding-left: var(--n3-gutter); padding-right: var(--n3-gutter); }

.n3-hero { min-height: calc(100dvh - var(--n3-nav-space)); }
@media (max-width: 1023px) { .n3-hero { min-height: 0; } }

.n3-cq { container-type: inline-size; }

.n3-h1 {
  font-size: clamp(2.5rem, 1.1rem + 3.6vw, 4.35rem);
  line-height: 1.06;
  letter-spacing: -0.035em;
}

.n3-bg {
  background:
    radial-gradient(ellipse 60% 70% at 74% 52%, rgb(255 255 255 / 0.95) 0%, rgb(255 255 255 / 0) 70%),
    radial-gradient(ellipse 40% 45% at 78% 58%, rgb(255 122 47 / 0.07) 0%, rgb(255 122 47 / 0) 70%),
    radial-gradient(ellipse 50% 40% at 100% 0%, rgb(233 230 223 / 0.7) 0%, rgb(233 230 223 / 0) 70%),
    var(--color-n3-page);
}

.n3-halo {
  border-radius: 9999px;
  background: radial-gradient(closest-side, rgb(255 255 255 / 0.9), rgb(255 255 255 / 0));
}

.n3-floor,
.n3-floor-lit {
  --n3-floor-area: radial-gradient(ellipse 75% 80% at 72% 70%, #000 20%, transparent 100%);
  --n3-floor-edges:
    linear-gradient(to left, transparent 0%, #000 22%), linear-gradient(to top, transparent 0%, #000 28%);
  -webkit-mask-image: var(--n3-floor-area), var(--n3-floor-edges);
  mask-image: var(--n3-floor-area), var(--n3-floor-edges);
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
}
.n3-floor { opacity: 0.35; }

.n3-floor-spot {
  position: absolute; top: 0; left: 0; opacity: 0;
  transition: opacity 400ms ease; will-change: transform, opacity;
  -webkit-mask-image: radial-gradient(closest-side, #000 0%, transparent 100%);
  mask-image: radial-gradient(closest-side, #000 0%, transparent 100%);
}
.n3-floor-lit { position: absolute; top: 0; left: 0; will-change: transform; }
[data-spot='on'] > .n3-floor-spot { opacity: 0.7; }

@media (max-width: 1023px) {
  .n3-floor, .n3-floor-lit { --n3-floor-area: radial-gradient(ellipse 90% 60% at 50% 75%, #000 20%, transparent 100%); }
}

.n3-fade-edge {
  -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 14%);
  mask-image: linear-gradient(to right, transparent 0%, #000 14%);
}
@media (max-width: 1023px) { .n3-fade-edge { -webkit-mask-image: none; mask-image: none; } }

.n3-nav-bar { border-bottom: 1px solid transparent; transition: background-color 300ms ease, border-color 300ms ease; }
.n3-nav-bar-scrolled {
  background-color: rgb(248 247 243 / 0.78);
  border-bottom-color: rgb(23 23 23 / 0.06);
  -webkit-backdrop-filter: blur(14px);
  backdrop-filter: blur(14px);
}

.n3-flip { perspective: 600px; }
.n3-flip-box {
  --d: 0.75em; display: inline-grid; transform-style: preserve-3d;
  transform: translateZ(calc(var(--d) * -1)) rotateX(0deg);
  transition: transform 550ms cubic-bezier(0.22, 1, 0.36, 1);
}
.n3-flip-face {
  grid-area: 1 / 1; display: inline-flex; height: 1.5em; align-items: center; justify-content: center;
  line-height: 1.5em; backface-visibility: hidden; transform: translateZ(var(--d));
}
.n3-flip-back { transform: rotateX(-90deg) translateZ(var(--d)); }
.n3-flip:hover .n3-flip-box, .n3-flip:focus-visible .n3-flip-box { transform: translateZ(calc(var(--d) * -1)) rotateX(90deg); }
@media (prefers-reduced-motion: reduce) {
  .n3-flip-box { transition: none; }
  .n3-flip:hover .n3-flip-box, .n3-flip:focus-visible .n3-flip-box { transform: translateZ(calc(var(--d) * -1)); }
}

.n3-dot { box-shadow: 0 0 0 4px rgb(255 122 47 / 0.14); }

.n3-rise { animation: n3-rise 700ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
.n3-drop { animation: n3-drop 600ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
.n3-enter { animation: n3-enter 1100ms cubic-bezier(0.22, 1, 0.36, 1) 250ms backwards; }
@keyframes n3-rise { from { opacity: 0; translate: 0 18px; } }
@keyframes n3-drop { from { opacity: 0; translate: 0 -12px; } }
@keyframes n3-enter { from { opacity: 0; scale: 0.97; } }
@media (prefers-reduced-motion: reduce) { .n3-rise, .n3-drop, .n3-enter { animation: none; } }

@keyframes n3-float { from { transform: translateY(0); } to { transform: translateY(calc(var(--n3-float, 6) * -1px)); } }
.n3-float { animation: n3-float var(--n3-float-seconds, 6.5s) ease-in-out infinite alternate; }
@keyframes n3-seam { from { opacity: 0.78; } to { opacity: 1; } }
.n3-seam-pulse { animation: n3-seam 4.8s ease-in-out infinite alternate; }
@media (prefers-reduced-motion: reduce) { .n3-float, .n3-seam-pulse { animation: none; } }

.n3-stage-card {
  border: 1px solid rgb(23 23 23 / 0.06); border-radius: 1.3em; background: rgb(255 255 255 / 0.82);
  box-shadow: 0 1px 2px rgb(60 50 40 / 0.04), 0 14px 34px -18px rgb(90 78 62 / 0.3), inset 0 1px 0 rgb(255 255 255 / 0.9);
  -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
  transition: border-color 300ms ease, box-shadow 300ms ease;
}
.n3-stage-card-lit {
  border-color: rgb(255 122 47 / 0.35);
  box-shadow: 0 1px 2px rgb(60 50 40 / 0.04), 0 18px 38px -18px rgb(255 122 47 / 0.4), inset 0 1px 0 rgb(255 255 255 / 0.9);
}
`

// ───── geometry ─────
const ISO_X = 0.866
const ISO_Y = 0.5
const CX = 500
const CY = 500
const RING_FLATTEN = 0.57
const RING_RX = [400, 530] as const

type SlabType = { half: number; radius: number; top: number; depth: number }

const BASE: SlabType = { half: 168, radius: 40, top: 475, depth: 34 }
const SEAM_GAP = 9
const MID: SlabType = { half: 151, radius: 36, top: BASE.top - SEAM_GAP - 28, depth: 28 }
const CAP: SlabType = { half: 101, radius: 28, top: MID.top - 14, depth: 14 }

type Point = [number, number]

const round = (n: number) => Math.round(n * 100) / 100
const project = (x: number, y: number, cx = CX, cy = CY): Point => [cx + (x - y) * ISO_X, cy + (x + y) * ISO_Y]

const footprint = (half: number, radius: number, steps = 14): Point[] => {
  const r = Math.min(radius, half)
  const c = half - r
  const corners: [number, number, number][] = [[c, c, 0], [-c, c, 90], [-c, -c, 180], [c, -c, 270]]
  const pts: Point[] = []
  for (const [ox, oy, start] of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = ((start + (90 * i) / steps) * Math.PI) / 180
      pts.push([ox + r * Math.cos(a), oy + r * Math.sin(a)])
    }
  }
  return pts
}

const toPath = (pts: Point[]) => `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`

const topPath = (slab: SlabType, inset = 0, cx = CX, dy = 0) => {
  const half = slab.half - inset
  const radius = Math.max(slab.radius - inset, 1)
  return toPath(footprint(half, radius).map(([x, y]) => project(x, y, cx, slab.top + dy)))
}

const hull = (points: Point[]): Point[] => {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const build = (list: Point[]) => {
    const out: Point[] = []
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop()
      out.push(p)
    }
    out.pop()
    return out
  }
  return [...build(pts), ...build([...pts].reverse())]
}

const bodyPath = (slab: SlabType, inset = 0) => {
  const half = slab.half - inset
  const radius = Math.max(slab.radius - inset, 1)
  const outline = footprint(half, radius)
  const upper = outline.map(([x, y]) => project(x, y, CX, slab.top))
  const lower = outline.map(([x, y]) => project(x, y, CX, slab.top + slab.depth))
  return toPath(hull([...upper, ...lower]))
}

const facePoint = (slab: SlabType, side: 'left' | 'right', u: number, v: number): Point => {
  const { half, top, depth } = slab
  if (side === 'left') {
    const [x, y] = project(-half + 2 * half * u, half, CX, top)
    return [x, y + depth * v]
  }
  const [x, y] = project(half, half - 2 * half * u, CX, top)
  return [x, y + depth * v]
}

const FACE_MATRIX = {
  left: `${ISO_X} ${ISO_Y} 0 1`,
  right: `${ISO_X} ${-ISO_Y} 0 1`,
  top: `${ISO_X} ${ISO_Y} ${-ISO_X} ${ISO_Y}`
}

const ringPoint = (rx: number, angleDeg: number): Point => {
  const a = (angleDeg * Math.PI) / 180
  return [round(CX + rx * Math.cos(a)), round(CY + rx * RING_FLATTEN * Math.sin(a))]
}

const ringPath = (rx: number) => {
  const ry = rx * RING_FLATTEN
  return `M${CX + rx} ${CY}A${rx} ${ry} 0 1 1 ${CX - rx} ${CY}A${rx} ${ry} 0 1 1 ${CX + rx} ${CY}Z`
}

// ───── the mark ─────
const LEAF = 'M11 0H19A3 3 0 0 1 22 3V11A11 11 0 0 1 11 22H3A3 3 0 0 1 0 19V11A11 11 0 0 1 11 0Z'
const TURNS = [0, 90, 180, 270]
const OPACITY = [1, 0.9, 0.8, 0.9]

const SyntraLeaves = ({ fill, fades = false, stroke }: { fill: string; fades?: boolean; stroke?: string }) => (
  <>
    {TURNS.map((turn, i) => (
      <path key={turn} d={LEAF} transform={`rotate(${turn}) translate(-25 -25)`} fill={fill} stroke={stroke}
        strokeWidth={stroke ? 0.6 : undefined} opacity={fades ? OPACITY[i] : 1} />
    ))}
  </>
)

const SyntraMark = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox='-27 -27 54 54' aria-hidden {...props}>
    <defs>
      <linearGradient id='n3-mark' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0' stopColor='#FF9A5C' />
        <stop offset='1' stopColor='#FF7A2F' />
      </linearGradient>
    </defs>
    <SyntraLeaves fill='url(#n3-mark)' fades />
  </svg>
)

// ───── core parts ─────
const ORANGE = '#FF7A2F'

type FaceProps = { slab: SlabType; side: 'left' | 'right'; u: number; v: number }

const FaceMark = ({ slab, side, u, v, w, h, fill, glow }: FaceProps & { w: number; h: number; fill: string; glow?: boolean }) => {
  const [x, y] = facePoint(slab, side, u, v)
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) matrix(${FACE_MATRIX[side]} 0 0)`}>
      {glow && <rect x={-w / 2 - 2} y={-h / 2 - 3} width={w + 4} height={h + 6} rx={h} fill={fill} filter='url(#n3-blur-sm)' opacity='0.75' />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} />
    </g>
  )
}

const PanelLine = ({ slab, side, v, from = 0.14, to = 0.86 }: { slab: SlabType; side: 'left' | 'right'; v: number; from?: number; to?: number }) => {
  const [x1, y1] = facePoint(slab, side, from, v)
  const [x2, y2] = facePoint(slab, side, to, v)
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke='#A7A298' strokeWidth='0.9' opacity='0.55' />
}

const Fastener = ({ slab, x, y }: { slab: SlabType; x: number; y: number }) => {
  const [px, py] = project(x, y, CX, slab.top)
  return (
    <g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) matrix(${FACE_MATRIX.top} 0 0)`}>
      <circle r='6.5' fill='url(#n3-hole)' stroke='#C9C5BB' strokeWidth='1' />
    </g>
  )
}

const SlabBody = ({ slab }: { slab: SlabType }) => (
  <g>
    <path d={bodyPath(slab)} fill='url(#n3-side)' />
    <path d={bodyPath(slab)} fill='url(#n3-side-shade)' />
    <path d={bodyPath(slab)} fill='none' stroke='#CFCBC1' strokeWidth='1' opacity='0.85' />
  </g>
)

const SlabTop = ({ slab, groove }: { slab: SlabType; groove?: number }) => (
  <g>
    <path d={topPath(slab)} fill='url(#n3-bevel)' stroke='#D9D6D0' strokeWidth='1' />
    <path d={topPath(slab, 4.5)} fill='url(#n3-top)' stroke='#fff' strokeWidth='1' opacity='1' />
    {groove !== undefined && <path d={topPath(slab, groove)} fill='none' stroke='#DAD6CE' strokeWidth='1.2' />}
  </g>
)

const LOGO_SIDE = ['#B24C19', '#C3531C', '#D15A1F', '#DC6022', '#E46525', '#EA6A28']
const LOGO_SCALE = 1.42

const CoreLogo = ({ x, y }: { x: number; y: number }) => {
  const plane = (lift: number) => `translate(${x} ${y - lift}) matrix(${FACE_MATRIX.top} 0 0) scale(${LOGO_SCALE})`
  const top = LOGO_SIDE.length
  return (
    <g>
      <g transform={`${plane(0)} translate(2.4 2.4)`} opacity='0.22' filter='url(#n3-blur-sm)'>
        <SyntraLeaves fill='#6E6556' />
      </g>
      {LOGO_SIDE.map((fill, k) => (
        <g key={fill} transform={plane(k)}>
          <SyntraLeaves fill={fill} />
        </g>
      ))}
      <g transform={plane(top)}>
        <rect x='-27' y='-27' width='54' height='54' fill='url(#n3-logo-top)' clipPath='url(#n3-mark-clip)' />
        <SyntraLeaves fill='none' stroke='#FFD3B4' />
      </g>
    </g>
  )
}

const CoreDefs = () => (
  <defs>
    <linearGradient id='n3-side' x1='0' y1='0' x2='1' y2='0'>
      <stop offset='0' stopColor='#F3F1EB' /><stop offset='0.46' stopColor='#E9E6DF' />
      <stop offset='0.5' stopColor='#DAD6CD' /><stop offset='1' stopColor='#E3DFD7' />
    </linearGradient>
    <linearGradient id='n3-side-shade' x1='0' y1='0' x2='0' y2='1'>
      <stop offset='0.45' stopColor='#7C7566' stopOpacity='0' /><stop offset='1' stopColor='#7C7566' stopOpacity='0.16' />
    </linearGradient>
    <linearGradient id='n3-bevel' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stopColor='#FFFFFF' /><stop offset='1' stopColor='#E6E2DA' />
    </linearGradient>
    <linearGradient id='n3-top' x1='0.1' y1='0' x2='0.9' y2='1'>
      <stop offset='0' stopColor='#FFFFFF' /><stop offset='1' stopColor='#F2EFE9' />
    </linearGradient>
    <linearGradient id='n3-inlay' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stopColor='#EFEBE4' /><stop offset='1' stopColor='#FFFFFF' />
    </linearGradient>
    <linearGradient id='n3-seam' x1='0' y1='0' x2='1' y2='0'>
      <stop offset='0' stopColor='#FFC59F' /><stop offset='0.5' stopColor={ORANGE} /><stop offset='1' stopColor='#FFA470' />
    </linearGradient>
    <linearGradient id='n3-slot' x1='0' y1='0' x2='0' y2='1'>
      <stop offset='0' stopColor='#5F5A52' /><stop offset='1' stopColor='#8E897F' />
    </linearGradient>
    <linearGradient id='n3-logo-top' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stopColor='#FFB07C' /><stop offset='0.55' stopColor='#FF8442' /><stop offset='1' stopColor='#FF6E24' />
    </linearGradient>
    <clipPath id='n3-mark-clip'><SyntraLeaves fill='#000' /></clipPath>
    <radialGradient id='n3-hole' cx='0.5' cy='0.4' r='0.7'>
      <stop offset='0' stopColor='#D9D5CC' /><stop offset='1' stopColor='#F3F1EB' />
    </radialGradient>
    <filter id='n3-blur-sm' x='-40%' y='-40%' width='180%' height='180%'><feGaussianBlur stdDeviation='3.5' /></filter>
    <filter id='n3-blur-glow' x='-40%' y='-40%' width='180%' height='180%'><feGaussianBlur stdDeviation='9' /></filter>
    <filter id='n3-blur-spill' x='-40%' y='-40%' width='180%' height='180%'><feGaussianBlur stdDeviation='18' /></filter>
  </defs>
)

const SyntraCoreObject = (props: SVGProps<SVGSVGElement>) => {
  const seam: SlabType = { half: MID.half - 2, radius: MID.radius - 2, top: MID.top + MID.depth - 1, depth: SEAM_GAP + 1 }
  const spillDy = BASE.top - MID.top
  return (
    <svg viewBox='0 0 1000 1000' role='img' aria-label='The valuation core' {...props}>
      <CoreDefs />
      <SlabBody slab={BASE} />
      <SlabTop slab={BASE} groove={10} />
      <PanelLine slab={BASE} side='left' v={0.3} />
      <PanelLine slab={BASE} side='right' v={0.3} />
      <FaceMark slab={BASE} side='right' u={0.5} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
      <FaceMark slab={BASE} side='right' u={0.58} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
      <FaceMark slab={BASE} side='right' u={0.66} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
      <FaceMark slab={BASE} side='left' u={0.32} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
      <FaceMark slab={BASE} side='left' u={0.4} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
      <g className='n3-seam-pulse'>
        <path d={topPath(MID, 4, CX, spillDy)} fill={ORANGE} opacity='0.24' filter='url(#n3-blur-spill)' />
        <path d={bodyPath(seam)} fill={ORANGE} opacity='0.6' filter='url(#n3-blur-glow)' />
      </g>
      <path d={bodyPath(seam)} fill='url(#n3-seam)' />
      <SlabBody slab={MID} />
      <SlabTop slab={MID} groove={11} />
      <PanelLine slab={MID} side='left' v={0.78} />
      <PanelLine slab={MID} side='right' v={0.78} />
      <FaceMark slab={MID} side='left' u={0.62} v={0.42} w={34} h={7.5} fill='url(#n3-slot)' />
      <FaceMark slab={MID} side='left' u={0.34} v={0.42} w={5} h={5} fill='url(#n3-slot)' />
      <FaceMark slab={MID} side='left' u={0.42} v={0.42} w={5} h={5} fill='url(#n3-slot)' />
      <FaceMark slab={MID} side='right' u={0.44} v={0.42} w={5} h={5} fill='url(#n3-slot)' />
      <FaceMark slab={MID} side='right' u={0.52} v={0.42} w={5} h={5} fill='url(#n3-slot)' />
      <FaceMark slab={MID} side='right' u={0.68} v={0.42} w={22} h={4.5} fill='url(#n3-slot)' />
      <g className='n3-seam-pulse'>
        <FaceMark slab={MID} side='left' u={0.2} v={0.42} w={7} h={2.6} fill={ORANGE} glow />
      </g>
      <Fastener slab={MID} x={0} y={-MID.half + 28} />
      <Fastener slab={MID} x={-MID.half + 28} y={0} />
      <Fastener slab={MID} x={MID.half - 28} y={0} />
      <Fastener slab={MID} x={0} y={MID.half - 28} />
      <SlabBody slab={CAP} />
      <SlabTop slab={CAP} />
      <path d={topPath(CAP, 19)} fill='url(#n3-inlay)' stroke='#DDD9D1' strokeWidth='1.2' />
      <path d={topPath(CAP, 20.5)} fill='none' stroke='#fff' strokeWidth='1' opacity='0.9' />
      <CoreLogo x={CX} y={CAP.top} />
    </svg>
  )
}

const SyntraCoreShadow = (props: SVGProps<SVGSVGElement>) => {
  const floor = { ...BASE, top: BASE.top + BASE.depth + 30 }
  return (
    <svg viewBox='0 0 1000 1000' aria-hidden {...props}>
      <defs>
        <filter id='n3-blur-lg' x='-30%' y='-30%' width='160%' height='160%'><feGaussianBlur stdDeviation='26' /></filter>
        <filter id='n3-blur-md' x='-30%' y='-30%' width='160%' height='160%'><feGaussianBlur stdDeviation='9' /></filter>
      </defs>
      <path d={topPath(floor, -14)} fill='#8A8377' opacity='0.2' filter='url(#n3-blur-lg)' />
      <path d={topPath(floor, 6)} fill='#5D574D' opacity='0.22' filter='url(#n3-blur-md)' />
    </svg>
  )
}

const BACKDROP_NODES: [number, number][] = [[118, 132], [318, 82], [690, 96], [884, 188], [936, 470], [70, 512], [150, 858], [850, 846]]

const SyntraDepthBackdrop = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox='0 0 1000 1000' aria-hidden {...props}>
    <defs>
      <linearGradient id='n3-glass' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0' stopColor='#fff' stopOpacity='0.7' /><stop offset='1' stopColor='#fff' stopOpacity='0.12' />
      </linearGradient>
    </defs>
    <g fill='url(#n3-glass)' stroke='#E3E0D9' strokeWidth='1' opacity='0.35'>
      <rect width='290' height='250' rx='22' transform='matrix(0.866 -0.5 0 1 232 300)' />
      <rect width='290' height='250' rx='22' transform='matrix(0.866 0.5 0 1 520 150)' />
    </g>
    <g fill='#fff' stroke='#CFCBC1' strokeWidth='1'>
      {BACKDROP_NODES.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 4 : 3} opacity='0.85' />)}
    </g>
  </svg>
)

// ───── config ─────
const EASE = [0.22, 1, 0.36, 1] as const

const MOTION = {
  floatDistance: 10,
  floatSeconds: 6.5,
  tiltDegrees: 3.5,
  ringParallax: 12,
  backdropParallax: 5,
  orbitSeconds: [70, 95],
  orbitOpenOpacity: 0.15
}

const ARTBOARD = 1000

/**
 * The exploded view, bottom to top: the valuation pipeline. Plate 3 (the ML valuation) is the main layer.
 * Titles are kept short: the left-hand cards have the least room.
 */
const STAGES = [
  { title: 'Bond Inputs', items: ['Terms', 'Last trade', 'Benchmark yield'], icon: 'inputs', side: 'right' },
  { title: 'Finance Engine', items: ['Cash flows', 'Accrued interest', 'Day counts'], icon: 'finance', side: 'left' },
  { title: 'ML Valuation', items: ['Linear', 'Random forest', 'XGBoost'], side: 'right', main: true },
  { title: 'Calibrated Interval', items: ['Conformal', 'Coverage', 'Liquidity buckets'], icon: 'interval', side: 'left' },
  { title: 'Explainable Output', items: ['SHAP', 'Yield & duration', 'History'], icon: 'output', side: 'right' }
] as const

type Stage = (typeof STAGES)[number]
const isMain = (stage: Stage) => 'main' in stage && stage.main

const EXPLODE = {
  spring: { stiffness: 105, damping: 25, mass: 1 },
  gap: 94,
  aiLift: 12,
  topPlateY: 230,
  stagger: 0.05,
  scales: [0.63, 0.62, 0.7, 1.07, 1.06]
}

const STAGE_CARDS = {
  left: { edge: -2, width: 31 },
  right: { edge: 0, width: 29 },
  restInset: 10,
  outward: 2,
  beadSeconds: 1.6
}

// ───── explode layout ─────
const PLATE_SLABS: SlabType[] = [
  { ...BASE, top: BASE.top + 17, depth: 17 },
  { ...BASE, top: BASE.top, depth: 17 },
  MID,
  { ...CAP, top: CAP.top + 7, depth: 7 },
  { ...CAP, top: CAP.top, depth: 7 }
]

const AI_PLATE = 2

const TARGET_TOPS = PLATE_SLABS.map(
  (_, i) => EXPLODE.topPlateY + (PLATE_SLABS.length - 1 - i) * EXPLODE.gap - (i === AI_PLATE ? EXPLODE.aiLift : 0)
)
const TRAVEL = PLATE_SLABS.map((slab, i) => TARGET_TOPS[i] - slab.top)

const clamp = (v: number) => Math.min(1, Math.max(0, v))

const plateProgress = (i: number, p: number) => {
  const delay = Math.abs(i - AI_PLATE) * EXPLODE.stagger
  return clamp((p - delay) / (1 - delay))
}

const plateY = (i: number, p: number) => TRAVEL[i] * plateProgress(i, p)
const plateScale = (i: number, p: number) => 1 + (EXPLODE.scales[i] - 1) * plateProgress(i, p)

const tipOffset = (i: number) => {
  const { half, radius } = PLATE_SLABS[i]
  return 0.866 * (2 * half - 0.586 * radius) * EXPLODE.scales[i]
}

const tipX = (i: number, side: 'left' | 'right') => CX + (side === 'right' ? 1 : -1) * tipOffset(i)
const cornerY = (i: number) => TARGET_TOPS[i] + PLATE_SLABS[i].depth / 2

// ───── exploded core ─────
const SKIRT = [0, 4, 0, 10, 10]

const Plate = ({ index, progress, children }: { index: number; progress: MotionValue<number>; children: ReactNode }) => {
  const y = useTransform(progress, v => plateY(index, v))
  const scale = useTransform(progress, v => plateScale(index, v))
  const apart = useTransform(progress, v => plateProgress(index, v))
  const shadow = useTransform(apart, v => v * 0.16)
  const slab = PLATE_SLABS[index]
  const skirt = SKIRT[index]

  return (
    <m.g style={{ y, scale }}>
      {index > 0 && (
        <m.path d={topPath(slab, -6, CX, slab.depth + 34)} fill='#6E6556' filter='url(#n3-blur-spill)' style={{ opacity: shadow }} />
      )}
      {skirt > 0 && (
        <m.g style={{ opacity: apart }}>
          <SlabBody slab={{ ...slab, top: slab.top + slab.depth - 1, depth: skirt + 1 }} />
        </m.g>
      )}
      {children}
    </m.g>
  )
}

const PlateNumber = ({ slab, n, main = false }: { slab: SlabType; n: number; main?: boolean }) => {
  const k = slab.half * 0.56
  const [x, y] = project(k, k, CX, slab.top)
  const plane = `matrix(${FACE_MATRIX.top} 0 0) rotate(-45)`
  const label = String(n).padStart(2, '0')
  const text = { textAnchor: 'middle' as const, dominantBaseline: 'central' as const, fontSize: 25, fontWeight: 500, letterSpacing: 2.5 }

  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} aria-hidden>
      <text {...text} transform={`translate(0 0.9) ${plane}`} fill='#FFFFFF' opacity='0.95'>{label}</text>
      <text {...text} transform={plane} fill={main ? '#FF8C4D' : '#CBC6BC'}>{label}</text>
    </g>
  )
}

const AiEmphasis = ({ progress }: { progress: MotionValue<number> }) => {
  const on = useTransform(progress, v => clamp((v - 0.5) / 0.4))
  const rim = useTransform(on, v => v * 0.9)
  const halo = useTransform(on, v => v * 0.55)
  const spill = useTransform(halo, v => v * 0.35)

  return (
    <g transform={`translate(${CX} ${MID.top}) matrix(${FACE_MATRIX.top} 0 0)`}>
      <m.circle r='86' fill={ORANGE} filter='url(#n3-blur-spill)' style={{ opacity: spill }} />
      <m.circle r='56' fill='none' stroke={ORANGE} strokeWidth='1.4' style={{ opacity: rim }} />
      <m.circle r='38' fill='none' stroke={ORANGE} strokeWidth='1' strokeDasharray='3 6' style={{ opacity: halo }} />
      <m.circle r='9' fill={ORANGE} style={{ opacity: rim }} />
    </g>
  )
}

const SyntraExplodedCore = ({ progress, ...props }: SVGProps<SVGSVGElement> & { progress: MotionValue<number> }) => {
  const strongGlow = useTransform(progress, v => clamp((v - 0.4) / 0.5) * 0.6)
  const seam = { half: MID.half - 2, radius: MID.radius - 2, top: MID.top + MID.depth - 1, depth: SEAM_GAP + 1 }

  const inlay = (slab: SlabType) => (
    <>
      <path d={topPath(slab, 19)} fill='url(#n3-inlay)' stroke='#DDD9D1' strokeWidth='1.2' />
      <path d={topPath(slab, 20.5)} fill='none' stroke='#fff' strokeWidth='1' opacity='0.9' />
    </>
  )

  return (
    <svg viewBox='0 0 1000 1000' aria-hidden {...props}>
      <CoreDefs />

      <Plate index={0} progress={progress}>
        <SlabBody slab={PLATE_SLABS[0]} />
        <SlabTop slab={PLATE_SLABS[0]} groove={10} />
        <PlateNumber slab={PLATE_SLABS[0]} n={1} />
        <FaceMark slab={BASE} side='right' u={0.5} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
        <FaceMark slab={BASE} side='right' u={0.58} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
        <FaceMark slab={BASE} side='right' u={0.66} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
        <FaceMark slab={BASE} side='left' u={0.32} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
        <FaceMark slab={BASE} side='left' u={0.4} v={0.62} w={4.5} h={4.5} fill='url(#n3-slot)' />
      </Plate>

      <Plate index={1} progress={progress}>
        <SlabBody slab={PLATE_SLABS[1]} />
        <SlabTop slab={PLATE_SLABS[1]} groove={10} />
        <PlateNumber slab={PLATE_SLABS[1]} n={2} />
        <PanelLine slab={BASE} side='left' v={0.3} />
        <PanelLine slab={BASE} side='right' v={0.3} />
      </Plate>

      <Plate index={AI_PLATE} progress={progress}>
        <g className='n3-seam-pulse'>
          <path d={topPath(MID, 4, CX, BASE.top - MID.top)} fill={ORANGE} opacity='0.24' filter='url(#n3-blur-spill)' />
          <path d={bodyPath(seam)} fill={ORANGE} opacity='0.6' filter='url(#n3-blur-glow)' />
        </g>
        <m.path d={bodyPath(seam)} fill={ORANGE} filter='url(#n3-blur-glow)' style={{ opacity: strongGlow }} />
        <path d={bodyPath(seam)} fill='url(#n3-seam)' />
        <SlabBody slab={MID} />
        <SlabTop slab={MID} groove={11} />
        <PlateNumber slab={MID} n={3} main />
        <PanelLine slab={MID} side='left' v={0.78} />
        <PanelLine slab={MID} side='right' v={0.78} />
        <FaceMark slab={MID} side='left' u={0.62} v={0.42} w={34} h={7.5} fill='url(#n3-slot)' />
        <FaceMark slab={MID} side='left' u={0.34} v={0.42} w={5} h={5} fill='url(#n3-slot)' />
        <FaceMark slab={MID} side='left' u={0.42} v={0.42} w={5} h={5} fill='url(#n3-slot)' />
        <FaceMark slab={MID} side='right' u={0.44} v={0.42} w={5} h={5} fill='url(#n3-slot)' />
        <FaceMark slab={MID} side='right' u={0.52} v={0.42} w={5} h={5} fill='url(#n3-slot)' />
        <FaceMark slab={MID} side='right' u={0.68} v={0.42} w={22} h={4.5} fill='url(#n3-slot)' />
        <g className='n3-seam-pulse'>
          <FaceMark slab={MID} side='left' u={0.2} v={0.42} w={7} h={2.6} fill={ORANGE} glow />
        </g>
        <Fastener slab={MID} x={0} y={-MID.half + 28} />
        <Fastener slab={MID} x={-MID.half + 28} y={0} />
        <Fastener slab={MID} x={MID.half - 28} y={0} />
        <Fastener slab={MID} x={0} y={MID.half - 28} />
        <AiEmphasis progress={progress} />
      </Plate>

      <Plate index={3} progress={progress}>
        <SlabBody slab={PLATE_SLABS[3]} />
        <SlabTop slab={PLATE_SLABS[3]} />
        {inlay(PLATE_SLABS[3])}
        <PlateNumber slab={PLATE_SLABS[3]} n={4} />
      </Plate>

      <Plate index={4} progress={progress}>
        <SlabBody slab={PLATE_SLABS[4]} />
        <SlabTop slab={PLATE_SLABS[4]} />
        {inlay(CAP)}
        <CoreLogo x={CX} y={CAP.top} />
      </Plate>
    </svg>
  )
}

// ───── orbits and beads ─────
const SyntraOrbitalSystem = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox='0 0 1000 1000' aria-hidden {...props}>
    <g fill='none' stroke='#D9D6D0' strokeWidth='1'>
      <ellipse cx={CX} cy={CY} rx={RING_RX[0]} ry={RING_RX[0] * RING_FLATTEN} opacity='0.8' />
      <ellipse cx={CX} cy={CY} rx={RING_RX[1]} ry={RING_RX[1] * RING_FLATTEN} opacity='0.65' />
    </g>
  </svg>
)

type NodeType = { ring: 0 | 1; angle: number; size: number }

const BEADS: NodeType[] = [
  { ring: 0, angle: 20, size: 7 }, { ring: 0, angle: 110, size: 5.5 }, { ring: 0, angle: 200, size: 8 }, { ring: 0, angle: 290, size: 6 },
  { ring: 1, angle: 60, size: 6 }, { ring: 1, angle: 132, size: 8 }, { ring: 1, angle: 204, size: 5.5 }, { ring: 1, angle: 276, size: 7 },
  { ring: 1, angle: 348, size: 6.5 }
]

const Crystal = ({ size }: { size: number }) => (
  <g filter='url(#n3-crystal-shadow)'>
    <circle r={size * 1.55} fill='url(#n3-crystal-halo)' />
    <circle r={size} fill='url(#n3-crystal-body)' />
    <circle r={size} fill='url(#n3-crystal-refract)' />
    <circle r={size - 0.5} fill='none' stroke='url(#n3-crystal-rim)' strokeWidth='1' />
    <ellipse cx={-size * 0.32} cy={-size * 0.4} rx={size * 0.36} ry={size * 0.2}
      transform={`rotate(-30 ${-size * 0.32} ${-size * 0.4})`} fill='#FFFFFF' opacity='0.95' />
    <circle cx={size * 0.34} cy={-size * 0.5} r={Math.max(0.7, size * 0.07)} fill='#FFFFFF' opacity='0.85' />
  </g>
)

type SyntraParticlesProps = SVGProps<SVGSVGElement> & { half: 'back' | 'front'; animate: boolean; paused?: boolean }

const SyntraParticles = ({ half, animate: animated, paused = false, ...props }: SyntraParticlesProps) => {
  const ref = useRef<SVGSVGElement>(null)
  const clipId = `n3-clip-${half}`

  useEffect(() => {
    const svg = ref.current
    if (!svg) return
    if (paused) svg.pauseAnimations()
    else svg.unpauseAnimations()
  }, [paused])

  return (
    <svg ref={ref} viewBox='0 0 1000 1000' aria-hidden {...props}>
      <defs>
        <clipPath id={clipId}>
          {half === 'back' ? <rect x='-200' y='-200' width='1400' height={CY + 200} /> : <rect x='-200' y={CY} width='1400' height='700' />}
        </clipPath>
        <linearGradient id='n3-crystal-body' x1='0.15' y1='0.1' x2='0.85' y2='0.95'>
          <stop offset='0' stopColor='#FFE7D8' stopOpacity='0.9' /><stop offset='0.5' stopColor='#FFA56E' stopOpacity='0.88' />
          <stop offset='1' stopColor='#F2661F' stopOpacity='0.95' />
        </linearGradient>
        <radialGradient id='n3-crystal-refract' cx='0.6' cy='0.78' r='0.45'>
          <stop offset='0' stopColor='#FFF4EC' stopOpacity='0.85' /><stop offset='1' stopColor='#FFF4EC' stopOpacity='0' />
        </radialGradient>
        <linearGradient id='n3-crystal-rim' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor='#FFFFFF' stopOpacity='0.95' /><stop offset='1' stopColor='#C94F12' stopOpacity='0.55' />
        </linearGradient>
        <radialGradient id='n3-crystal-halo' cx='0.5' cy='0.5' r='0.5'>
          <stop offset='0.5' stopColor='#FF7A2F' stopOpacity='0.12' /><stop offset='1' stopColor='#FF7A2F' stopOpacity='0' />
        </radialGradient>
        <filter id='n3-crystal-shadow' x='-80%' y='-80%' width='260%' height='260%'>
          <feDropShadow dx='0' dy='2.5' stdDeviation='2.5' floodColor='#9A4A1E' floodOpacity='0.25' />
        </filter>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {BEADS.map((node, i) => {
          const rx = RING_RX[node.ring]
          const [x, y] = ringPoint(rx, node.angle)
          const dur = MOTION.orbitSeconds[node.ring]
          const reverse = node.ring === 1
          const start = node.angle / 360
          const begin = -dur * (reverse ? 1 - start : start)

          return (
            <g key={i} transform={animated ? undefined : `translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <Crystal size={node.size} />
              {animated && (
                <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount='indefinite' path={ringPath(rx)}
                  {...(reverse && { keyPoints: '1;0', keyTimes: '0;1', calcMode: 'linear' })} />
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
}

const DOTS = Array.from({ length: 26 }, (_, i) => {
  const a = (i * 137.5 * Math.PI) / 180
  const r = 160 + ((i * 53) % 340)
  return [round(CX + r * Math.cos(a) * 1.02), round(CY + r * Math.sin(a) * RING_FLATTEN * 1.6), 0.8 + (i % 3) * 0.5] as const
})

const SyntraTechnicalBackdrop = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox='0 0 1000 1000' aria-hidden {...props}>
    <defs>
      <linearGradient id='n3-axis-v' x1='0' y1='0' x2='0' y2='1'>
        <stop offset='0' stopColor='#C9C5BC' stopOpacity='0' /><stop offset='0.5' stopColor='#C9C5BC' stopOpacity='0.45' />
        <stop offset='1' stopColor='#C9C5BC' stopOpacity='0' />
      </linearGradient>
      <linearGradient id='n3-axis-h' x1='0' y1='0' x2='1' y2='0'>
        <stop offset='0' stopColor='#C9C5BC' stopOpacity='0' /><stop offset='0.5' stopColor='#C9C5BC' stopOpacity='0.7' />
        <stop offset='1' stopColor='#C9C5BC' stopOpacity='0' />
      </linearGradient>
    </defs>
    <rect x={CX - 0.5} y='110' width='1' height='780' fill='url(#n3-axis-v)' />
    <rect x='70' y={CY - 0.5} width='860' height='1' fill='url(#n3-axis-h)' />
    <g fill='#C9C5BC'>
      {DOTS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} opacity={0.35 + (i % 4) * 0.12} />)}
    </g>
    <g stroke='#C9C5BC' strokeWidth='1' opacity='0.5'>
      {([[212, 292], [790, 690], [860, 430], [150, 560]] as const).map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x - 5} ${y}h10M${x} ${y - 5}v10`} />
      ))}
    </g>
  </svg>
)

// ───── stage cards ─────
const STAGE_ICONS = { inputs: ClipboardList, finance: Calculator, interval: Ruler, output: ChartNoAxesColumnIncreasing }

const StageCardBody = ({ index }: { index: number }) => {
  const stage = STAGES[index]
  const main = isMain(stage)
  const Icon = 'icon' in stage ? STAGE_ICONS[stage.icon] : null

  return (
    <div className='grid grid-cols-[1.35em_minmax(0,1fr)] items-start gap-x-[0.5em]'>
      <span className='col-start-1 row-start-1 flex h-[1.64em] items-center text-[0.8em] font-medium tabular-nums text-[color:var(--color-n3-grey)]'>
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className='col-start-2 row-start-1 flex flex-wrap items-baseline justify-between gap-x-[0.6em]'>
        <p className='text-[1.05em] font-semibold leading-[1.25] tracking-[-0.015em] text-[color:var(--color-n3-ink)] md:whitespace-nowrap'>{stage.title}</p>
        {main && (
          <span className='shrink-0 text-[0.72em] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-n3-accent)]'>Main layer</span>
        )}
      </div>
      {Icon && (
        <span className='col-start-1 row-start-2 mt-[0.4em] flex h-[1.276em] items-center'>
          <Icon className='size-[1.25em] text-[color:var(--color-n3-accent)]' strokeWidth={1.7} aria-hidden />
        </span>
      )}
      <p className='col-start-2 row-start-2 mt-[0.4em] text-[0.88em] leading-[1.45] text-[color:var(--color-n3-grey)]'>{stage.items.join(' · ')}</p>
    </div>
  )
}

const pct = (n: number) => `${(n / ARTBOARD) * 100}%`
const cardDirection = (index: number) => (STAGES[index].side === 'left' ? -1 : 1)

type StageCardProps = { index: number; progress: MotionValue<number>; open: boolean; lit: boolean; onHover: (index: number | null) => void }

const StageCard = ({ index, progress, open, lit, onHover }: StageCardProps) => {
  const opacity = useTransform(progress, [0.35, 0.9], [0, 1])
  const x = useTransform(progress, [0, 1], [-cardDirection(index) * STAGE_CARDS.restInset, cardDirection(index) * STAGE_CARDS.outward])
  const stage = STAGES[index]
  const { edge, width } = STAGE_CARDS[stage.side]
  const left = stage.side === 'left' ? edge : 100 - edge - width

  return (
    <li style={{ top: pct(cornerY(index)), left: `${left}%`, width: `${width}%` }} className='absolute -translate-y-1/2'>
      <m.div
        style={{ opacity, x }}
        onPointerEnter={(e: ReactPointerEvent) => { if (e.pointerType === 'mouse') onHover(index) }}
        onPointerLeave={() => onHover(null)}
        className={cn('n3-stage-card px-[0.9em] py-[0.85em]', open && 'pointer-events-auto', lit && 'n3-stage-card-lit')}
      >
        <StageCardBody index={index} />
      </m.div>
    </li>
  )
}

const StageCards = ({ progress, open, hovered, onHover }: { progress: MotionValue<number>; open: boolean; hovered: number | null; onHover: (i: number | null) => void }) => (
  <ul aria-label='How the valuation works' aria-hidden={!open}
    className='pointer-events-none absolute inset-0 m-0 hidden list-none p-0 text-[clamp(10px,1.7cqw,15px)] md:block'>
    {STAGES.map((stage, i) => <StageCard key={stage.title} index={i} progress={progress} open={open} lit={hovered === i} onHover={onHover} />)}
  </ul>
)

// ───── connectors ─────
type ConnectorProps = {
  className?: string; plate: number; card: number; y: number; side: 'left' | 'right'; index: number
  main: boolean; lit: boolean; active: boolean; progress: MotionValue<number>
}

const lineEnds = (plate: number, card: number, side: 'left' | 'right') => {
  const dir = side === 'right' ? 1 : -1
  return { plateX: plate + dir * 7, nodeX: card - dir * 10 }
}

const SyntraStageConnector = ({ plate, card, y, side, index, main, lit, active, progress, className }: ConnectorProps) => {
  const show = useTransform(progress, [0.55, 0.9], [0, 1])
  const t = useMotionValue(0)
  const beadX = useTransform(t, k => {
    const ends = lineEnds(plate, card, side)
    return ends.nodeX + (ends.plateX - ends.nodeX) * k
  })
  const beadOpacity = useTransform([t, show], (v) => {
    const [k, s] = v as number[]
    return s * Math.sin(Math.PI * k)
  })
  const { plateX, nodeX } = lineEnds(plate, card, side)

  useEffect(() => {
    if (!active) return
    const controls = animate(t, [0, 1], { duration: STAGE_CARDS.beadSeconds, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1.4, delay: 0.5 + index * 0.25 })
    return () => { controls.stop(); t.set(0) }
  }, [active, index, t])

  return (
    <m.svg aria-hidden viewBox={`0 0 ${ARTBOARD} ${ARTBOARD}`} style={{ opacity: show }} className={className}>
      <line x1={plateX} x2={nodeX} y1={y} y2={y} stroke='#CFCAC1' strokeWidth='1' />
      <m.line x1={plateX} x2={nodeX} y1={y} y2={y} stroke={ORANGE} strokeWidth='1.2' initial={false} animate={{ opacity: lit ? 0.9 : 0 }} transition={{ duration: 0.25 }} />
      <circle cx={plateX} cy={y} r='2.6' fill='#A8A399' />
      <m.circle cx={nodeX} cy={y} r={main ? 10 : 8} fill={ORANGE} initial={false} animate={{ opacity: lit || main ? 0.22 : 0.12 }} transition={{ duration: 0.25 }} />
      <circle cx={nodeX} cy={y} r='3.6' fill={ORANGE} />
      <m.circle cx={beadX} cy={y} r='2.6' fill={ORANGE} style={{ opacity: beadOpacity }} />
    </m.svg>
  )
}

const StageConnectors = ({ progress, active, hovered }: { progress: MotionValue<number>; active: boolean; hovered: number | null }) => (
  <div className='pointer-events-none absolute inset-0 hidden md:block'>
    {STAGES.map((stage, i) => {
      const { edge, width } = STAGE_CARDS[stage.side]
      const cardEdge = stage.side === 'left' ? (edge + width) * 10 : (100 - edge - width) * 10
      return (
        <SyntraStageConnector key={stage.title} plate={tipX(i, stage.side)} card={cardEdge} y={cornerY(i)} side={stage.side} index={i}
          main={isMain(stage)} lit={hovered === i} active={active} progress={progress}
          className='pointer-events-none absolute inset-0 size-full overflow-visible' />
      )
    })}
  </div>
)

const StageList = ({ reduce }: { reduce: boolean }) => (
  <m.ul
    initial={reduce ? false : { opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
    aria-label='How the valuation works'
    className='m-0 grid list-none grid-cols-1 gap-2.5 p-0 text-[13px] sm:grid-cols-2 md:hidden'
  >
    {STAGES.map((stage, i) => (
      <li key={stage.title} className='n3-stage-card px-[1.05em] py-[0.95em]'>
        <StageCardBody index={i} />
      </li>
    ))}
  </m.ul>
)

// ───── core visual ─────
const subscribeToVisibility = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}
const isPageVisible = () => !document.hidden
const isPageVisibleOnServer = () => true

const ParallaxLayer = ({ x, y, reach, children }: { x: MotionValue<number>; y: MotionValue<number>; reach: number; children: ReactNode }) => {
  const tx = useTransform(x, v => v * reach)
  const ty = useTransform(y, v => v * reach)
  return <m.div style={{ x: tx, y: ty }} className='pointer-events-none absolute inset-0'>{children}</m.div>
}

const Tilted = ({ rotateX, rotateY, children }: { rotateX: MotionValue<number>; rotateY: MotionValue<number>; children: ReactNode }) => (
  <div className='pointer-events-none absolute inset-0 [perspective:1400px]'>
    <m.div style={{ rotateX, rotateY }} className='absolute inset-0'>
      <div className='n3-float absolute inset-0'>{children}</div>
    </m.div>
  </div>
)

const CoreVisual = () => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState<number | null>(null)
  const pointerType = useRef('mouse')
  const visualRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion() ?? false
  const onScreen = useInView(visualRef, { initial: true, margin: '40px' } as any)
  const pageVisible = useSyncExternalStore(subscribeToVisibility, isPageVisible, isPageVisibleOnServer)

  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const x = useSpring(px, { stiffness: 55, damping: 18, mass: 0.9 })
  const y = useSpring(py, { stiffness: 55, damping: 18, mass: 0.9 })
  const rotateY = useTransform(x, v => v * MOTION.tiltDegrees)

  const target = useMotionValue(0)
  const progress = useSpring(target, reduce ? { duration: 0.01 } : EXPLODE.spring)

  const rotateX = useTransform([y, progress], (v) => {
    const [yy, p] = v as number[]
    return yy * -MOTION.tiltDegrees + p * 4
  })
  const restOpacity = useTransform(progress, [0, 0.04], [1, 0])
  const explodedOpacity = useTransform(progress, [0, 0.03], [0, 1])
  const shadowOpacity = useTransform(progress, [0, 1], [1, 0.55])
  const orbitOpacity = useTransform(progress, [0, 0.6], [1, MOTION.orbitOpenOpacity])
  const hintOpacity = useTransform(progress, [0, 0.25], [1, 0])

  const beadsPaused = open || !onScreen || !pageVisible

  useEffect(() => { target.set(open ? 1 : 0) }, [open, target])

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    px.set(((e.clientX - box.left) / box.width - 0.5) * 2)
    py.set(((e.clientY - box.top) / box.height - 0.5) * 2)
  }
  const handlePointerLeave = () => { px.set(0); py.set(0); setOpen(false) }
  const handleCardHover = (index: number | null) => {
    setHovered(index)
    if (index !== null && !reduce) setOpen(true)
  }

  return (
    <LazyMotion features={domAnimation}>
      <>
        <div
          ref={visualRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className='n3-enter n3-cq relative -my-[6%] -ml-[12.5%] aspect-square w-[125%] max-w-none md:mx-auto md:my-0 md:w-full md:max-w-[840px] lg:mx-0 lg:w-[104%] lg:max-w-none'
        >
          <div className='absolute inset-0'>
            <div aria-hidden className='n3-halo pointer-events-none absolute inset-[6%]' />

            <div className='n3-fade-edge absolute inset-0'>
              <ParallaxLayer x={x} y={y} reach={-MOTION.backdropParallax}>
                <SyntraDepthBackdrop className='absolute inset-0 size-full overflow-visible' />
                <SyntraTechnicalBackdrop className='absolute inset-0 size-full overflow-visible' />
              </ParallaxLayer>
            </div>

            <ParallaxLayer x={x} y={y} reach={MOTION.ringParallax}>
              <m.div style={{ opacity: orbitOpacity }} className='absolute inset-0'>
                <SyntraOrbitalSystem className='absolute inset-0 size-full overflow-visible' />
                <SyntraParticles half='back' animate={!reduce} paused={beadsPaused} className='absolute inset-0 size-full overflow-visible' />
              </m.div>
            </ParallaxLayer>

            <m.div style={{ opacity: shadowOpacity }} className='absolute inset-0'>
              <SyntraCoreShadow className='pointer-events-none absolute inset-0 size-full overflow-visible' />
            </m.div>

            <Tilted rotateX={rotateX} rotateY={rotateY}>
              <m.div style={{ opacity: restOpacity }} className='absolute inset-0'>
                <SyntraCoreObject className='absolute inset-0 size-full overflow-visible' />
              </m.div>
              <m.div style={{ opacity: explodedOpacity }} className='absolute inset-0'>
                <SyntraExplodedCore progress={progress} className='absolute inset-0 size-full overflow-visible' />
              </m.div>
              <StageConnectors progress={progress} active={open && !reduce} hovered={hovered} />
            </Tilted>

            <ParallaxLayer x={x} y={y} reach={MOTION.ringParallax}>
              <m.div style={{ opacity: orbitOpacity }} className='absolute inset-0'>
                <SyntraParticles half='front' animate={!reduce} paused={beadsPaused} className='absolute inset-0 size-full overflow-visible' />
              </m.div>
            </ParallaxLayer>

            <Tilted rotateX={rotateX} rotateY={rotateY}>
              <StageCards progress={progress} open={open} hovered={hovered} onHover={handleCardHover} />
            </Tilted>
          </div>

          <m.p
            aria-hidden
            style={{ opacity: hintOpacity }}
            className='pointer-events-none absolute left-1/2 top-[84%] m-0 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap text-[12.5px] text-[color:var(--color-n3-grey)]'
          >
            <MousePointer2 className='size-3.5 text-[color:var(--color-n3-accent)]' strokeWidth={1.8} />
            <span className='[@media(hover:none)]:hidden'>{t('hero.hover', 'Hover to see how it works')}</span>
            <span className='hidden [@media(hover:none)]:inline'>{t('hero.tap', 'Tap to see how it works')}</span>
          </m.p>

          <button
            type='button'
            aria-expanded={open}
            aria-label='Show how the valuation works inside'
            onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => { pointerType.current = e.pointerType }}
            onPointerEnter={(e: ReactPointerEvent<HTMLButtonElement>) => { if (e.pointerType === 'mouse' && !reduce) setOpen(true) }}
            onClick={(e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0 || pointerType.current !== 'mouse') setOpen(v => !v) }}
            onBlur={() => setOpen(false)}
            className='absolute left-[22%] top-[30%] h-[44%] w-[56%] cursor-default rounded-[3rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color:var(--color-n3-accent)]'
          />
        </div>
        <StageList reduce={reduce} />
      </>
    </LazyMotion>
  )
}

// ───── buttons and copy ─────
const FlipLabel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className='n3-flip-box'>
    <span className={cn('n3-flip-face', className)}>{children}</span>
    <span aria-hidden className={cn('n3-flip-face n3-flip-back', className)}>{children}</span>
  </span>
)

const rise = (delay: number) => ({ style: { animationDelay: `${delay}s` } })

const HeroCopy = () => {
  const { t } = useTranslation()
  const lines = [t('hero.l1', 'Price illiquid'), t('hero.l2', 'bonds with')]
  const metrics = [
    { value: '11', label: t('hero.m1', 'Pricing inputs'), Icon: Layers },
    { value: '3', label: t('hero.m2', 'Models compared'), Icon: Gauge },
    { value: '90%', label: t('hero.m3', 'Interval target'), Icon: ShieldCheck }
  ]

  return (
    <div className='flex flex-col justify-center'>
      <p {...rise(0.1)} className='n3-rise flex items-center gap-3 text-[12px] font-medium uppercase tracking-[0.22em] text-[color:var(--color-n3-grey)]'>
        <span aria-hidden className='n3-dot size-2 rounded-full bg-[color:var(--color-n3-accent)]' />
        {t('hero.eyebrow', 'AI valuation for illiquid bonds')}
      </p>

      <h1 id='n3-title' {...rise(0.18)} className='n3-rise n3-h1 mt-7 font-normal text-[color:var(--color-n3-ink)]'>
        {lines.map((line, i) => (
          <span key={line} className='block'>
            {line}
            {i === lines.length - 1 && <span className='text-[color:var(--color-n3-accent)]'> {t('hero.accent', 'confidence.')}</span>}
          </span>
        ))}
      </h1>

      <p {...rise(0.3)} className='n3-rise mt-7 max-w-[30rem] text-[17px] leading-[1.6] text-[color:var(--color-n3-grey)] lg:text-[19px]'>
        {t('hero.body', 'Machine-learning fair value, a statistically calibrated prediction interval, and a plain explanation of what drove the number.')}
      </p>

      <div {...rise(0.4)} className='n3-rise mt-9 flex flex-wrap items-center gap-3'>
        <Link
          to='/valuation'
          className='n3-flip inline-flex h-[3.25rem] items-center rounded-full bg-[color:var(--color-n3-accent)] px-7 text-[16px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-n3-ink)] sm:h-14'
        >
          <FlipLabel className='gap-2.5'>
            {t('hero.cta', 'Value a bond')}
            <ArrowRight className='size-4' strokeWidth={1.8} aria-hidden />
          </FlipLabel>
        </Link>
        <a
          href='#how-it-works'
          className='n3-flip inline-flex h-[3.25rem] items-center rounded-full border border-[color:var(--color-n3-line)] bg-white/50 px-6 text-[16px] text-[color:var(--color-n3-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-n3-accent)] sm:h-14'
        >
          <FlipLabel className='gap-3'>
            <span className='grid size-5 place-items-center rounded-full border border-[color:var(--color-n3-ink)]'>
              <Play className='size-2.5 fill-current' strokeWidth={0} aria-hidden />
            </span>
            {t('hero.cta2', 'How it works')}
          </FlipLabel>
        </a>
      </div>

      <dl {...rise(0.58)} className='n3-rise mt-12 grid grid-cols-3 sm:flex sm:items-stretch lg:mt-20'>
        {metrics.map(({ value, label, Icon }, i) => (
          <div key={label} className={cn('flex flex-col items-start gap-2 pr-3 sm:flex-row sm:items-center sm:gap-3 sm:pr-8', i > 0 && 'border-l border-[color:var(--color-n3-line)] pl-4 sm:pl-8')}>
            <Icon className='size-8 shrink-0 text-[color:var(--color-n3-ink)]' strokeWidth={1.25} aria-hidden />
            <div>
              <dd className='text-[14px] font-medium leading-5 text-[color:var(--color-n3-ink)]'>{value}</dd>
              <dt className='text-[13px] leading-5 text-[color:var(--color-n3-grey)]'>{label}</dt>
            </div>
          </div>
        ))}
      </dl>
    </div>
  )
}

// ───── floor grid ─────
const CELL = { w: 84, h: 48 }
const SPOT = 340

const SyntraFloorGrid = ({ id, stroke = '#D3CFC6', strokeWidth = 0.8, ...props }: SVGProps<SVGSVGElement> & { id: string; stroke?: string; strokeWidth?: number }) => (
  <svg aria-hidden width='100%' height='100%' {...props}>
    <defs>
      <pattern id={id} width={CELL.w} height={CELL.h} patternUnits='userSpaceOnUse'>
        <path d={`M0 ${CELL.h / 2}L${CELL.w / 2} 0L${CELL.w} ${CELL.h / 2}M0 ${CELL.h / 2}L${CELL.w / 2} ${CELL.h}L${CELL.w} ${CELL.h / 2}`}
          fill='none' stroke={stroke} strokeWidth={strokeWidth} />
      </pattern>
    </defs>
    <rect width='100%' height='100%' fill={`url(#${id})`} />
  </svg>
)

const HeroFloor = () => {
  const ref = useRef<HTMLDivElement>(null)
  const spotRef = useRef<HTMLDivElement>(null)
  const litRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    const spot = spotRef.current
    const lit = litRef.current
    const section = el?.parentElement
    if (!el || !spot || !lit || !section) return

    const resize = new ResizeObserver(([entry]) => {
      lit.style.width = `${entry.contentRect.width}px`
      lit.style.height = `${entry.contentRect.height}px`
    })
    resize.observe(section)

    let frame = 0
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const box = section.getBoundingClientRect()
        const x = e.clientX - box.left - SPOT / 2
        const y = e.clientY - box.top - SPOT / 2
        spot.style.transform = `translate3d(${x}px, ${y}px, 0)`
        lit.style.transform = `translate3d(${-x}px, ${-y}px, 0)`
        el.dataset.spot = 'on'
      })
    }
    const handlePointerLeave = () => { cancelAnimationFrame(frame); el.dataset.spot = 'off' }

    section.addEventListener('pointermove', handlePointerMove)
    section.addEventListener('pointerleave', handlePointerLeave)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      section.removeEventListener('pointermove', handlePointerMove)
      section.removeEventListener('pointerleave', handlePointerLeave)
    }
  }, [])

  return (
    <div ref={ref} aria-hidden data-spot='off' className='pointer-events-none absolute inset-0 -z-10 overflow-hidden'>
      <SyntraFloorGrid id='n3-floor-cell' className='n3-floor absolute inset-0' />
      <div ref={spotRef} style={{ width: SPOT, height: SPOT }} className='n3-floor-spot'>
        <div ref={litRef} className='n3-floor-lit'>
          <SyntraFloorGrid id='n3-floor-cell-lit' stroke='#FF7A2F' strokeWidth={1} className='block size-full' />
        </div>
      </div>
    </div>
  )
}

const Hero = () => (
  <section id='top' aria-labelledby='n3-title' className='n3-hero relative isolate overflow-x-clip'>
    <HeroFloor />
    <div className='n3-frame mx-auto grid max-w-[90rem] items-center gap-6 pb-12 pt-6 lg:min-h-[inherit] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 lg:py-10 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] xl:gap-20'>
      <HeroCopy />
      <CoreVisual />
    </div>
  </section>
)

// ───── nav ─────
const Navbar = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()

  const links = [
    { label: t('nav.about', 'About'), to: '/about' },
    { label: t('nav.faq', 'FAQ'), to: '/faq' },
    { label: t('nav.valuation', 'Valuation'), to: '/valuation' }
  ]
  const ctaTo = user ? '/dashboard' : '/register'
  const ctaLabel = user ? t('nav.dashboard', 'Dashboard') : t('nav.start', 'Get started')

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // The hero fills what the nav leaves, so the nav's real height is measured and kept current.
  useEffect(() => {
    const el = wrapRef.current
    const root = el?.closest<HTMLElement>('.n3-root')
    if (!el || !root) return
    const measure = () => root.style.setProperty('--n3-nav-space', `${el.getBoundingClientRect().height}px`)
    const observer = new ResizeObserver(measure)
    measure()
    observer.observe(el)
    document.fonts?.ready.then(measure)
    return () => observer.disconnect()
  }, [])

  const linkCls = 'inline-flex items-center py-2 text-[16px] text-[color:var(--color-n3-ink)] transition-colors duration-200 hover:text-[color:var(--color-n3-accent)] focus-visible:text-[color:var(--color-n3-accent)] focus-visible:outline-none'

  return (
    <LazyMotion features={domAnimation}>
      <header ref={wrapRef} className='n3-drop sticky top-0 z-50'>
        <div className={cn('n3-nav-bar', (scrolled || open) && 'n3-nav-bar-scrolled')}>
          <nav aria-label='Primary' className='n3-frame mx-auto flex h-[4.5rem] max-w-[90rem] items-center justify-between lg:h-24'>
            <Link to='/' aria-label='Illiquid Asset Valuation home' className='flex items-center gap-2.5 text-[color:var(--color-n3-ink)]'>
              <SyntraMark className='size-9' />
              <span className='hidden text-[20px] font-medium tracking-[-0.03em] sm:inline'>Illiquid Asset Valuation</span>
            </Link>

            <ul className='hidden items-center gap-10 lg:flex'>
              {links.map(({ label, to }) => (
                <li key={to}><Link to={to} className={linkCls}>{label}</Link></li>
              ))}
            </ul>

            <div className='flex items-center gap-2 sm:gap-4'>
              <LanguageSwitcher />
              {!user && (
                <Link to='/login' className='hidden px-3 py-2 text-[16px] text-[color:var(--color-n3-ink)] transition-colors duration-200 hover:text-[color:var(--color-n3-accent)] sm:block'>
                  {t('nav.signin', 'Sign in')}
                </Link>
              )}
              <Link
                to={ctaTo}
                className='n3-flip inline-flex h-11 items-center rounded-full bg-[color:var(--color-n3-ink)] px-5 text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-n3-accent)] sm:h-[3.25rem] sm:px-6 sm:text-[16px]'
              >
                <FlipLabel className='gap-2'>
                  {ctaLabel}
                  <ArrowRight className='size-4' strokeWidth={1.8} aria-hidden />
                </FlipLabel>
              </Link>
              <button
                type='button'
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
                aria-controls='n3-mobile-menu'
                onClick={() => setOpen(v => !v)}
                className='grid size-11 place-items-center rounded-full text-[color:var(--color-n3-ink)] lg:hidden'
              >
                {open ? <X className='size-5' strokeWidth={1.6} /> : <Menu className='size-5' strokeWidth={1.6} />}
              </button>
            </div>
          </nav>

          <AnimatePresence initial={false}>
            {open && (
              <m.div
                id='n3-mobile-menu'
                initial={reduce ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE }}
                className='n3-frame pb-5 lg:hidden'
              >
                <ul className='flex flex-col border-t border-black/[0.08] pt-2'>
                  {[...links, ...(user ? [] : [{ label: t('nav.signin', 'Sign in'), to: '/login' }])].map(({ label, to }) => (
                    <li key={to}>
                      <Link to={to} onClick={() => setOpen(false)} className='flex h-12 items-center text-[16px] text-[color:var(--color-n3-ink)]'>{label}</Link>
                    </li>
                  ))}
                </ul>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    </LazyMotion>
  )
}

// ───── root ─────
const motionVars = { '--n3-float': MOTION.floatDistance, '--n3-float-seconds': `${MOTION.floatSeconds}s` } as CSSProperties

const CoreHero = () => (
  <>
    <style>{BLOCK_CSS}</style>
    <div style={motionVars} className='n3-root n3-bg w-full font-[family-name:var(--font-n3-sans)] text-[color:var(--color-n3-ink)] antialiased'>
      <Navbar />
      <Hero />
    </div>
  </>
)

export default CoreHero

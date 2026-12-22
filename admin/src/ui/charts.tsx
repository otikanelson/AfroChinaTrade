import { useEffect, useRef, useState } from 'react'
import { moneyShort, money } from '@/lib/format'

export interface Point {
  date: string
  gross: number
  refunded: number
  net: number
  orders: number
}

/** Stacked columns: what was kept (indigo) and what went back as refunds (signal). */
export function RevenueColumns({ points, height = 220, labelEvery }: { points: Point[]; height?: number; labelEvery?: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(760)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e!.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const H = height
  const pad = { l: 52, r: 8, t: 12, b: 26 }
  const max = Math.max(1, ...points.map((p) => p.gross)) * 1.08
  const n = Math.max(points.length, 1)
  const step = (W - pad.l - pad.r) / n
  const bw = Math.max(3, Math.min(34, step * 0.66))
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f)
  const every = labelEvery ?? Math.ceil(n / Math.max(3, Math.floor(W / 90)))
  const h = hover != null ? points[hover] : null

  return (
    <div style={{ position: 'relative' }} ref={box}>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Revenue over time">
        {ticks.map((t, i) => (
          <g key={i}>
            <line className="grid" x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end">
              {moneyShort(t)}
            </text>
          </g>
        ))}
        {points.map((p, i) => {
          const x = pad.l + step * i + (step - bw) / 2
          return (
            <g key={p.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pad.l + step * i} y={pad.t} width={step} height={H - pad.t - pad.b} fill="transparent" />
              <rect x={x} y={y(p.net)} width={bw} height={Math.max(0, y(0) - y(p.net))} rx={2} style={{ fill: hover === i ? 'var(--chart-kept-hover)' : 'var(--chart-kept)' }} />
              {p.refunded > 0 && <rect x={x} y={y(p.gross)} width={bw} height={Math.max(0, y(p.net) - y(p.gross))} rx={2} style={{ fill: 'var(--chart-refund)' }} />}
              {i % every === 0 && (
                <text x={x + bw / 2} y={H - 6} textAnchor="middle">
                  {shortLabel(p.date)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      {h && (
        <div className="block small" style={{ position: 'absolute', top: 0, right: 0, padding: '8px 12px', pointerEvents: 'none' }}>
          <b>{shortLabel(h.date)}</b> · {h.orders} orders
          <br />
          Kept <span className="money">{money(h.net)}</span>
          {h.refunded > 0 && <> · refunded {money(h.refunded)}</>}
        </div>
      )}
      <div className="legend">
        <span><i style={{ background: 'var(--chart-kept)' }} />Kept after refunds</span>
        <span><i style={{ background: 'var(--chart-refund)' }} />Refunded</span>
      </div>
    </div>
  )
}

function shortLabel(d: string) {
  if (/^\d{4}-\d{2}$/.test(d)) return new Date(d + '-01').toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })
  if (/^\d{4}-W\d+$/.test(d)) return d.replace(/^\d{4}-/, '')
  const date = new Date(d)
  return isNaN(+date) ? d : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

/** A tiny line of the last N values, for inline trend hints. */
export function Spark({ values, width = 120, height = 32 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return null
  const max = Math.max(...values, 1)
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * width},${height - 3 - (v / max) * (height - 6)}`).join(' ')
  return (
    <svg width={width} height={height} aria-hidden style={{ display: 'block' }}>
      <polyline points={pts} fill="none" style={{ stroke: 'var(--chart-line)' }} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

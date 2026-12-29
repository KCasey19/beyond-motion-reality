export type Point = { x: number; y: number; z?: number }
export type Sample = {
  landmarks: readonly Point[]
  side: 'Left' | 'Right' | 'Unknown'
  score: number
}
export type Finger = { extended: boolean; tip: Point }
export type Hand = Sample & {
  id: number
  cursor: Point
  pinchRatio: number
  angle: number
  span: number
  thumb: Finger
  index: Finger
  middle: Finger
  ring: Finger
  pinky: Finger
}
export type Frame = { hands: Hand[]; time: number; aspect: number }
export const dist = (a: Point, b: Point, aspect = 1) => Math.hypot((a.x - b.x) * aspect, a.y - b.y)
export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export const wrap = (n: number) => Math.atan2(Math.sin(n), Math.cos(n))

export function describe(raw: Sample, id: number, aspect: number, margin: number): Hand {
  const p = raw.landmarks
  const d = (i: number, j: number) => dist(p[i], p[j], aspect)
  const span = Math.max(0.001, d(5, 17), d(0, 9) * 0.8)
  function finger(i: number) {
    const extended =
      i === 4
        ? d(4, 17) > d(3, 17) + 0.12 * span && d(4, 5) > 0.55 * span
        : d(i, 0) > d(i - 2, 0) + 0.18 * span &&
          d(i, i - 3) > 0.82 * (d(i, i - 1) + d(i - 1, i - 2) + d(i - 2, i - 3))
    return { extended, tip: p[i] }
  }
  const map = (n: number) => clamp((n - margin) / (1 - 2 * margin))
  return {
    ...raw,
    id,
    span,
    thumb: finger(4),
    index: finger(8),
    middle: finger(12),
    ring: finger(16),
    pinky: finger(20),
    angle: Math.atan2((p[9].x - p[0].x) * aspect, p[0].y - p[9].y),
    cursor: { x: map(p[8].x), y: map(p[8].y) },
    pinchRatio: d(4, 8) / span,
  }
}

// Scale- and translation-invariant shape for local, single-pose matching.
export function pose(hand: Hand, aspect = 1) {
  const w = hand.landmarks[0]
  const dir = hand.side === 'Left' ? -1 : 1
  return hand.landmarks.flatMap((p) => [
    ((p.x - w.x) * aspect * dir) / hand.span,
    (p.y - w.y) / hand.span,
  ])
}
export function matchPose(template: number[], tolerance = 0.19) {
  return (h: Hand, f: Frame) => {
    const v = pose(h, f.aspect)
    return (
      template.length === v.length &&
      Math.sqrt(v.reduce((sum, x, i) => sum + (x - template[i]) ** 2, 0) / v.length) < tolerance
    )
  }
}

// A pixel-art picture in a page: a sprite drawn as an SVG of crisp squares, scaled by CSS.

import { useMemo } from 'react'
import { pixelRuns, type Sprite } from './pixels'

/** A sprite as an SVG; `scale` gives its size in CSS pixels per pixel (else CSS sizes it). */
export function PixelArt({ art, scale, className, label }: { art: Sprite; scale?: number; className?: string; label?: string }) {
  const runs = useMemo(() => pixelRuns(art), [art])
  const size = scale ? { width: art.w * scale, height: art.h * scale } : {}
  return (
    <svg className={`pixel-art${className ? ` ${className}` : ''}`} viewBox={`0 0 ${art.w} ${art.h}`} {...size}
      shapeRendering="crispEdges" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {runs.map((run, i) => <rect key={i} x={run.x} y={run.y} width={run.length} height={1} fill={run.color} />)}
    </svg>
  )
}

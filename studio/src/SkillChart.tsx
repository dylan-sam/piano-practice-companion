// The skill chart of the home screen's statistics: six skills round a circle (library/practiceStats.ts
// SKILLS, skillsNow), each 0 to 100, drawn as a filled shape. A skill never shrinks: the best each
// has reached is kept on this device and shown, as Pianor's skill radar does.

import { useState } from 'react'
import { keptSkills, SKILLS, type Skill } from './library/practiceStats'
import { loadJson, saveJson } from './library/storage'
import { Icon } from './ui/Icon'

const KEY = 'eartraining:skills' // the best of each skill reached
// The drawing: wider than high, so the names at the sides fit inside it
const WIDTH = 340
const HEIGHT = 250
const CX = WIDTH / 2
const CY = HEIGHT / 2
const RADIUS = 72
const isSkills = (value: unknown) => !!value && typeof value === 'object' && !Array.isArray(value)

/** A point at a share of the radius, on the spoke of skill i. */
function point(i: number, share: number): [number, number] {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / SKILLS.length
  return [CX + Math.cos(angle) * RADIUS * share, CY + Math.sin(angle) * RADIUS * share]
}

/** The skills reached, kept at their best (and the best saved when a skill grew). */
function useKeptSkills(now: Record<Skill, number>): Record<Skill, number> {
  const [shown] = useState(() => {
    const best = loadJson<Partial<Record<Skill, number>>>(KEY, {}, isSkills)
    const kept = keptSkills(best, now)
    // Saved only when a skill grew (nothing is written for skills still at 0, e.g. after Delete all my data)
    if (SKILLS.some((skill) => kept[skill] > (best[skill] ?? 0))) saveJson(KEY, kept)
    return kept
  })
  return shown
}

/** The chart, with the skills listed under it for screen readers and small screens. */
export function SkillChart({ now }: { now: Record<Skill, number> }) {
  const skills = useKeptSkills(now)
  const shape = SKILLS.map((skill, i) => point(i, Math.max(0.03, skills[skill] / 100)).join(',')).join(' ')
  const empty = SKILLS.every((skill) => !skills[skill])
  return (
    <div className="stat stat-skills">
      <span className="stat-label"><Icon name="target" />Skills</span>
      <svg className="skill-chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img"
        aria-label={`Skills out of 100: ${SKILLS.map((skill) => `${skill} ${skills[skill]}`).join(', ')}`}>
        {[0.25, 0.5, 0.75, 1].map((ring) => (
          <polygon key={ring} className="skill-ring" points={SKILLS.map((_, i) => point(i, ring).join(',')).join(' ')} />
        ))}
        {SKILLS.map((skill, i) => {
          const [x, y] = point(i, 1)
          const [lx, ly] = point(i, 1.16)
          return (
            <g key={skill}>
              <line className="skill-spoke" x1={CX} y1={CY} x2={x} y2={y} />
              <text className="skill-name" x={lx} y={ly} textAnchor={Math.abs(lx - CX) < 4 ? 'middle' : lx < CX ? 'end' : 'start'}
                dominantBaseline="middle">{skill}</text>
            </g>
          )
        })}
        {!empty && <polygon className="skill-shape" points={shape} />}
      </svg>
      <span className="stat-note">{empty ? 'Each skill grows as you play, read and train your ear; it never shrinks.'
        : SKILLS.map((skill) => `${skill} ${skills[skill]}`).join(' · ')}</span>
    </div>
  )
}

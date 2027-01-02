import './Scenery.css'

// left %, size in px, seconds to float up, seconds to wait, colour
const BUBBLES = [
  [6, 46, 21, 0, 'pink'], [19, 26, 17, 6, 'matcha'], [33, 62, 26, 11, 'matcha'], [47, 30, 19, 3, 'pink'],
  [60, 52, 24, 14, 'pink'], [73, 24, 16, 8, 'matcha'], [85, 58, 27, 2, 'pink'], [94, 34, 20, 12, 'matcha'],
]

/** Soft bubbles that float up behind every page. They are only decoration. */
export function Bubbles() {
  return (
    <div className="bubbles" aria-hidden="true">
      {BUBBLES.map(([left, size, time, wait, colour]) => (
        <i
          key={left}
          className={colour}
          style={{ left: `${left}%`, width: size, height: size, animationDuration: `${time}s`, animationDelay: `-${wait}s` }}
        />
      ))}
    </div>
  )
}

const SPOKES = 'M0-11V11M-11 0H11M-7.8-7.8 7.8 7.8M7.8-7.8-7.8 7.8'

function Wheel({ x }) {
  return (
    <g transform={`translate(${x} 38)`}>
      <circle r="13" />
      <path className="turning" d={SPOKES} strokeWidth="1.2" />
    </g>
  )
}

/** A small berry bicycle that rides along a dashed road. */
export function BikeRoad() {
  return (
    <div className="road" aria-hidden="true">
      <div className="rider">
        <svg viewBox="0 0 84 54" width="84" height="54" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <Wheel x={17} />
          <Wheel x={66} />
          <path d="M17 38 30 17H56L40 38ZM26 11 40 38M21 11H32M66 38 54 8H63" />
        </svg>
      </div>
    </div>
  )
}

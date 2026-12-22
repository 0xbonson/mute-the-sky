export const span = 5.2
export const radius = 1.47
export const legCount = 15
export const channels = ['Group chat · 99+', 'One last video', 'Reply all. Again.', 'Flash sale · 1% off', 'Cat video #847']
const clamp = (v, low, high) => Math.min(high, Math.max(low, v))
const pingCost = .21

export function dailySeed(now = Date.now()) {
  return Math.floor(now / 86400000)
}

// Predict left/right with a variable-order Markov model. Short histories
// back off to simpler patterns until a longer sequence has evidence.
export class Flock {
  constructor() {
    this.history = ''
    this.counts = new Map()
  }

  predict() {
    let right = .5
    for (let n = 0; n <= this.history.length; n++) {
      const key = this.history.slice(this.history.length - n)
      const [l, r] = this.counts.get(key) || [0, 0]
      right = (r + 1.6 * right) / (l + r + 1.6)
    }
    return {side: right >= .5 ? 1 : -1, confidence: Math.max(right, 1 - right)}
  }

  observe(side) {
    for (let n = 0; n <= this.history.length; n++) {
      const key = this.history.slice(this.history.length - n)
      const counts = this.counts.get(key) || [0, 0]
      counts[side > 0 ? 1 : 0]++
      this.counts.set(key, counts)
    }
    this.history = (this.history + (side > 0 ? 'R' : 'L')).slice(-3)
  }
}

export function flight(mode, seed = mode === 'delivery' ? dailySeed() : Date.now()) {
  const state = {
    mode, x:0, vx:0, time:0, distance:0, integrity:3, charge:1, muted:false,
    cleared:0, passed:0, blocked:0, dodged:0, caught:{left:0,right:0}, streak:0, record:0, status:'flying',
    flock:new Flock(), rings:[], effects:[], seed:seed >>> 0
  }
  for (let i = 0; i < 4; i++) addPair(state)
  return state
}

function addPair(state) {
  function random() {
    state.seed = (Math.imul(1664525, state.seed) + 1013904223) >>> 0
    return state.seed / 4294967296
  }
  const last = state.rings.at(-1)
  const index = last ? last.index + 1 : 0
  const offset = index === 0 ? 0 : (random() - .5) * 1.6
  const width = index === 0 ? 2.6 : 2.1 + random() * 1.1
  state.rings.push({
    index, at:last ? last.at + 32 : 37, left:offset - width, right:offset + width,
    channel:channels[Math.floor(random() * channels.length)], target:0, confidence:0
  })
}

export function speed(state) {
  return 10.6 + Math.min(10, state.passed * .35)
}

export function step(s, input, dt) {
  if (s.status !== 'flying') return
  const pair = s.rings[0]
  const velocity = speed(s)
  s.time += dt
  s.distance += dt * velocity
  let target = input.pointer
  if (input.axis) target = input.axis < 0 ? pair.left : pair.right
  const motion = target == null ? 0 : clamp((target - s.x) * 10, -9, 9)
  s.vx += (motion - s.vx) * (1 - Math.exp(-dt * 15))
  s.x = clamp(s.x + s.vx * dt, -span, span)
  if (Math.abs(s.x) >= span) s.vx = 0

  const wasMuted = s.muted
  s.muted = input.mute && s.charge > 0
  if (s.muted) s.charge = Math.max(0, s.charge - dt * .37)
  if (s.muted !== wasMuted) s.effects.push(s.muted ? 'quiet' : 'loud')

  const warning = s.mode === 'endless' ? Math.max(1.05,1.68-s.passed*.022) : 1.68
  if (pair.index > 0 && !pair.target && (pair.at - s.distance) / velocity <= warning) {
    const prediction = s.flock.predict()
    pair.target = prediction.side
    pair.confidence = prediction.confidence
    if (!s.muted) s.effects.push('ping')
  }
  if (s.distance < pair.at) return
  const side = s.x < (pair.left + pair.right) / 2 ? -1 : 1
  const missed = Math.abs(s.x - (side === 1 ? pair.right : pair.left)) > radius
  const intercepted = side === pair.target
  // A miss is not reliable evidence of which gate the pilot would choose.
  if (!missed) s.flock.observe(side)
  if (missed || (intercepted && !s.muted)) {
    if (!missed) s.caught[side < 0 ? 'left' : 'right']++
    s.integrity--
    s.streak = 0
    s.effects.push(missed ? 'miss' : 'hit')
  } else {
    s.cleared++
    s.streak++
    s.record = Math.max(s.record, s.streak)
    if (intercepted) {
      s.blocked++
      // A last-instant tap still spends charge when it absorbs a ping.
      s.charge = Math.max(0, s.charge - pingCost)
    } else {
      if (pair.target) s.dodged++
      if (!s.muted) s.charge = Math.min(1, s.charge + pingCost)
    }
    s.effects.push(intercepted ? 'shield' : 'pass')
  }
  s.passed++
  if (s.integrity === 0) s.status = 'lost'
  else if (s.mode === 'delivery' && s.passed === legCount) s.status = 'won'
  s.rings.shift()
  addPair(s)
}

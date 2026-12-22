import assert from 'node:assert/strict'
import test from 'node:test'
import { Flock, flight, step, legCount } from '../src/flight.js'

function flyPair(s, axis, mute = false) {
  const before = s.passed
  for (let i=0; i<400 && s.passed === before && s.status === 'flying'; i++) {
    step(s, {axis, mute: mute && s.rings[0].at-s.distance < 5}, 1/90)
  }
}

test('identical course, different habits send the first flock to different rings', () => {
  for (const direction of [-1,1]) {
    const run = flight('delivery',123)
    flyPair(run,direction)
    flyPair(run,direction)
    assert.equal(run.integrity,2)
    assert.equal(run.flock.history,direction === 1 ? 'RR' : 'LL')
    assert.deepEqual(run.effects,['pass','ping','hit'])
  }
})

test('learns an alternating route, even with balanced lifetime totals', () => {
  const ai = new Flock()
  for (let i=0;i<8;i++) {
    ai.observe(-1)
    ai.observe(1)
  }
  assert.ok(ai.predict().confidence > .85)
  assert.equal(ai.predict().side,-1)
  ai.observe(-1)
  assert.equal(ai.predict().side,1)
})

test('timed mute protects a predicted gate and clean flight refills charge', () => {
  const run = flight('delivery',77)
  flyPair(run,-1)
  flyPair(run,-1,true)
  assert.equal(run.blocked,1)
  assert.equal(run.integrity,3)
  assert.ok(run.charge < 1)
  flyPair(run,1)
  assert.equal(run.charge,1)
  assert.equal(run.dodged,1)
})

test('three misses end a flight, frozen until retry', () => {
  const run = flight('delivery',3)
  for (let i=0;i<3;i++) flyPair(run,0)
  assert.equal(run.status,'lost')
  const d = run.distance
  step(run,{axis:1,mute:true},.1)
  assert.equal(run.distance,d)
  assert.equal(run.flock.history,'')
})

test('holding mute cannot bypass all incoming attacks', () => {
  const run = flight('delivery',11)
  for (let i=0;i<1500;i++) step(run,{axis:1,mute:true},1/90)
  assert.equal(run.status,'lost')
  assert.equal(run.charge,0)
})

test('successful flight finishes at campus while endless play keeps going', () => {
  for (const mode of ['delivery','endless']) {
    const run = flight(mode,33)
    for(let i=0; i<legCount; i++) flyPair(run,-run.flock.predict().side)
    assert.equal(run.status,mode === 'delivery' ? 'won' : 'flying')
    assert.equal(run.passed,legCount)
    assert.equal(run.integrity,3)
  }
})

test('the safe gate is reachable after the warning on 1,000 generated delivery routes', () => {
  const dt = 1 / 90
  for (let seed = 0; seed < 1000; seed++) {
    const run = flight('delivery', seed)
    const input = {axis: seed % 2 ? -1 : 1, mute: false}
    let warningAt = null
    while (run.status === 'flying' && run.time < 50) {
      const gate = run.rings[0]
      if (gate.target) {
        warningAt ??= run.time
        // Allow 300 ms to react to the visible alert before changing lanes.
        if (run.time - warningAt >= .3) input.axis = -gate.target
      } else {
        warningAt = null
      }
      step(run, input, dt)
      run.effects.length = 0
    }
    assert.equal(run.status, 'won', 'seed ' + seed)
    assert.equal(run.cleared, legCount, 'seed ' + seed)
  }
})

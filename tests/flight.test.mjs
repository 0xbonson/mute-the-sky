import assert from 'node:assert/strict'
import test from 'node:test'
import { Flock, flight, step, legCount, dailySeed } from '../src/flight.js'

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
  const remaining = run.charge
  assert.ok(remaining > 0 && remaining < .79)
  flyPair(run,1)
  assert.equal(run.charge,remaining+.21)
  assert.equal(run.dodged,1)
  flyPair(run,-run.flock.predict().side)
  assert.equal(run.charge,1)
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

test('muting before an ambush silences the ping without hiding the prediction', () => {
  const run = flight('delivery',77)
  flyPair(run,1)
  const fly = mute => step(run, {axis:1,mute}, 1/90)
  for (let i=0;i<90;i++) fly(false)
  assert.equal(run.rings[0].target,0)
  for (let i=0;i<90;i++) fly(true)
  assert.equal(run.rings[0].target,1)
  assert.equal(run.muted,true)
  assert.ok(!run.effects.includes('ping'))
  for (let i=0;i<230;i++) fly(false)
  assert.equal(run.effects.filter(effect=>effect==='ping').length,1)
})

test('tapping mute at every crossing cannot win on one side', () => {
  const s = flight('delivery',172)
  const dt = 1/90
  while (s.status === 'flying' && s.time < 50) {
    step(s, {axis:1, mute:s.rings[0].at - s.distance < .25},dt)
    assert.ok(s.charge >= 0)
  }
  assert.equal(s.status,'lost')
  assert.ok(s.blocked > 0)
  assert.equal(s.caught.right,3)
  assert.equal(s.caught.left,0)
})

test('delivery repeats across time zones until midnight UTC, with fresh learning', () => {
  const first = flight('delivery',dailySeed(Date.parse('2026-12-22T00:00:00Z')))
  const retry = flight('delivery',dailySeed(Date.parse('2026-12-23T06:59:59+07:00')))
  const next = flight('delivery',dailySeed(Date.parse('2026-12-23T00:00:00Z')))
  assert.deepEqual(first.rings,retry.rings)
  assert.notDeepEqual(first.rings,next.rings)
  flyPair(first,1)
  assert.equal(retry.flock.history,'')
})

test('the demo can still dodge eleven flocks and mute the other three', () => {
  const s = flight('delivery',172)
  const muted = [1,8,14]
  while (s.status === 'flying' && s.time < 50) {
    const target=s.rings[0].target
    const mute=target!==0 && muted.includes(s.passed)
    step(s,{axis:!s.passed ? -1 : mute ? target : -target,mute},1/90)
  }
  assert.equal(s.status,'won')
  assert.deepEqual([s.cleared,s.dodged,s.blocked],[15,11,3])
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

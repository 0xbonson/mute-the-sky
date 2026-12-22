import { flight, step, legCount } from './flight.js'
import { createSky } from './sky.js'
import { drawIcon } from './icons.js'
import { setAudio, sound } from './sound.js'

const el = id => document.getElementById(id)
const buttons = document.querySelectorAll('i[data-icon]')
buttons.forEach(icon => drawIcon(icon))
const field = el('field')
const menu = el('home')
const panel = el('panel')
const alert = el('alert')
const touch = matchMedia('(pointer:coarse)').matches
const input = {axis:0, pointer:null, mute:false}
const held = new Set()
const sky = createSky()

let run, phase = 'menu', steering, muteFinger
let enabled = false, messageUntil = 0, time = 0
let previous = performance.now()
let best = 0
try {best = Number(localStorage.getItem('mute-sky-record')) || 0} catch {}
const health = []
for (let i=0;i<3;i++) {
  const heart = document.createElement('i')
  el('health').append(heart)
  drawIcon(heart,'plane')
  health.push(heart)
}
function changePhase(next) {
  held.clear()
  steering = muteFinger = null
  input.mute = false
  input.pointer = null
  input.axis = 0
  phase = next
  document.body.dataset.phase = phase
  menu.hidden = phase !== 'menu'
  document.querySelector('footer').hidden = menu.hidden
  el('hud').hidden = phase !== 'flying'
  el('pause').hidden = phase !== 'flying'
  panel.hidden = ['menu','flying'].includes(phase)
  el('best').textContent = best ? 'Best streak  ·  '+best : ''
  setAudio(enabled && phase !== 'pause')
}
function start(mode) {
  run = flight(mode)
  messageUntil = 0
  el('message').textContent = ''
  el('route').hidden = mode === 'endless'
  changePhase('flying')
  updateHud(null)
  sound('start')
}
function show(title, report, action, state) {
  changePhase(state)
  el('heading').textContent = title
  el('report').textContent = report
  el('report').hidden = !report
  el('rules').hidden = state !== 'help'
  el('again').textContent = action
  // A late Space press at the finish line must not activate Retry.
  const focusTarget = state === 'result' ? el('heading') : el('again')
  focusTarget.focus({preventScroll:true})
}
function pause() {
  if (phase === 'flying') show('Flight paused','The group chat can wait.','Resume flight','pause')
  else if (phase === 'pause') changePhase('flying')
}
function finish() {
  if (run.record > best) {
    best = run.record
    try {localStorage.setItem('mute-sky-record',String(best))} catch {}
  }
  sound(run.status)
  const win = run.status === 'won'
  const line = run.mode === 'endless'
    ? run.cleared+(run.cleared === 1 ? ' ring cleared' : ' rings cleared')
    : run.cleared+' of '+legCount+' rings cleared'
  const dodges = run.dodged+(run.dodged === 1 ? ' ping dodged' : ' pings dodged')
  const side = run.caught.left > run.caught.right ? 'left' : 'right'
  const hits = run.caught[side]
  const tip = !win && hits >= 2
    ? '\n\nCaught '+(hits === 2 ? 'twice' : 'three times')+' on the '+side+'.\nSwitch sides when it turns red.'
    : ''
  show(win ? 'Handed in!' : 'Paper torn', line+'  ·  Best streak '+run.record+'\n'+dodges+'  ·  '+run.blocked+' muted'+tip,
    win ? 'Fly again' : 'Retry flight', 'result')
}
el('start').onclick = () => start('delivery')
el('endless').onclick = () => start('endless')
el('help').onclick = () => show('How to fly','','Start flight','help')
el('again').onclick = () => phase === 'pause' ? pause() : start(run?.mode || 'delivery')
el('back').onclick = () => {run = null;changePhase('menu')}
el('pause').onclick = pause
el('sound').onclick = () => {
  enabled = !enabled
  setAudio(enabled)
  el('sound').setAttribute('aria-pressed',String(enabled))
  el('sound').setAttribute('aria-label',enabled ? 'Mute sound' : 'Enable sound')
  drawIcon(el('sound').firstElementChild,enabled ? 'audio' : 'off')
  if (enabled) sound('pass')
}
el('screen').hidden = !document.fullscreenEnabled
el('screen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await field.requestFullscreen()
  } catch {
    // Some embedded browsers advertise fullscreen but deny the request.
    if (!document.fullscreenElement) el('screen').hidden = true
  }
}
document.addEventListener('fullscreenchange',() => {
  el('screen').setAttribute('aria-label',document.fullscreenElement ? 'Exit full screen' : 'Full screen')
})
document.addEventListener('visibilitychange',() => {
  if (document.hidden && phase === 'flying') pause()
})
window.addEventListener('blur',() => {if (phase === 'flying') pause()})

function keyState() {
  const left = held.has('KeyA') || held.has('ArrowLeft')
  const right = held.has('KeyD') || held.has('ArrowRight')
  input.axis = Number(right) - Number(left)
  input.mute = held.has('Space') || muteFinger != null
}
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (!e.repeat && e.code === 'Escape') {
    if (phase === 'help') changePhase('menu')
    else pause()
  }
  if (!e.repeat && e.code === 'KeyR' && run) start(run.mode)
  if (phase !== 'flying' || !['KeyA','KeyD','ArrowLeft','ArrowRight','Space'].includes(e.code)) return
  e.preventDefault()
  if (e.code !== 'Space') input.pointer = null
  held.add(e.code)
  keyState()
})
window.addEventListener('keyup',e => {held.delete(e.code);keyState()})
field.addEventListener('pointerdown',e => {
  if (phase !== 'flying' || e.button !== 0) return
  if (e.target.closest('#mute')) muteFinger = e.pointerId
  else {
    if (e.target.closest('button,a') || steering != null) return
    steering = e.pointerId
    input.pointer = sky.position(e.clientX)
  }
  field.setPointerCapture(e.pointerId)
  keyState()
})
field.addEventListener('pointermove',e => {
  if (e.pointerId === steering) input.pointer = sky.position(e.clientX)
})
function release(e) {
  if (e.pointerId === steering) steering = null
  if (e.pointerId === muteFinger) muteFinger = null
  keyState()
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) field.addEventListener(event,release)

const zones = ['First light','Violet pass','Midnight campus']
function updateHud(label) {
  const current = run.rings[0]
  const endless = run.mode === 'endless'
  el('place').textContent = endless ? 'Endless flight' : zones[Math.floor(run.passed/5)]
  el('score').textContent = endless ? run.cleared+' cleared' : run.passed+' / '+legCount
  el('route').firstElementChild.style.width = 100*run.passed/legCount+'%'
  health.forEach((heart,i)=>heart.classList.toggle('spent',i>=run.integrity))
  el('health').setAttribute('aria-label',run.integrity+' chances left')
  el('mute').classList.toggle('on',run.muted)
  el('mute').querySelector('b').style.width = run.charge*100+'%'
  el('muteText').textContent = run.muted ? 'Muted' : run.charge <= 0 ? 'Fly through gold' : touch ? 'Hold to mute' : 'Hold space to mute'
  if (time > messageUntil) el('message').textContent = ''
  alert.hidden = !label
  if (label) {
    alert.classList.toggle('safe',run.muted)
    alert.textContent = run.muted ? 'Muted' : current.channel
    alert.style.left = label.x+'px'
    alert.style.top = label.y+'px'
  }
  let hint = ''
  if (!run.passed) hint = (touch ? 'Drag' : 'Hold A / D or drag')+' to steer through either ring'
  else if (run.passed === 1) hint = 'Dodge red or hold '+(touch ? 'Mute' : 'Space')+' to fly through'
  else if (label) hint = 'AI predicts '+(current.target > 0 ? 'right' : 'left')+'  ·  '+Math.round(current.confidence*100)+'%'
  el('hint').textContent = hint
}

function feedback() {
  const message = {miss:'Missed the ring',hit:'Distracted!',shield:'Ping muted',pass:'Clear skies'}
  for (const effect of run.effects) {
    sound(effect)
    if (!message[effect]) continue
    sky.burst(run.x,effect === 'miss' || effect === 'hit')
    el('message').textContent = effect === 'pass' && run.streak > 1 ? run.streak+' in a row' : message[effect]
    messageUntil = time+.83
  }
  run.effects.length = 0
}

function frame(now) {
  const dt = Math.min((now-previous)/1000,.1)
  previous = now
  if (phase !== 'pause') time += dt
  if (phase === 'flying') {
    const ticks = Math.max(1,Math.ceil(dt*90))
    for (let i=0;i<ticks;i++) step(run,input,dt/ticks)
    if (run.effects.length) feedback()
    if (run.status !== 'flying') finish()
  }
  if (phase !== 'pause') {
    const label = sky.draw(run,time,dt)
    if (phase === 'flying') updateHud(label)
  }
  requestAnimationFrame(frame)
}

if (sky) {
  changePhase('menu')
  requestAnimationFrame(frame)
} else {
  el('tools').hidden = true
  menu.querySelector('.actions').hidden = true
  menu.querySelector('p').hidden = true
  el('loadError').hidden = false
}

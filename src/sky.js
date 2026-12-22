import * as T from '../vendor/three.module.min.js'
import { glider, gate, island } from './models.js'
import { legCount } from './flight.js'

const sky = document.getElementById('sky')
const air = document.getElementById('air')
const ink = air.getContext('2d')
const field = document.getElementById('world')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (n, low, high) => Math.max(low, Math.min(n, high))
const distance = 12

export function createSky() {
  const context = field.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
    || field.getContext('webgl2')
  if (!context) return null
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(54,1,.1,155)
  scene.fog = new T.FogExp2(0xc9e3ff,.009)
  const renderer = new T.WebGLRenderer({canvas:field,context})
  const sun = new T.DirectionalLight(0xffecd2,2.2)
  sun.position.set(4,9,-5)
  scene.add(sun,new T.HemisphereLight(0xfff9f0,0x86a8e4,2.06))
  const player = glider()
  scene.add(player)
  const rings = Array.from({length:8},gate)
  const cliffs = [19,304,67,1001].map(island)
  scene.add(...rings,...cliffs)
  const particles = []
  let w,h,scale,unit,midY,homeX,homeY
  let shake = 0, flash = 0, prevZone = -1
  let zone = 0
  function resize() {
    w = field.clientWidth
    h = field.clientHeight
    const ratio = Math.min(devicePixelRatio,1.7,Math.sqrt(3100000/(w*h)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false)
    air.width = w*ratio
    air.height = h*ratio
    ink.setTransform(ratio,0,0,ratio,0,0)
    camera.aspect = w/h
    unit = Math.min(h/11,w/14)
    scale = unit * distance
    camera.fov = T.MathUtils.radToDeg(2*Math.atan(h/(2*scale)))
    camera.updateProjectionMatrix()
    midY = h * .64
    homeX = w * (w < h ? .779 : .694)
    homeY = h * (w < h ? .61 : .56)
  }
  resize()
  window.addEventListener('resize',resize)
  function burst(x,bad) {
    flash = bad ? 1 : .35
    if (bad && !reduced) shake = .38
    for (let i=0;i<36;i++) {
      const angle = Math.random()*Math.PI*2
      const speed = (2+Math.random()*4) * unit
      particles.push({x:w/2+x*unit,y:midY,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,
        ttl:Math.random()*.43+.3,color:bad ? '#ff4944' : i%3 ? '#fff5c7' : '#ffd45e'})
    }
  }

  function wind(t, flight, dt) {
    ink.clearRect(0,0,w,h)
    const centerX = w*.5
    const centerY = h*.44
    ink.save()
    ink.lineCap = 'round'
    for (let i=0;i<90;i++) {
      const a = i*3.884
      const age = (i*.917 + t*(flight ? .26 : .038)) % 1
      const reach = age*age
      const dx = reach*Math.cos(a)*w*.8
      const dy = reach*Math.sin(a)*h*.86
      const x = centerX + dx
      const y = centerY + dy
      ink.globalAlpha = Math.sin(age*Math.PI)*.65
      ink.strokeStyle = i%3 ? '#fffcef' : '#ffe996'
      ink.lineWidth = i%5 ? .8 : 2.3
      ink.beginPath()
      ink.moveTo(x,y)
      const streak = flight ? .07 : .008
      ink.lineTo(x+dx*streak,y+dy*streak)
      ink.stroke()
    }
    for (let i=particles.length-1;i>=0;i--) {
      const p = particles[i]
      p.ttl -= dt
      if (p.ttl <= 0) {particles.splice(i,1);continue}
      p.x += p.dx*dt
      p.y += p.dy*dt
      p.dy += dt*220
      ink.globalAlpha = Math.min(1,p.ttl*3)
      ink.fillStyle = p.color
      ink.save()
      ink.translate(p.x,p.y)
      ink.rotate(9*p.ttl)
      ink.fillRect(-2,-6,4,12)
      ink.restore()
    }
    ink.restore()
  }

  function flock(t) {
    ink.save()
    for (let i=0;i<11;i++) {
      const phase = (t*.013+.153*i)%1
      const x = w*(1.05 - phase*.74)
      const y = h*(.19+.10*Math.sin(i*73.8)+.042*Math.sin(t*.67+i*11))
      const size = (2+4*Math.sin(i*67)**2)*Math.min(w/860,1.8)
      const flap = Math.sin(4*t+i)*size*.5
      ink.beginPath()
      ink.moveTo(x-size,y-flap)
      ink.quadraticCurveTo(x-size*.5,y-flap-2,x,y+size*.35)
      ink.quadraticCurveTo(x+size*.5,y-flap-2,x+size,y-flap)
      ink.strokeStyle = '#173968a8'
      ink.lineWidth = Math.max(1,size*.19)
      ink.stroke()
    }
    ink.restore()
  }

  function aircraft(s, t) {
    const title = !s
    if (title) {
      const size = Math.min(w*.109,h*.174)
      player.position.set((homeX-w/2)/unit,(h/2-homeY)/unit+.09*Math.sin(t*1.3),-distance)
      player.rotation.set(.42+.035*Math.sin(t*.77),-.84+.08*Math.sin(t*.39),-.39+.12*Math.sin(t*.87),'YXZ')
      player.scale.setScalar(size/unit)
    } else {
      const roll = -s.vx*.064
      player.position.set(s.x,(h/2-midY)/unit+.04*Math.sin(t*3),-distance)
      player.rotation.set(.22,-s.vx*.021,roll,'YXZ')
      player.scale.setScalar(.69)
    }
    player.userData.animate(t,player.rotation.z,title)
  }

  function landscape(s,t) {
    const d = s ? s.distance : 0
    const x = s ? s.x : 0
    const bank = s && !reduced ? s.vx*.105 : 0
    sky.style.transform = 'translate('+(-x*.46+Math.sin(t*.16))+'%,'+Math.cos(t*.31)*.68+'%) rotate('+bank+'deg)'
    // Stay at the last crossing on the results screen, including Midnight Campus.
    if (!s) zone = 0
    else if (s.status === 'flying') zone = Math.floor(s.passed/5) % 3
    if (prevZone !== zone) {
      sky.dataset.zone = zone
      sun.color.setHex([0xffecd2,0xffaf99,0x88b6ff][zone])
      scene.fog.color.setHex([0xc9e3ff,0xe09da7,0x29547e][zone])
      prevZone = zone
    }
    cliffs.forEach((rock,i) => {
      const side = i%2 === 0 ? -1 : 1
      const depth = 8 + ((i*35 + 45 - (d%140) + 140)%140)
      rock.visible = !!s && depth < 140
      rock.position.set(side*(14+3*Math.sin(i*34)+w/unit*.15)-x*.1,-6.4+Math.sin(i*17+t*.6)*1.4,-depth)
      rock.rotation.y = side*-.41
      rock.scale.setScalar(1.2 + .15*Math.sin(i*34))
      rock.userData.mill.rotation.z = t*.8+i*2
    })
  }

  function course(s,t) {
    let label
    rings.forEach((ring,i) => {
      const pair = s?.rings[Math.floor(i/2)]
      ring.visible = !!pair && (s.mode === 'endless' || pair.index < legCount)
      if (!ring.visible) return
      const side = i%2 ? 1 : -1
      const x = side === 1 ? pair.right : pair.left
      const depth = distance+pair.at-s.distance
      const y = (h*.5-midY)/unit
      ring.position.set(x,y,-depth)
      const targeted = pair.target === side
      ring.userData.update(t, targeted, s.muted)
      if (targeted) label = {
        x:clamp(w*.5+x*scale/depth,72,w-72),
        y:h*.5 - (y+1.87)*scale/depth - 9
      }
    })
    if (!s) return
    const pair = s.rings[0]
    // Fixed projections on the flight line show where moving rings arrive.
    for (const side of [-1,1]) {
      const x = side < 0 ? pair.left : pair.right
      ink.save()
      ink.translate(w*.5+x*unit,midY+unit*1.67)
      const danger = pair.target === side && !s.muted
      ink.shadowColor = '#18345d'
      ink.shadowBlur = 5
      ink.strokeStyle = danger ? '#ff6852' : '#fff5b7'
      ink.lineWidth = 3
      ink.lineCap = 'round'
      ink.beginPath()
      ink.moveTo(-.5*unit,0)
      ink.lineTo(0,5)
      ink.lineTo(.5*unit,0)
      ink.stroke()
      ink.restore()
    }
    if (s.muted) {
      const x = w/2+s.x*unit
      const glow = ink.createRadialGradient(x,midY,unit*.55,x,midY,unit*1.67)
      glow.addColorStop(0,'#57ffe500')
      glow.addColorStop(.92,'#97fff178')
      glow.addColorStop(1,'#c4ffff00')
      ink.fillStyle = glow
      ink.fillRect(x-unit*2,midY-unit*2,unit*4,unit*4)
    }
    return label
  }

  function draw(s,t,dt) {
    const time = reduced && !s ? 1 : t
    aircraft(s,time)
    landscape(s,time)
    wind(time,s,dt)
    flock(time)
    const label = course(s,time)
    camera.position.x = Math.sin(77*t)*shake
    shake *= Math.exp(-9*dt)
    flash = Math.max(0,flash-2.7*dt)
    if (flash) {
      ink.fillStyle = shake > .01 ? 'rgba(255,60,60,'+flash*.25+')' : 'rgba(255,244,195,'+flash*.38+')'
      ink.fillRect(0,0,w,h)
    }
    renderer.render(scene,camera)
    return label
  }
  return {draw,burst, position:x=>(x-w/2)/unit}
}

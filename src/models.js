import * as T from '../vendor/three.module.min.js'

const materials = new Map()
const paper = 0xfff4d5
const ink = 0x244269
const scarlet = 0xe63527
const amber = 0xffb039

function paint(color) {
  if (!materials.has(color)) {
    materials.set(color, new T.MeshStandardMaterial({color, side:T.DoubleSide, flatShading:true, roughness:.88}))
  }
  return materials.get(color)
}

function part(parent, geometry, color, x=0, y=0, z=0) {
  const piece = new T.Mesh(geometry, paint(color))
  piece.position.set(x, y, z)
  parent.add(piece)
  return piece
}

function surface(parent, color, ...points) {
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  mesh.setIndex(points.length === 4 ? [0,1,2,0,2,3] : [0,1,2])
  mesh.computeVertexNormals()
  return part(parent, mesh, color)
}

function between(a, b, t, lift = 0) {
  return a.map((value, i) => value + t * (b[i] - value) + (i === 1 ? lift : 0))
}

export function glider() {
  const g = new T.Group()
  const nose = [0,.03,-1.9]
  const keel = [0,-.49,1.05]
  const ribbons = []
  for (const side of [-1,1]) {
    const root = [.14*side,.075,1.09]
    const tip = [1.78*side,.36,1.39]
    const tail = [.58*side,.15,.83]
    const fold = [1.58*side,.65,1.28]
    const wing = between(nose, tip, .72)
    surface(g, 0xd69a69, nose, keel, root)
    surface(g, paper, nose, root, tail)
    surface(g, 0xfff6d7, nose, tail, tip)
    surface(g, scarlet, wing, tip, fold)
    surface(g, 0xf5ab4a, root, keel, [0,-.12,1.22])
    function stripe(start, end, color, depth=.012) {
      surface(g, color, between(nose,tip,start,depth), between(nose,tip,end,depth),
        between(tail,tip,end,depth), between(tail,tip,start,depth))
    }
    stripe(.65,.7,scarlet)
    stripe(.725,.745,amber)
    stripe(.91,1,scarlet)
    for (const t of [.17,.22,.27,.32,.37,.42]) {
      surface(g, 0xb0b9be, between(nose,tail,t,.014), between(nose,tail,t+.006,.014),
        between(nose,tip,t+.006,.014), between(nose,tip,t,.014))
    }
    const stamp = part(g, new T.CircleGeometry(.115,20), scarlet, .66*side,.208,.49)
    stamp.rotation.set(-Math.PI/2+.069, .15*side,0)
    const band = surface(g, ink, [0,.055,-1.78], root, between(root,tail,.038,.008))
    band.position.y = .014
    const geo = new T.PlaneGeometry(1,1,1,44)
    const streamer = part(g,geo,side < 0 ? scarlet : 0xff542c)
    streamer.frustumCulled = false
    ribbons.push({geo, side, tip:between(tip,tail,.055)})
  }
  g.userData.animate = (time, roll, title) => {
    for (const {geo, side, tip} of ribbons) {
      const position = geo.attributes.position
      for (let i=0;i<=44;i++) {
        const u = i/44
        const wave = time*4.8 - u*11 + side
        const x = tip[0] + u*(Math.sin(wave)*.3 - roll*1.3)
        const y = tip[1] + u*(Math.cos(wave)*.32 - .42)
        const z = tip[2] + u*(title ? 4.5 : 3.5)
        const w = (1-u*.91)*.061
        position.setXYZ(2*i, x+w, y+w*Math.sin(wave), z)
        position.setXYZ(2*i+1, x-w, y-w*Math.sin(wave), z)
      }
      position.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
  return g
}

export function gate() {
  const g = new T.Group()
  const brass = new T.MeshBasicMaterial({color:0xffb129,side:T.DoubleSide})
  const core = new T.MeshBasicMaterial({color:0xfffad0,side:T.DoubleSide})
  const shade = new T.MeshBasicMaterial({color:0x865325,side:T.DoubleSide})
  const window = new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.13,side:T.DoubleSide})
  const glow = new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.28,side:T.DoubleSide})
  for (const [material, inner, outer, z] of [
    [window,0,1.48,0],[glow,1.26,1.72,.01],[shade,1.36,1.59,.02],
    [brass,1.38,1.57,.03],[core,1.43,1.50,.04],[core,1.68,1.697,.04]
  ]) {
    const ring = new T.Mesh(new T.RingGeometry(inner,outer,72),material)
    ring.position.z = z
    g.add(ring)
  }
  const spinner = new T.Group()
  const jewel = new T.OctahedronGeometry(.12)
  for (let i=0;i<8;i++) {
    const angle = i*Math.PI/4
    const gem = new T.Mesh(jewel, i%2 ? core : brass)
    gem.position.set(Math.cos(angle)*1.68,Math.sin(angle)*1.68,.06)
    gem.rotation.z = angle
    gem.scale.set(i%2 ? 1.3 : 2.3,1,1)
    spinner.add(gem)
  }
  g.add(spinner)
  const birds = []
  for (let i=0;i<5;i++){
    const bird = new T.Group()
    for (const s of [-1,1]){
      surface(bird,0xb41a3b,[0,0,.53],[0,.14,-.32],[s*.53,.33,-.21])
      surface(bird,0xff5051,[0,0,.53],[s*.53,.33,-.21],[s*.16,0,-.08])
    }
    birds.push(bird)
    g.add(bird)
  }
  g.userData.update = (t, threatened, safe) => {
    const danger = threatened && !safe
    brass.color.setHex(danger ? 0xeb223c : threatened ? 0x19eacb : 0xffb019)
    shade.color.setHex(danger ? 0x820b39 : threatened ? 0x08686a : 0xb56821)
    core.color.setHex(danger ? 0xffc0ad : 0xfffee3)
    glow.color.copy(brass.color)
    window.color.copy(brass.color)
    window.opacity = danger ? .47 : .11
    spinner.rotation.z = t * (danger ? 1.6 : .42)
    birds.forEach((bird,i) => {
      bird.visible = danger
      const angle = t * 2.1 + i * Math.PI * .4
      bird.position.set(Math.cos(angle)*.77,Math.sin(angle)*.77,.22)
      bird.rotation.z = Math.sin(t*5+i)*.45
      bird.rotation.y = Math.cos(angle)*.4
    })
  }
  return g
}

export function island(seed) {
  const g = new T.Group()
  function random() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const base = new T.DodecahedronGeometry(1,0)
  const tree = new T.ConeGeometry(1,1,6)
  const earth = part(g,base,0x7d7591,0,-2.2,0)
  earth.scale.set(3.8,3.3,3.2)
  part(g,base,0x9eb55b,0,.39,0).scale.set(3.65,.85,3.2)
  for (let i=0; i<13; i++) {
    const a = 2*Math.PI*i/13
    const r = random()
    const stone = part(g,base,[0x776987,0x615f7e,0x9e8281][i%3],Math.sin(a)*2.55,-1,Math.cos(a)*2.35)
    stone.scale.set(1+r,1.45+r*1.9,1.35)
    stone.rotation.y = a
    const x = Math.sin(a)*2.38, z = Math.cos(a)*2.15
    const h = .8 + 1.5*random()
    for (let j=0;j<3;j++) {
      part(g,tree,[0x155368,0x29716a,0x44916f][j],x,.85+h*(.25+j*.23),z).scale.set(.43-j*.072,h*.73,.43-j*.072)
    }
  }
  part(g,new T.CylinderGeometry(.57,.85,3.1,10),paper,0,2.5,0)
  part(g,new T.CylinderGeometry(.65,.65,.3,10),ink,0,3.98,0)
  part(g,new T.ConeGeometry(.91,1.12,10),scarlet,0,4.66,0)
  const mill = new T.Group()
  mill.position.set(0,3.62,.86)
  for (let i=0;i<4;i++) {
    const blade = new T.Group()
    const shaft = part(blade,new T.BoxGeometry(.065,2.22,.055),ink,0,1.11,0)
    shaft.rotation.z = .015
    surface(blade,paper,[0,.52,0],[.24,.52,0],[.45,2.17,0],[0,2.17,0])
    surface(blade,scarlet,[0,2.03,.01],[.43,2.03,.01],[.45,2.17,.01],[0,2.17,.01])
    blade.rotation.z = i*Math.PI/2
    mill.add(blade)
  }
  part(mill,base,amber,0,0,.14).scale.setScalar(.19)
  g.add(mill)
  g.userData.mill = mill
  return g
}

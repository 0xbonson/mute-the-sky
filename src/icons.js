const paths = {
  plane:'M2 10 22 3 16 22 11 14 2 10 M11 14 22 3 M11 14 10 19 13 17',
  chevron:'M8 5 15 12 8 19',
  pause:'M8 5V19 M16 5V19',
  guide:'M12 6 Q9 3 2 5 V19 Q9 17 12 20 Q15 17 22 19 V5 Q15 3 12 6 V20',
  loop:'M12 12C9 7 8 7 6 7 C0 7 0 17 6 17 C11 17 13 7 18 7 C24 7 24 17 18 17 C16 17 15 17 12 12',
  expand:'M4 9V4H9 M15 4H20V9 M20 15V20H15 M9 20H4V15',
  film:'M22 12A10 10 0 1 0 2 12 A10 10 0 1 0 22 12 M10 8 16 12 10 16Z',
  steer:'M8 5 2 12 8 19 M2 12H22 M16 5 22 12 16 19',
  mute:'M4 16H20L18 13V9A6 6 0 0 0 6 9 V13L4 16 M10 20 Q12 22 14 20 M2 2L22 22',
  alert:'M4 16H20L18 13V9A6 6 0 0 0 6 9 V13L4 16 M10 20 Q12 22 14 20',
  off:'M11 4 5 9 2 9V15H5L11 20Z M16 9L22 15 M16 15L22 9',
  audio:'M11 4 5 9 2 9V15H5L11 20Z M15 8Q19 12 15 16 M18 5Q25 12 18 19',
  flight:'M2 6Q16 6 23 14L28 20 M8 11Q16 12 21 17 M14 16L20 19 M70 6Q56 6 49 14L44 20 M64 11Q56 12 51 17 M58 16L52 19 M36 2Q35 12 26 13 Q35 14 36 25 Q37 14 46 13 Q37 12 36 2Z'
}

export function drawIcon(el, name = el.dataset.icon) {
  const canvas = document.createElement('canvas')
  const emblem = name === 'flight'
  canvas.width = emblem ? 288 : 96
  canvas.height = emblem ? 108 : 96
  const ctx = canvas.getContext('2d')
  ctx.scale(4, 4)
  ctx.lineWidth = emblem ? 1.35 : 1.75
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.strokeStyle = ctx.fillStyle = getComputedStyle(el).color
  const shape = new Path2D(paths[name])
  ctx.stroke(shape)
  if (name === 'plane' || emblem) ctx.fill(shape)
  el.replaceChildren(canvas)
}

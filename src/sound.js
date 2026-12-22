let context, wind, volume
export function setAudio(enabled) {
  if (!context && !enabled) return
  if (!context) {
    context = new AudioContext()
    volume = context.createGain()
    volume.gain.value = 0
    volume.connect(context.destination)
    const noise = context.createBuffer(1,context.sampleRate*3,context.sampleRate)
    const data = noise.getChannelData(0)
    for (let i=0;i<data.length;i++) data[i] = Math.random()-.5
    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = true
    wind = context.createBiquadFilter()
    wind.frequency.value = 530
    const breeze = context.createGain()
    breeze.gain.value = .32
    source.connect(wind).connect(breeze).connect(volume)
    source.start()
  }
  if (enabled && context.state !== 'running') context.resume()
  volume.gain.setTargetAtTime(enabled ? .48 : 0,context.currentTime,.05)
}

const chords = {
  start:[392,494,587,784], pass:[660,988], shield:[784,1175,1568],
  ping:[523,659], quiet:[440,330], loud:[], miss:[220,147], hit:[172,110,87],
  won:[392,494,587,784,988,1175], lost:[330,294,220,196]
}

export function sound(key) {
  if (!context) return
  wind.frequency.setTargetAtTime(key === 'quiet' ? 130 : 530,context.currentTime,.15)
  chords[key].forEach((freq,i) => {
    const osc = context.createOscillator()
    const envelope = context.createGain()
    osc.type = ['ping','hit'].includes(key) ? 'triangle' : 'sine'
    osc.frequency.value = freq
    const at = context.currentTime+i*.095
    envelope.gain.setValueAtTime(0,at)
    envelope.gain.linearRampToValueAtTime(.25,at+.016)
    envelope.gain.exponentialRampToValueAtTime(.0001,at+.86)
    osc.connect(envelope).connect(volume)
    osc.start(at)
    osc.stop(at+.9)
  })
}

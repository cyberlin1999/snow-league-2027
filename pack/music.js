function makeAudio(settings) {
  // Six arrangements of an original 16-bar theme. Numbers are MIDI notes.
  const parts = {
    menu: { bpm:106, shift:0,  swing:.09, bars:'ABCD', gain:.30, bells:true },
    0:    { bpm:119, shift:2,  swing:.03, bars:'CDAB', gain:.26, bells:true },
    1:    { bpm:143, shift:5,  swing:.02, bars:'DCBA', gain:.29, bells:true, gallop:true },
    2:    { bpm:83,  shift:-5, swing:.11, bars:'BADC', gain:.17, soft:true },
    3:    { bpm:124, shift:-2, swing:.12, bars:'ACBD', gain:.25, bells:true },
    4:    { bpm:90,  shift:-2, swing:.05, bars:'CBAD', gain:.17, soft:true },
    5:    { bpm:76,  shift:-5, swing:0, bars:'BDAC', gain:.12, soft:true }
  }
  // Bass, fifth (or alternate bass), three inner voices.
  const harmony = {
    C:[48,43,60,64,67], E:[40,47,59,64,67], A:[45,40,60,64,69],
    F:[41,48,60,65,69], G:[43,38,59,62,67], D:[38,45,60,65,69],
    B:[47,43,59,62,65], H:[40,47,59,62,68]
  }
  // Each bar is a chord followed by eight melody slots. Zero means rest.
  const song = {
    A:[
      ['C',76,0,79,76,72,0,0,74], ['G',71,74,79,0,0,0,76,74],
      ['A',72,0,76,79,81,0,79,76], ['E',71,0,0,0,67,0,69,71]
    ],
    B:[
      ['F',72,0,77,0,81,0,84,81], ['C',79,76,72,0,0,0,74,76],
      ['D',77,0,74,77,81,0,79,77], ['G',74,0,71,0,67,0,0,0]
    ],
    C:[
      ['A',81,0,84,81,76,0,0,72], ['H',71,0,76,0,80,0,83,80],
      ['F',81,0,77,81,84,0,81,77], ['B',79,0,74,0,71,0,0,74]
    ],
    D:[
      ['F',77,81,84,0,81,0,0,77], ['D',74,0,77,0,81,0,84,81],
      ['G',83,79,77,74,71,0,74,0], ['C',72,0,0,0,0,0,0,0]
    ]
  }
  let ctx, master, music, effects, sleigh, next=0, step=0, selected, band, deck
  const docHidden=()=>document.hidden
  const audible=()=>settings.music&&!settings.silent&&!docHidden()
  function node(bus, gain) {
    const v=ctx.createGain()
    v.gain.value=gain
    v.connect(bus)
    return v
  }
  function stereo(bus, pan) {
    if(!ctx.createStereoPanner)return bus
    const p=ctx.createStereoPanner()
    p.pan.value=pan
    p.connect(bus)
    return p
  }
  function play(source,bus,t,len,volume,attack) {
    const env=node(bus,0)
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(volume,t+attack)
    env.gain.exponentialRampToValueAtTime(.000025,t+len)
    env.gain.linearRampToValueAtTime(0,t+len+.015)
    source.connect(env)
    source.start(t)
    source.stop(t+len+.02)
  }
  function tone(bus,key,t,len,volume,wave='sine',attack=.009) {
    const osc=ctx.createOscillator()
    osc.type=wave
    osc.frequency.value=440*2**((key-69)/12)
    play(osc,bus,t,len,volume,attack)
  }
  function chime(bus,key,t,accent) {
    tone(bus,key,t,1.15,.15*accent)
    tone(bus,key+12,t,.58,.037*accent)
    tone(bus,key+27.7,t,.18,.014*accent,'sine',.002)
  }
  function buildBells() {
    // A brief metallic jingle, created once and reused with tiny pitch variations.
    const clip=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.23),ctx.sampleRate)
    const samples=clip.getChannelData(0)
    for(let i=0;i<samples.length;i++) {
      const t=i/ctx.sampleRate
      let v=0
      for(const f of [3420,4100,4830,6500,7120])v+=Math.sin(Math.PI*2*f*t)*.12
      samples[i]=v+(Math.random()-.5)*.31
    }
    return clip
  }
  function jingle(t,volume) {
    const source=ctx.createBufferSource()
    source.buffer=sleigh
    source.playbackRate.value=.96+Math.random()*.07
    play(source,deck.right,t,.19,volume,.004)
  }
  function newTrack(id) {
    selected=id
    band=parts[id]||parts.menu
    const now=ctx.currentTime
    if(deck) {
      const old=deck.out
      old.gain.setTargetAtTime(0,now,.025)
      setTimeout(()=>old.disconnect(),280)
    }
    const out=node(music,1)
    deck={out,left:stereo(out,-.22),right:stereo(out,.22)}
    step=0
    next=now+.025
  }
  function measure(t) {
    const i=step%8, bar=Math.floor(step/8)%16, pass=Math.floor(step/128)%4
    const [chord,...notes]=song[band.bars[Math.floor(bar/4)]][bar%4]
    const [bass,alt,...triad]=harmony[chord]
    const key=note=>note+band.shift
    const beat=60/band.bpm
    const {out,left,right}=deck
    const {soft,gallop}=band
    const light=soft||pass===2
    const hit=t+(i%2?band.swing*beat:0)
    if(i===0||i===4) {
      tone(out,key(i===0?bass:alt),t,beat*1.75,light?.14:.20,'triangle',.018)
    }
    if(light) {
      if(i%2===0)tone(left,key(triad[[0,1,2,1][i/2]]),hit,1.25,.092,'sine',.037)
    } else if(i===2||i===6) {
      triad.forEach((n,j)=>tone(left,key(n),hit+j*.009,beat*.96,.057,'triangle'))
    }
    if(band.bells&&!light) {
      if(i%2===0)jingle(hit,i===2||i===6?.056:.034)
      else if(gallop||i===7&&bar%2===1)jingle(hit,.026)
    }
    if(gallop&&i%2===1) {
      tone(right,key(triad[i===3||i===7?2:0]+12),hit,.26,.052)
    }
    const n=notes[i]
    if(n&&(!soft||i%2===0||i===7&&bar%4===3)) {
      const voice=pass%2?left:right
      if(soft)tone(voice,key(n),hit,1.58,.11,'sine',.033)
      else chime(voice,key(n),hit,(i%2?.75:.92)*(light?.78:1))
      if(pass%2&&i===0)tone(right,key(n-12),hit+.035,1,.058,'triangle')
    } else if(!n&&!soft&&i===6&&bar%2===1) {
      chime(left,key(triad[2]+12),hit,.48)
    }
    step++
    next+=beat/2
  }
  function schedule() {
    if(!ctx||ctx.state!=='running'||!audible())return
    if(next<ctx.currentTime)next=ctx.currentTime+.024
    while(next<ctx.currentTime+.18)measure(next)
  }
  function mix() {
    if(!ctx)return
    const track=settings.track??'menu'
    if(track!==selected)newTrack(track)
    const now=ctx.currentTime
    const adjust=(bus,target)=>{
      bus.gain.cancelScheduledValues(now)
      if(!target)bus.gain.setValueAtTime(0,now)
      else bus.gain.setTargetAtTime(target,now,settings.duck?.014:.08)
    }
    adjust(music,audible()?band.gain*(settings.duck?.065:1):0)
    adjust(effects,settings.sound&&!docHidden()?(settings.duck?.42:1):0)
    schedule()
  }
  function start() {
    if(!window.AudioContext)return
    if(!ctx) {
      ctx=new AudioContext()
      master=node(ctx.destination,.50)
      music=node(master,0)
      effects=node(master,0)
      sleigh=buildBells()
      document.addEventListener('visibilitychange',mix)
      setInterval(schedule,70)
    }
    if(ctx.state==='suspended')ctx.resume().then(mix).catch(()=>{})
    mix()
  }
  const sounds={tap:[76],tick:[72],begin:[79,84],hit:[84,88,91],miss:[48,43],end:[79,76,72],win:[72,76,79,84,88,91,96]}
  function fx(kind) {
    if(!ctx||!settings.sound||docHidden()||!sounds[kind])return
    const t=ctx.currentTime+.003
    sounds[kind].forEach((n,i)=>{
      const at=t+i*(kind==='hit'?.06:kind==='miss'?.08:.115)
      if(kind==='win'||kind==='begin')chime(effects,n,at,1.35)
      else if(kind==='miss')tone(effects,n,at,.23,.14,'triangle')
      else if(kind==='tap')tone(effects,n,at,.13,.115)
      else tone(effects,n,at,kind==='tick'?.30:.49,.20)
    })
    if(kind==='win') {
      for(const k of [48,60,64,67,72])tone(effects,k,t+.68,1.65,.078,'triangle',.028)
    }
  }
  return {start,mix,fx}
}

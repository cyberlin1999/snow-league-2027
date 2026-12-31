// The host owns the round clock, inputs, pause and scoring. No timers or listeners here.
function createSled(canvas, level, seed, award, cost) {
  'use strict'
  const W = 1600, H = 720, TAU = Math.PI * 2
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
  const difficulty = clamp(level | 0, 0, 2)
  const { sin, cos, abs, max, min, PI } = Math
  const slowMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const main = canvas.getContext('2d')
  let g = main

  // Independent streams prevent extra effects or different scores changing the course.
  function random(initial) {
    let s = initial >>> 0
    return () => {
      s = (s + 0x6D2B79F5) | 0
      let a = Math.imul(s ^ s >>> 15, s | 1)
      a ^= a + Math.imul(a ^ a >>> 7, a | 61)
      return ((a ^ a >>> 14) >>> 0) / 4294967296
    }
  }
  const course = random(seed), fx = random(seed ^ 0x4a8ca4), scenery = random(2077)
  function layer(w, h, draw, x = 0, y = 0) {
    const prev = g
    const image = document.createElement('canvas')
    image.width = w
    image.height = h
    g = image.getContext('2d')
    g.translate(x, y)
    draw()
    g = prev
    return image
  }
  function style(fill, stroke, width) {
    if (fill) { g.fillStyle = fill; g.fill() }
    if (stroke) {
      g.lineCap = g.lineJoin = 'round'
      g.strokeStyle = stroke
      g.lineWidth = width
      g.stroke()
    }
  }
  function path(d, fill, stroke, width = 2) {
    const p = new Path2D(d)
    if (fill) { g.fillStyle = fill; g.fill(p) }
    if (stroke) {
      g.lineCap = g.lineJoin = 'round'
      g.strokeStyle = stroke
      g.lineWidth = width
      g.stroke(p)
    }
  }
  function ellipse(x, y, w, h, fill, stroke, width = 1, rot = 0) {
    g.beginPath()
    g.ellipse(x, y, w, h, rot, 0, TAU)
    style(fill, stroke, width)
  }
  function rect(x, y, w, h, r, fill, stroke, width = 1) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    style(fill, stroke, width)
  }
  function gradient(p, colors) {
    colors.forEach((c, i) => p.addColorStop(i / (colors.length - 1), c))
    return p
  }
  const vertical = (a, b, ...colors) => gradient(g.createLinearGradient(0, a, 0, b), colors)
  const halo = (x, y, r, ...colors) => gradient(g.createRadialGradient(x, y, 0, x, y, r), colors)
  const starShape = new Path2D('M0 -1 Q0 0 .8 0 Q0 0 0 1 Q0 0 -.8 0 Q0 0 0 -1Z')
  function sparkle(x, y, r, fill) {
    g.save()
    g.translate(x, y)
    g.scale(r, r)
    g.fillStyle = fill
    g.fill(starShape)
    g.restore()
  }
  // All lighting, ripples and texture are baked once. Never read back the frame buffer.
  const detail = random(202712)
  function glow(x, y, w, h, color) {
    g.save()
    g.translate(x,y)
    g.scale(w,h)
    g.fillStyle=halo(0,0,1,color,color.slice(0,7)+'00')
    g.fillRect(-1,-1,2,2)
    g.restore()
  }
  function bulb(x, y, r, color) {
    glow(x,y,7*r,7*r,color+'7c')
    ellipse(x,y,r*1.35,r*1.45,color)
    ellipse(x,y,r*.72,r*.85,'#fffeeb')
  }
  function northernLights() {
    glow(812,111,660,130,'#d15bfd88')
    glow(340,18,515,124,'#00dbffc8')
    g.save()
    g.globalCompositeOperation='lighter'
    for (let n=0;n<2;n++) {
      const tint = n ? '#58e6ff' : '#68ffb8'
      for (let x=0;x<W;x+=3) {
        const y=45+29*sin(.009*x+n*1.4)+22*sin(.003*x+2*n)+8*cos(x*.031)
        const alpha=.37+.28*cos(x*.012+n)+detail()*.28
        g.globalAlpha=alpha
        g.fillStyle=vertical(y-104,y+17,tint+'00',tint+'14',tint+'32',tint+'00')
        g.fillRect(x,y-104,3.1,121)
      }
    }
    g.restore()
  }
  function shoreLights() {
    for (const [x,w] of [[340,93],[445,53],[592,78],[702,72],[924,86],[1024,77],[1163,60],[1324,88]]) {
      for (const u of [x,x+w]) {
        rect(u-1.5,123,3,34,1,'#242860')
        rect(u-4,122,8,3,1,'#b8dcff')
      }
      g.beginPath();g.moveTo(x,126);g.quadraticCurveTo(x+w*.5,150,x+w,126)
      style(null,'#312456',1.2)
      for (let i=0;i<=8;i++) {
        const t=i/8
        bulb(x+t*w,128+48*t*(1-t),1.75,['#ffb744','#ff6971','#ffe564','#70f9d8'][i%4])
      }
    }
  }
  function frozenLake() {
    // Invert a strip of the shore on the ice, broken up by progressively larger refraction bands.
    const field=g.canvas
    const bank=layer(W,166,()=>g.drawImage(field,0,0))
    g.save()
    g.translate(0,166)
    g.scale(1,-1)
    for (let y=0;y<160;) {
      const h=1+Math.floor(detail()*4)
      g.globalAlpha=.3*(1-y/160)**1.5
      g.drawImage(bank,0,166-y-h,W,h,(detail()-.5)*(2+y*.25),-y-h,W,h)
      y+=h
    }
    g.restore()
    glow(1242,277,125,180,'#f7ddff5c')
    glow(270,235,334,280,'#52f2e850')
    glow(819,578,643,364,'#2988ff7a')
    glow(0,604,702,349,'#5f44d147')
    for (let i=0;i<100;i++) {
      const depth=detail(), x=1242+(detail()-.5)*(93+depth*112)
      ellipse(x,196+depth*212,detail()*28+1,.4+detail(),depth>.66?'#affaff4a':'#ffefc275')
    }
    // Small frozen bubbles and figure-skate cuts. Low contrast keeps the playing field legible.
    for (let i=0;i<65;i++) {
      const x=detail()*W, y=190+detail()*510, n=3+detail()*8
      for (let j=0;j<n;j++) {
        const r=1+detail()*3
        ellipse(x+detail()*44,y+detail()*14,r,r*.55,'#b2eeff18','#e8ffff30',.75)
      }
    }
    for (let i=0;i<45;i++) {
      const x=detail()*W, y=206+detail()*506
      const a=45+detail()*160,b=24+detail()*57, tilt=detail()*.5-.25
      const start=detail()*TAU, end=start+.65+detail()*2.4
      for (const d of [0,2.4]) {
        g.beginPath()
        g.ellipse(x,y,a+d,b+d,tilt,start,end)
        style(null,d?'#17377e38':'#caebff36',1.25)
      }
    }
    for(let i=0;i<3800;i++) {
      const x=detail()*W,y=174+detail()*526
      g.fillStyle=detail()>.28?'#a2edff1b':'#f1ffff34'
      g.fillRect(x,y,.8+detail()**4*11,.7+detail())
    }
  }
  function pine(x, y, h, dark, snow) {
    g.save()
    g.translate(x, y)
    g.scale(h / 100, h / 100)
    path('M-3 0 V-20 H3 V0Z', dark)
    for (let i = 0; i < 3; i++) {
      const base = -9 - i * 25
      const w = 29 - i * 7
      g.beginPath()
      g.moveTo(-w, base)
      g.quadraticCurveTo(-w * .4, base - 14, 0, base - 41)
      g.quadraticCurveTo(w * .4, base - 14, w, base)
      g.quadraticCurveTo(0, base + 9, -w, base)
      style(dark)
      g.beginPath()
      g.moveTo(-w * .8, base - 6)
      g.quadraticCurveTo(-w * .4, base - 17, 0, base - 41)
      g.quadraticCurveTo(w * .4, base - 17, w * .8, base - 6)
      g.quadraticCurveTo(w * .4, base - 4, w * .22, base - 10)
      g.quadraticCurveTo(0, base - 2, -w * .22, base - 9)
      g.quadraticCurveTo(-w * .34, base - 3, -w * .8, base - 6)
      style(snow)
      if(h>68){
        g.save()
        g.translate(0,base)
        g.scale(w/25,1)
        path('M-18 -9 Q-5 -27 0 -41 Q4 -20 15 -10 Q0 -26 -3 -15 L-7 -20Z','#f3feffe0')
        path('M-24 0 Q-5 5 0 -2 Q9 5 24 0 Q6 10 -24 0Z','#341b6250')
        if(h>90)for(const side of [-1,1])bulb(side*15,-2,1.9,i%2?'#ff7951':'#ffc261')
        g.restore()
      }
    }
    g.restore()
  }
  function cottage(x, y, size) {
    g.save()
    g.translate(x, y)
    g.scale(size, size)
    rect(13, -47, 7, 25, 1, '#47295e')
    rect(12, -48, 9, 3, 1, '#e9f6ff')
    path('M16 -54 C27 -59 6 -64 26 -72',null,'#fffaff3b',5)
    path('M-28 0 V-22 L-13 -41 H15 L30 -22 V0Z', '#843e52')
    path('M0 0 V-24 L15 -42 L30 -24 V0Z', '#512b58')
    path('M-35 -21 L-15 -45 H16 L-2 -21Z', '#a2c9fc')
    path('M-34 -19 L-15 -43 H16 L34 -20 M-2 -20 L16 -43', null, '#ecfaff', 5)
    for(let x=-29;x<1;x+=6)bulb(x,-17,1.15,'#ffbc57')
    for (const [u, v] of [[-18, -10], [-7, -10], [13, -10], [15, -25]]) {
      ellipse(u, v, 16, 16, halo(u, v, 16, '#ffba4cba', '#ff962a00'))
      rect(u - 2.7, v - 4, 5.4, 8, .6, '#ffe58a')
      rect(u-.55,v-4,1.1,8,0,'#c76531')
      rect(u-3,v-.75,6,1,0,'#c76531')
    }
    path('M-30 0 Q0 -5 32 0', null, '#d9eeff', 4)
    g.restore()
  }
  function landscape() {
    // Distant mountains, a village on the shore and the lit ice below.
    rect(0, 0, W, 194, 0, vertical(0, 188, '#051345', '#282d93', '#c573cc', '#ffba91'))
    northernLights()
    for (let i = 0; i < 90; i++) {
      const x = scenery() * W, y = scenery() * 104, r = .4 + scenery() * 1.3
      ellipse(x, y, r, r, '#f4f7ffb8')
    }
    glow(1242,58,87,87,'#ffed98cd')
    ellipse(1242, 57, 180, 150, halo(1242, 57, 175, '#fffbb470', '#aea1ff36', '#92c9ff00'))
    ellipse(1242, 57, 36, 36, vertical(20, 90, '#fffff6', '#fff0bc'))
    ellipse(1259, 45, 7, 7, '#ffd89977')
    ellipse(1244, 41, 3, 3, '#ffd89955')
    ellipse(1258, 60, 4, 4, '#ffd89966')
    for (let i = 0; i < 9; i++) {
      g.save()
      g.translate([-67, 180, 362, 564, 715, 930, 1080, 1400, 1600][i], 171)
      g.scale(.8 + scenery() * .68, [.91, 1.3, .94, .66, .9, .65, 1.06, 1.14, .98][i])
      path('M-194 0 L-110 -48 L-81 -53 L-31 -90 L-25 -89 L0 -105 L46 -72 L70 -68 L160 0Z',
        vertical(-103, 0, '#7268bf', '#4458a2'))
      path('M0 -105 L46 -72 L70 -68 L160 0 L34 -27 L20 -63 L4 -78 L-10 -73Z', '#393f8c')
      path('M-81 -53 L-31 -90 L-25 -89 L0 -105 L46 -72 L70 -68 L107 -40 L44 -65 L28 -63 L0 -92 L-19 -66 L-27 -73Z', '#cbd5ff')
      path('M-79 -53L-31 -90 -25 -89 0 -105 -5 -98 -52 -65 -42 -77Z','#ffedff')
      path('M-9 -79L-28 -50 -20 -67 -63 -25 -26 -68 -50 -53 -28 -75Z M17 -73L42 -48 25 -55Z','#a8acff92')
      g.restore()
    }
    path('M0 109 Q340 137 555 114 T1080 107 T1600 120 V199 H0Z', '#314792')
    for (let i = 0; i < 166; i++) {
      const x = i * 10
      pine(x, 154, 22 + 20 * scenery() + 11 * cos(x * .025), '#2d4281', '#5466ba')
    }
    path('M0 145 Q247 127 508 143 T911 143 T1326 138 T1600 137 V200 H0Z', '#addbff')
    for (const [x, y, s] of [[127,158,.8],[191,156,1.18],[319,156,.67],[514,152,.67],[556,155,.87],[801,155,.59],[1194,152,.78],[1287,151,1.02],[1350,154,.71],[1510,151,.91]]) {
      cottage(x,y,s)
    }
    for (const center of [60, 260, 420, 659, 863, 999, 1120, 1408, 1550]) {
      for (let i = 0; i < 9; i++) {
        pine(center + (scenery() - .5) * 98, 160 + scenery() * 4, 25 + scenery() * 54,
          '#12326c', '#719bdc')
      }
    }
    shoreLights()
    path('M0 154 Q78 166 172 158 T427 155 T850 158 T1154 152 T1600 154 V204 H0Z',
      vertical(155,166,'#fbfaff','#b4c8ff'))
    rect(0, 166, W, H, 0, vertical(166, H, '#8cbdf8', '#3974bc', '#2757b8', '#3761b7', '#1a3985'))
    frozenLake()
    for (let i = 0; i < 620; i++) {
      const x = scenery() * W, t = scenery() ** 2, y = 167 + t * (H - 167)
      const sz = 2 + (8 + t * 45) * scenery() ** 2
      ellipse(x, y, sz, .3 + scenery() * 1.6, scenery() > .48 ? '#cffaff31' : '#11287a25')
    }
    for (const x of [138, 186, 320, 537, 801, 1194, 1287, 1350, 1510]) {
      for (let i = 0; i < 32; i++) {
        const u = scenery()
        ellipse(x + (scenery() - .5) * (44 + u * 53), 169 + u * u * 86,
          2 + scenery() * 11, .5 + scenery() * 1.35, '#ffe8a74a')
      }
    }
    for (const side of [false, true]) {
      g.save()
      if (side) { g.translate(W, 0); g.scale(-1, 1) }
      path('M0 160 Q36 157 73 164 T279 166 Q136 181 101 174 T0 201Z', '#e1f4ff')
      pine(72, 173, 99, '#152c69', '#8cb9fb')
      pine(10, 186, 201, '#14245b', '#a9ceff')
      pine(40, 187, 119, '#10265a', '#d7edff')
      g.restore()
    }
    // Warm festoon lamps in the foreground, well above the skating lane.
    // Bake both the wire and all the little pools of light into the scenery.
    for(const side of [1,-1]){
      g.save()
      g.translate(side===1?0:W,0)
      g.scale(side,1)
      path('M-20 -6 Q143 85 332 -12',null,'#031441',3)
      for(let j=0;j<8;j++){
        const u=(j+.47)/8,x=-20+326*u+26*u*u,y=-6+182*u-188*u*u
        g.save();g.translate(x,y);g.rotate(.2*cos(j))
        rect(-3,0,6,7,2,'#73452b','#ffcd71',1)
        glow(0,11,27,27,j%3===1?'#ff5568cc':'#ffc346dd')
        ellipse(0,11,5,7,vertical(4,18,'#ffffef',j%3===1?'#ff544f':'#ffbe32'))
        ellipse(-1,9,1.8,3,'#ffffff')
        g.restore()
      }
      g.restore()
    }
    // Soft falloff on the ice only. Sprites and warning signs stay bright.
    rect(0,167,W,H-167,0,halo(W*.5,320,900,'#0e176600','#0b195509','#0c11425e'))
  }
  function snowBank(){
    path('M0 675 Q72 677 198 697 T587 703 T952 704 T1382 701 Q1537 675 1600 681 V720 H0Z', '#9bcaff')
    path('M0 682 Q72 677 198 699 T587 707 T952 707 T1382 704 Q1537 675 1600 685 V720 H0Z',
      vertical(680, 720, '#f0fdff', '#c2ddfc'))
    for(let i=0;i<180;i++){
      const x=detail()*W,y=718-detail()*7-24*(abs(x-800)/800)**6
      ellipse(x,y,1+detail()*2,1.5,'#ffffffac')
    }
  }

  const palette = [
    ['#ff8293', '#ed2457', '#a30e54', '#ffef7a', '#fc9f11'],
    ['#bf99ff', '#9541db', '#4c188f', '#ffe877', '#ff922e'],
    ['#6bffe7', '#00bcaf', '#007185', '#fff39e', '#ffbd22'],
    ['#ffdf5d', '#ff9e18', '#d95b0a', '#ff7b91', '#e70b45']
  ]
  function parcel([light, base, dark, bow, edge]) {
    const fill = vertical(-26, 41, light, base, dark)
    const silk = vertical(-49, -17, bow, edge)
    glow(0,-1,78,81,light+'c9')
    rect(-36, -23, 72, 65, 7, fill, '#fff7cd', 3.5)
    path('M17 40 L23 -9 H34 V33 Q34 40 30 40Z','#2900464f')
    path('M-31 -5 V31 Q-31 36 -27 36',null,'#fff4fb7b',2.5)
    for(const x of [-25,-13,13,25]){
      for(let y=1;y<=38;y+=10)ellipse(x,y,1.25,1.25,'#ffffff64')
    }
    rect(-32, 27, 64, 11, 4, '#52005920')
    for (let i = -1; i <= 1; i += 2) {
      sparkle(i * 23, 12, 5, '#fffce39c')
      sparkle(i * 15, 26, 3, '#fffce39c')
    }
    rect(-7, -16, 14, 57, 1, vertical(-8, 43, bow, edge))
    rect(-6,-9,2.5,48,1,'#ffffbca9')
    rect(-36, -15, 72, 8, 2, '#2103473b')
    rect(-41, -32, 82, 22, 5, vertical(-32,-10, light, base), '#fffcdf', 3)
    path('M-37 -23 Q-37 -28 -33 -28 H2 M16 -28 H31',null,'#fff7f4a6',3)
    rect(-8, -31, 16, 20, 1, bow)
    for (const dir of [-1,1]) {
      g.save();g.scale(dir,1)
      path('M1 -32 C9 -73 54 -48 19 -33 Q14 -31 1 -32Z', silk, '#fffbd5', 2.4)
      path('M7 -34 Q20 -48 22 -41 Q24 -35 7 -34Z', dark)
      path('M4 -34 Q11 -24 25 -22 L21 -33 L29 -36 Q17 -35 8 -38Z', bow)
      g.restore()
    }
    ellipse(0, -35, 9, 8, silk, '#fff7bb', 2)
    ellipse(-3,-38,3,2,'#fffce5')
  }
  function hazard() {
    glow(0,38,88,19,'#03183bcc')
    path('M-61 37Q-39 33 64 37L34 51-12 54Z','#0e327648')
    path('M-68 34 Q-68 11 -45 11 Q-40 -29 -9 -21 Q23 -29 29 2 Q61 2 66 32 Q5 49 -68 34Z',
      vertical(-22, 44, '#faffff', '#cceeff', '#68a6eb'), '#183c8b', 3)
    path('M-60 22 Q-53 12 -45 13 Q-38 -16 -15 -14', null, '#ffffff', 7)
    rect(-5, -31, 10, 53, 3, '#643653')
    rect(-4, -26, 4, 44, 2, '#cc8052')
    path('M-4 -62 Q0 -69 5 -62 L34 -10 Q39 -2 31 0 H-32 Q-40 -2 -34 -10Z',
      vertical(-66,1,'#ff7563','#ff1639','#b10c3e'), '#571937', 3)
    path('M-29 -14 L-4 -59 Q0 -69 5 -59',null,'#ffd8c7',2)
    path('M-9 -55 Q-4 -72 3 -65 Q9 -63 11 -54 L3 -57 Q-1 -54 -2 -57Z','#fff')
    path('M0 -54 L26 -8 H-26Z', '#fff9df')
    rect(-3.7, -39, 7.4, 17, 3, '#c41537')
    ellipse(0, -16, 3.8, 3.8, '#c41537')
    path('M-35 30 Q-32 15 -7 16 Q1 6 19 12 Q32 15 34 27', vertical(9, 32, '#fff', '#a0ccff'))
    ellipse(-60, 37, 9, 6, '#d7f5ff')
    ellipse(46, 31, 11, 7, '#dfecff')
    for(const [x,y,r] of [[-73,30,5],[72,39,4],[52,43,4],[-42,40,3],[-27,42,4],[36,12,4]]){
      ellipse(x,y,r,r,vertical(y-r,y+r,'#fff','#a1c9ff'))
    }
    for(let j=0;j<27;j++){
      const x=(detail()-.5)*104,y=23+detail()*12
      ellipse(x,y,.6+detail(),.8,'#fffcefce')
    }
  }
  function sleigh() {
    const gold = vertical(7, 59, '#fff79b', '#ff9920', '#ffdf5c')
    const lacquer = vertical(4, 42, '#ff6671', '#e8144c', '#9f0943')
    path('M-72 55 H49 Q72 55 78 38 M-36 42 L-44 55 M33 41 L42 54', null, '#491d44', 10)
    path('M-72 55 H49 Q72 55 78 38 M-36 42 L-44 55 M33 41 L42 54', null, gold, 6)
    path('M-72 52 H49 Q71 53 77 38', null, '#fffaa4', 2)
    path('M-69 -3 Q-73 -14 -53 -7 Q-38 9 -10 9 H34 Q54 6 60 -5 L70 0 Q63 41 35 44 H-36 Q-54 44 -61 24Z',
      lacquer, '#661343', 3)
    path('M-62 -6 Q-34 19 12 13 Q46 13 62 -4 M-53 33 Q-17 39 37 35 Q57 30 61 18', null, gold, 5)
    path('M-59 -6 Q-34 16 12 11 Q46 11 61 -6', null, '#ffffc8', 2)
    path('M-57 5Q-40 18 -24 17 L-42 29 Q-53 23 -57 5Z','#ffe5ce80')
    path('M18 27 Q30 17 45 17 Q54 19 46 25 T31 23 M-17 29 Q-41 36 -44 22',null,'#ffc95b',1.7)
    for (const x of [-65, 66]) {
      ellipse(x, -5, 9, 9, gold, '#ffef9f', 2)
      ellipse(x - 2, -8, 3, 2, 'white')
    }
    path('M0 12 L4 20 13 21 6 27 8 36 0 31 -8 36 -6 27 -13 21 -4 20Z', '#ffeb61', '#fff6ba', 1.8)
    for (const x of [-32, 32]) sparkle(x, 24, 7, '#fff897')
    for (const x of [-65,66])glow(x,-4,22,22,'#fff42b66')
  }
  function passenger() {
    const feather = vertical(-76, 14, '#283268', '#0c173b', '#171539')
    ellipse(0,-1,39,36,feather)
    ellipse(8,-3,27,29,'#edf4ff')
    path('M-20 -20 Q-73 -15 -52 15 Q-44 21 -26 1Z', feather)
    path('M28 -17 Q57 -31 62 -19 Q68 -7 36 7Z',feather)
    ellipse(2,-42,46,44,feather,'#81defad1',2)
    path('M-41 -49 Q-47 -20 -21 -12 L-39 -23Z','#329dd360')
    path('M-32 -30 Q-32 -66 -10 -65 Q1 -66 10 -56 Q23 -70 34 -59 Q48 -49 43 -28 Q39 -7 10 -6 Q-25 -5 -32 -30Z',
      vertical(-48, -2, '#ffffff', '#d5eafe'))
    glow(-17,-28,14,9,'#ff7580c4')
    glow(36,-28,10,7,'#ff7580c4')
    ellipse(14, -29, 10, 7, '#de5a18')
    path('M4 -30 Q15 -42 25 -31 Q14 -24 4 -30Z', '#ffbf21', '#cd5017', 1.4)
    path('M-39 -17 Q-17 -4 37 -13 Q50 -5 33 4 Q0 14 -37 0 Q-44 -5 -39 -17Z',
      vertical(-18, 8, '#57fff2', '#07caba', '#01859c'), '#103879', 2)
    path('M-26 -11 L-28 3 M-10 -8 L-10 6 M9 -8 L9 6 M26 -10 L27 3', null, '#affdeb', 5)
    path('M-43 -67 C-73 -69 -62 -29 -72 -31 Q-91 -86 -42 -97 Q7 -120 39 -73Z',
      vertical(-103,-64,'#ff8794','#fc2141','#ae093d'), '#79214a', 2)
    path('M-69 -70Q-58 -95 -18 -98 M-36 -82Q-24 -99 -7 -102',null,'#ffdfd763',4)
    path('M-68 -52 Q-65 -83 -35 -78 L-22 -93Q-38 -88 -68 -52Z','#8d144463')
    path('M-43 -65 Q-6 -82 36 -65', null, '#cbdaf9', 20)
    path('M-42 -68 Q-6 -84 36 -68', null, '#ffffff', 15)
    for(let i=0;i<38;i++){
      const x=detail()*79-42
      ellipse(x,-76+x*x*.005+(detail()-.5)*15,3.1,3.1,'#f6faffcf')
    }
    ellipse(-71, -35, 14, 14, vertical(-49,-21,'white','#bed5ff'))
    ellipse(-75,-40,6,5,'#ffffff')
  }
  const background = layer(W, H, landscape)
  const foreground = layer(W, 48, snowBank,0,-672)
  const gifts = palette.map(colors => layer(160, 162, () => parcel(colors), 80, 81))
  const mound = layer(180, 134, hazard, 90, 73)
  const rails = layer(180, 96, sleigh, 90, 24)
  const bird = layer(190, 166, passenger, 95, 118)
  // Half-resolution, upside-down sprites with a fading mask read as reflections, not targets.
  function reflection(w,h,draw) {
    return layer(w/2,h/2,()=>{
      g.save();g.scale(.5,-.28);g.translate(w/2,0);draw();g.restore()
      g.globalCompositeOperation='destination-in'
      g.fillStyle=vertical(0,h/2,'#fff7','#fff3','#fff0')
      g.fillRect(0,0,w/2,h/2)
      g.globalCompositeOperation='destination-out'
      for(let i=0;i<9;i++)g.fillRect(detail()*w*.27,detail()*h*.5,w*.22,1)
    })
  }
  const mirroredGifts=gifts.map(sprite=>reflection(160,60,()=>g.drawImage(sprite,-80,-125)))
  const mirroredMound=reflection(180,60,()=>g.drawImage(mound,-90,-116))
  const mirroredBird=reflection(200,98,()=>{
    g.drawImage(bird,-97,-177)
    for(const x of [-8,24])ellipse(x,-101,5.8,8,'#110f32')
    g.drawImage(rails,-90,-80)
  })
  const shadow = layer(200,44,()=>glow(100,22,100,22,'#051449be'))
  const iceTrack = layer(90,30,()=>glow(45,15,45,15,'#6ef6ff89'))

  const stars = Array.from({length: 19}, () => ({
    x: scenery() * W, y: scenery() * 90, p: scenery() * TAU, size: 3 + scenery() * 5
  }))
  const snow = Array.from({length: 108}, () => ({
    x: W * scenery(), y: H * scenery(), speed: 14 + scenery() * 41
  }))
  const state = {x:800, y:440, vx:0, vy:0, facing:1, slow:0, happy:0}
  const pressed = new Set()
  let aimY = null, time = 0, nextGift = 0, trailClock = 0
  let previousColor = 0
  const objects = [], particles = [], skid = []
  const left = 92, right = W - 92, top = 258, bottom = 629
  const pace = [1.55, 1.37, 1.18][difficulty]
  const lifetime = [6.1, 4.85, 3.8][difficulty]
  const reach = [110, 94, 86][difficulty]
  const cells = []
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 6; column++) {
      cells.push({x:150 + column * 260, y:top + row * 185, ready:0})
    }
  }
  // One drift per column at most. The middle lane always has a way past
  // the two flanking rows. Keep the start and both opening gifts clear.
  const usedColumns = new Set()
  const driftRows = [0,2]
  if (difficulty) {
    const outer = course() < .5 ? 0 : 2
    driftRows.push(1, outer)
    if (difficulty === 2) driftRows.push(2 - outer)
  }
  for (const row of driftRows) {
    const choices = [0,1,2,3,4,5].filter(c =>
      !usedColumns.has(c) && !(row === 1 && (c === 2 || c === 3)) && !(row === 0 && c === 1))
    const column = choices[Math.floor(course() * choices.length)]
    usedColumns.add(column)
    const cell = cells[6 * row + column]
    cell.ready = Infinity
    objects.push({drift:true, x:cell.x, y:cell.y, triggered:false})
  }
  function spawn(index, at) {
    const available = cells.filter(c => c.ready <= at)
    const c = index !== null ? cells[index] : available[Math.floor(available.length * course())]
    c.ready = at + lifetime + .4
    // No automatic pickups at the starting point, even with the easy hit radius.
    const spread = c.y === top + 185 && abs(c.x - 800) === 130 ? 28 : 76
    const x = c.x + (course() - .5) * spread
    const y = clamp(c.y + (course() - .5) * 49, top, bottom)
    previousColor = (previousColor + 1 + Math.floor(course() * 3)) % 4
    objects.push({x, y, color:previousColor, birth:at, end:at + lifetime, phase:course() * TAU})
  }
  spawn(9,-.65)
  spawn(1,-.25)
  nextGift = pace * .65

  function effect(x, y, good) {
    const colors = good ? ['#faffb3','#ffcb39','#ff8b2c','#ffffff'] : ['#fff','#c3f6ff','#84cfff']
    for (let i = 0; i < (slowMotion ? 5 : 19); i++) {
      const a = fx() * TAU, speed = 85 + fx() * 185
      particles.push({x, y, vx:cos(a)*speed, vy:sin(a)*speed-90, size:4+fx()*7,
        color:colors[i%colors.length], life:.48 + fx() * .23, t:0, good})
    }
    particles.push({x, y:y-40, vx:0, vy:-95, text:good ? '+1' : cost ? '−'+cost+' с' : 'Сугроб!', life:.72, t:0, good})
  }
  function step(dt) {
    time += dt
    if (time >= nextGift) {
      spawn(null, nextGift)
      nextGift += pace
    }
    const s = state
    s.happy = max(0, s.happy - dt)
    s.slow = max(0, s.slow - dt)
    const speed = s.slow ? .32 : 1
    const ax = Number(pressed.has('KeyD')) - Number(pressed.has('KeyA'))
    const ay = Number(pressed.has('KeyF')) - Number(pressed.has('KeyR'))
    if (ax) s.facing = ax
    const wishY = aimY === null ? ay * 475 : clamp((aimY - s.y) * 10, -475, 475)
    s.vx += (ax * 625 * speed - s.vx) * (1 - Math.exp(-dt * (ax ? 12 : 17)))
    s.vy += (wishY * speed - s.vy) * (1 - Math.exp(-dt * (aimY === null ? 16 : 26)))
    s.x = clamp(s.x + s.vx * dt, left, right)
    s.y = clamp(s.y + s.vy * dt, top, bottom)
    if (s.x === left || s.x === right) s.vx = 0
    if (s.y === top || s.y === bottom) s.vy = 0
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i]
      if (o.end <= time) { objects.splice(i, 1); continue }
      const dx = s.x - o.x, dy = s.y - o.y
      if (o.drift) {
        const distance = (dx / 99) ** 2 + (dy / 69) ** 2
        if (distance > 1.5) o.triggered = false
        if (distance < 1 && !o.triggered && s.slow === 0) {
          o.triggered = true
          s.slow = 1
          effect(o.x, o.y, false)
          award(0)
        }
      } else if (time - o.birth > .16 && (dx / reach) ** 2 + (dy / (reach * .88)) ** 2 < 1) {
        effect(o.x, o.y, true)
        s.happy = .33
        objects.splice(i, 1)
        award(1)
      }
    }
    trailClock += dt
    if (trailClock > .024 && abs(s.vx) + abs(s.vy) > 38) {
      skid.push({x:s.x, y:s.y+51, t:time})
      trailClock = 0
    }
    while (skid.length && time - skid[0].t > .54) skid.shift()
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.t += dt
      if (p.t >= p.life) { particles.splice(i,1); continue }
      if (!p.text) p.vy += 450 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
  }
  function drawGift(o) {
    g.save()
    g.translate(o.x, o.y)
    const left = o.end - time
    const scale = clamp((time - o.birth) * 6, .01, 1)
    const pulsing = !slowMotion && left < 1.2
    const bounce = slowMotion ? 0 : sin(time * 3.6 + o.phase)
    const color = pulsing ? '#ffb453' : '#fff493'
    g.globalAlpha = scale * (pulsing ? .76 + .24 * cos(time * 16) : 1)
    g.scale(scale, scale)
    g.drawImage(mirroredGifts[o.color],-80,44,160,60)
    ellipse(0, 47, 56, 14, '#113270a3')
    g.beginPath()
    g.ellipse(0, 46, 55, 14, 0, -.5 * PI, -.5 * PI + TAU * left / lifetime)
    style(null, color, 4)
    g.drawImage(gifts[o.color], -80, -84 + bounce * 4)
    sparkle(-51, -32, 9 + 3 * bounce, '#fff9a5')
    sparkle(44, -50, 5 - 2 * bounce, '#ffffff')
    g.restore()
  }
  function drawPlayer() {
    const s = state
    g.save()
    g.translate(s.x, s.y)
    g.scale(s.facing, 1)
    g.drawImage(mirroredBird,-100,54,200,98)
    g.drawImage(shadow,-100,34)
    if (!slowMotion) {
      g.translate(0, 1.75 * sin(time * 4) - (s.happy ? 7 * sin(s.happy * PI / .33) : 0))
      g.rotate(s.vy * .00018 + (s.slow ? .036 * sin(time * 35) : 0))
    }
    g.save()
    g.translate(-2, -4)
    g.rotate((s.slow ? -.12 : .05) + (slowMotion ? 0 : .033 * sin(time * 3)))
    const slip=slowMotion?0:Math.min(1,(abs(s.vx)+abs(s.vy))/550)
    g.save()
    g.translate(-31,-13)
    g.rotate(-.4+slip*.49+s.vy*.00038+slip*sin(time*18)*.12)
    g.scale(.68+.38*slip,1)
    path('M0 0C-23 0 -37 21 -64 7L-66 22C-41 36 -28 20 3 15Z','#04b7b6','#116891',2)
    path('M-23 8 L-24 18 M-38 13L-40 22 M-53 13L-56 23',null,'#abf6f6',5)
    g.restore()
    g.drawImage(bird, -95, -118)
    for (const x of [-6, 26]) {
      if (s.slow > .25 || s.happy > 0 || time % 3.5 > 3.36) {
        g.save()
        g.translate(x, -40)
        if (s.slow) g.rotate(PI)
        path('M-5 1 Q0 -7 5 1', null, '#15112d', 4)
        g.restore()
      } else {
        const look=slowMotion?0:clamp(s.vy/235,-1.7,1.7)
        ellipse(x, -42+look, 6.2, 8.6, '#110f32')
        ellipse(x, -40+look, 4.3, 5.6, '#234978')
        ellipse(x+.5, -42+look, 4.5, 5.5, '#070628')
        ellipse(x + 1.5, -45+look, 2.3, 2.8, 'white')
        ellipse(x - 2.1, -39+look, 1.3, 1.1, '#9aefff')
      }
    }
    g.restore()
    g.drawImage(rails, -90, -24)
    if (s.slow) {
      for (let i = 0; i < 3; i++) {
        const a = i * TAU / 3 + (slowMotion ? 0 : time * 6)
        sparkle(60 * cos(a), -123 + 9 * sin(a), 12, '#ffdf5a')
      }
    }
    g.restore()
  }
  function frame(seconds) {
    // Small substeps keep hit tests consistent after missed frames on the TV.
    if (Number.isFinite(seconds) && seconds > 0) {
      const n = Math.ceil(seconds * 120)
      for (let i = 0; i < n; i++) step(seconds / n)
    }
    g.save()
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
    g.drawImage(background, 0, 0)
    const t = slowMotion ? 0 : time
    for (const p of stars) sparkle(p.x, p.y, p.size * (.7 + .3 * sin(t * 2 + p.p)), '#fffdf4')
    g.beginPath()
    for (const p of snow) {
      const y = (p.y + p.speed * t) % H
      const x=p.x+15*sin(t+p.y),r=p.speed*.048
      g.moveTo(x+r,y)
      g.arc(x,y,r,0,TAU)
    }
    style('#ffffff8c')
    for(let i=0;i<15;i++){
      const x=stars[i].x,y=199+(i*109)%460
      const pulse=max(0,sin(t*2+stars[i].p))**12
      if(pulse>.04)sparkle(x,y,2+7*pulse,'#ccffffa8')
    }
    for (let i = 1; i < skid.length; i++) {
      const a = skid[i-1], b = skid[i]
      if (b.t - a.t > .08) continue
      g.globalAlpha = .52 * (1 - (time - b.t) / .54)
      g.beginPath()
      for (const side of [-1,1]) {
        g.moveTo(a.x + side * 16, a.y + side * 4)
        g.lineTo(b.x + side * 16, b.y + side * 4)
      }
      style(null, '#9ee8ff', 4)
      if(!slowMotion){
        const drift=(time-b.t)/.54
        g.drawImage(iceTrack,b.x-45,b.y-15)
        const d=i%2?1:-1
        const spread=10+44*drift
        const x=b.x+spread*sin(b.t*43),y=b.y+d*spread*.72-15*sin(PI*drift)
        ellipse(x,y,1.6+drift*4,1.5+drift*2,'#efffff')
      }
    }
    g.globalAlpha = 1
    for (const o of objects) {
      if (o.drift) {
        g.drawImage(mirroredMound,o.x-90,o.y+43,180,60)
        g.drawImage(mound, o.x - 90, o.y - 73)
      }
      else drawGift(o)
    }
    drawPlayer()
    g.drawImage(foreground,0,672)
    for (const p of particles) {
      g.globalAlpha = min(1, (p.life - p.t) * 4)
      if (p.text) {
        g.font = p.good ? '900 58px rubik, sans-serif' : '900 38px rubik, sans-serif'
        g.textAlign = 'center'
        g.lineWidth = 8
        g.lineJoin = 'round'
        g.strokeStyle = '#142059'
        g.fillStyle = p.good ? '#ffed58' : '#fff4e2'
        g.strokeText(p.text, p.x, p.y)
        g.fillText(p.text, p.x, p.y)
      } else if (p.good) sparkle(p.x, p.y, p.size, p.color)
      else ellipse(p.x, p.y, p.size, p.size, p.color)
    }
    g.restore()
  }
  function key(code, down) {
    if (down) {
      if (code === 'KeyF' || code === 'KeyR') aimY = null
      pressed.add(code)
    } else pressed.delete(code)
  }
  function move(fractionY) {
    if (Number.isFinite(fractionY) && !pressed.has('KeyR') && !pressed.has('KeyF')) {
      aimY = clamp(fractionY * H, top, bottom)
    }
  }
  return {frame, key, move}
}

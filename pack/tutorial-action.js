// Miniature stage shared by the action and tabletop lessons.
// Cache the painted set, never the actors. All motion is seekable by narration position.
window.lessonStage=(()=>{
 const {PI,sin,cos,pow}=Math, tau=PI*2
 const sets=new WeakMap(),sides=[-1,1]
 function painter(c){
  const grad=(g,colors)=>{colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
  const wash=(y,h,...colors)=>grad(c.createLinearGradient(0,y,0,y+h),colors)
  const glow=(x,y,r,...colors)=>grad(c.createRadialGradient(x,y,0,x,y,r),colors)
  function dot(x,y,r,ry,fill,angle=0){
   c.beginPath();c.ellipse(x,y,r,ry,angle,0,tau);c.fillStyle=fill;c.fill()
  }
  function shape(d,fill,stroke,w=1){
   const path=new Path2D(d)
   if(fill){c.fillStyle=fill;c.fill(path)}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(path)}
  }
  function fill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  return {shape,wash,glow,dot,fill}
 }
 function paintSet(id,ratio){
  const sled=id===1
  const canvas=document.createElement('canvas')
  canvas.width=900*ratio;canvas.height=390*ratio
  const c=canvas.getContext('2d')
  c.scale(ratio,ratio)
  const {shape,dot,fill,wash,glow}=painter(c)
  const y=sled?72:247
  fill(0,0,900,390,wash(0,y,'#070e2d','#18295a','#285b84'))
  const hue=['#198fbb','#49bebe','#7469ad','#028596','#844c8e','#4355aa'][id]
  fill(0,0,900,390,glow(450,y*.96,474,hue+'ca',hue+'54',hue+'00'))
  for(let i=0;i<64;i++) {
   const x=i*83%901,h=i*137%y
   dot(x,h,.65+i%3*.3,.65+i%3*.3,'#c6f4ff9a')
  }
  // Distant snowfields, glazed with the colour of the stage lights.
  for(let i=0;i<3;i++){
   c.beginPath()
   for(let x=0;x<=904;x+=4){
    const h=y-(2.6-i)*(sled?10:24)+(sled?4:12)*(sin(x*.017-i*4)+.66*sin(x*.031+i*5))
    if(!x)c.moveTo(x,h);else c.lineTo(x,h)
   }
   c.lineTo(904,390);c.lineTo(0,390)
   c.fillStyle=['#8bbfff35','#17306370','#101f48'][i];c.fill()
  }
  for(let i=0;i<41;i++){
   const x=37*i%941-15,h=(sled?30:81)*(.45+.63*(i*17%23)/23)
   c.save();c.translate(x,y+sin(x*.035)*6);c.scale(h/80,h/80)
   for(let j=0;j<3;j++){
    c.save();c.translate(0,-j*20);c.scale(1-j*.22,1)
    shape('M0 -43Q-10 -21 -26 0Q-9 4 0 1Q10 4 26 0Q12 -13 0 -43','#091d3cba')
    shape('M0 -43 Q-6 -27 -18 -14 L-3 -20 4 -15 13 -21 Q5 -28 0 -43','#93d4f24d')
    c.restore()
   }
   c.restore()
  }
  for(let i=0;i<27;i++){
   const x=i*109%924,h=y-3-i*137%17
   dot(x,h,14,14,glow(x,h,14,'#ffbe7099','#ff924500'))
   dot(x,h,2,2,'#ffcb89')
  }
  fill(0,y,900,390-y,wash(y,390-y,'#599ec2','#21497a','#0f2752','#08132e'))
  fill(0,y,900,2,'#aff7ff99')
  for(let j=0;j<60;j++)dot(j*163%900,y+6+j*13%123,3+j%26,.7,'#bffaff26')
  if(!sled){
   // Warm practical bulbs on a suspended wire, along the proscenium.
   for(let col=0;col<3;col++){
    c.save();c.translate(300*col,0)
    shape('M0 -12Q150 94 300 -12',null,'#101b33',3)
    shape('M0 -14Q150 92 300 -14',null,'#a68654',1.1)
    for(let j=0;j<9;j++){
     const t=(j+.5)/9,x=t*300,h=-12+212*t*(1-t)
     fill(x-2,h,4,7,'#c69052')
     dot(x,h+9,26,26,glow(x,h+9,26,'#ff9b459c','#ff913129','#ff8b3300'))
     dot(x,h+9,4,5,glow(x-1,h+8,6,'#ffffff','#fff4b6','#ff9a36'))
    }
    c.restore()
   }
   for(let i of sides){
    c.save();c.translate(i===-1?900:0,0);c.scale(i,1)
    const red=wash(0,185,'#b93852','#591637','#2f0f27')
    for(let j=0;j<4;j++){
     c.save();c.translate(9*j,0);c.scale(1-j*.23,1-j*.21)
     shape('M-35 -5H111Q18 9 0 139H-35Z',red,'#eeb56b',1.6)
     c.restore()
    }
    c.restore()
   }
  }
  fill(0,0,900,390,glow(450,171,504,'#09123000','#09123009','#0912308c'))
  return canvas
 }
 function backdrop(c,id,p){
  const ratio=Math.max(1,Math.min(2,c.canvas.width/900))
  let layer=sets.get(c)
  if(!layer||layer.id!==id||layer.ratio!==ratio){
   layer={id,ratio,bitmap:paintSet(id,ratio)}
   sets.set(c,layer)
  }
  c.drawImage(layer.bitmap,0,0,900,390)
  const {dot}=painter(c)
  for(let i=0;i<54;i++){
   const x=i*257%932-16+13*sin(i+16*p), y=(i*181+p*(86+i%4*32))%320-4
   const r=.82+i%4*.4
   dot(x,y,r,r,i%3?'#d3fdff8f':'#d3fdff42')
  }
  if(id!==1)for(let i=0;i<27;i+=2){
   const t=(i%9+.5)/9,x=300*Math.floor(i/9)+t*300,y=-3+212*t*(1-t)
   const r=4+pow(.5+.5*sin(39*p+i*3.43),7)*8
   dot(x,y,1,r,'#fff8cd7a');dot(x,y,r,.7,'#fff8cd7a')
  }
 }
 // Matched dolls in cranberry and peppermint. Keep full volume through a turn:
 // the face moves around the head; the body never becomes a flat sprite.
 function player(c,p,x,y,k,{size=1,speak=0,look=0,raise=0,turn=1,hush=false,lean=0,ponder=0,seat=false}={}){
  const {dot,glow,wash,shape}=painter(c)
  const sign=k?1:-1
  const wool=k?['#ff9986','#f63250','#960e39','#480d32']:['#a1ffe6','#17d6bc','#00788b','#072f53']
  const fleece=['#fff','#fff7e6','#aac9df','#6690b7']
  const ink=['#40638b','#173254','#0b1730','#06142d','#548baf']
  const beat=sin(p*31+k*2.8),voice=Number(speak)*(.55+.29*sin(p*213)+.16*sin(p*347))
  c.save()
  c.translate(x,y);c.scale(size,size)
  if(!seat){
   c.save();c.translate(0,66);c.scale(1,.18)
   dot(0,0,96,96,glow(0,0,96,'#020925ec','#040c29ab','#08193900'));c.restore()
  }
  c.translate(0,beat*1.5-voice*1.4)
  for(const i of sides)dot(i*28,60,25,11,wash(49,22,'#ffa131','#ffbd31','#dc5b11','#9c3b1b'),.13*i)
  dot(0,16,59,49,glow(-10,5,72,...ink))
  if(turn>0)dot((1-turn)*21,21,44,42,glow(-5,32,45,'#fff','#fff7e6','#aac6da','#6583a0'))
  for(const i of sides){
   if(ponder&&i===sign)continue
   c.save()
   c.translate(i*48,4);c.scale(i,1);c.rotate(-.43-.87*raise+.09*beat-.23*voice)
   shape('M-6 4C-4 -14 22 -4 23 32Q23 74 2 49Q-12 25 -6 4',glow(1,7,54,...ink),'#7bbed978',1.5)
   c.restore()
  }
  c.save();c.translate(sign*27,17);c.rotate(-sign*.37+.09*beat)
  shape('M-12 0H12V40H-12Z',wash(0,44,wool[3],wool[2],wool[1]))
  shape('M-12 27H12M-12 33H12',null,'#fff3c7',3)
  for(let j=-2;j<=2;j++)dot(j*5,40,2.5,5,wool[1])
  c.restore()
  shape('M-57 -1Q-64 18 -46 22Q0 34 48 22Q65 19 56 -3Z',wash(0,29,wool[3],wool[2],wool[1],wool[2]))
  c.save();c.translate(lean*22,-32+1.6*beat-voice*2);c.rotate(lean+.03*beat+voice*.038*sign)
  dot(0,0,67,55,glow(-6,-8,78,...ink))
  c.save()
  c.clip()
  c.translate((1-turn)*66+look*5,1)
  shape('M0 -19C-32 -49 -65 0 -47 25C-31 51 32 52 49 24C65 -3 31 -48 0 -19Z',glow(0,5,54,'#fff','#fffdf2','#ffeccf','#99b4ce'))
  const blink=hush?0:Math.min(1,Math.abs(sin(p*14+1.2+k*2.1))*10)
  for(const i of sides){
   const ex=i*21
   dot(i*36,17,15,11,glow(i*36,17,15,'#ff837aaf','#ff827723','#ff827700'))
   c.save();c.translate(ex+look*1.5,0)
   if(blink>.19){
    c.scale(1,blink)
    dot(0,0,11,14,wash(-14,28,'#181331','#061839','#306485','#8fafd3'))
    dot(look*1.75,-1,8.5,11,'#070f23')
    dot(-3,-6,3.7,4,'#fff');dot(4,4,1.65,1.65,'#baf6ff')
   }else shape('M-9 2Q0 10 9 2',null,'#162347',4.3)
   c.restore()
  }
  dot(0,20,16,7,'#b05b292d')
  dot(0,17+voice*5,12.7,6+voice*7,wash(17,9,'#9a3115','#f77912'))
  if(voice>.05){
   dot(0,17+voice*5,11.5,3+voice*7,'#64112a')
   dot(1,19+voice*8,7.5,voice*3.5,'#ff8081')
  }
  shape('M-15 17Q-1 0 15 17Q1 25 -15 17',wash(9,12,'#fff5a4','#ffbc20','#ef6907'))
  dot(-3,13,4,1.1,'#fff398',-.27)
  c.restore()
  // Knit cap, double row of stitches and a delayed bobble.
  c.rotate(.083*sign)
  shape('M-58 -35Q-53 -78 2 -78Q51 -76 58 -36Z',glow(-24,-69,91,...wool))
  for(let j=-6;j<=6;j++){
   c.save();c.translate(j*8,-42);c.rotate(-j*.09)
   shape('M0 0V-22',null,'#fff6d339',3.6)
   shape('M-2 -9L0 -6L2 -9',null,'#fff1d39e',1.5)
   c.restore()
  }
  const cap='M-54 -49Q0 -56 54 -49C70 -48 70 -22 54 -24Q0 -31 -54 -24C-70 -22 -70 -48 -54 -49'
  shape(cap,wash(-52,30,...fleece),'#edeaff73',1.3)
  for(let j=-7;j<=7;j++)dot(8*j,-39+j*j*.082,2,8,'#ffffff5e',.12)
  c.translate(-sign*10+4*sin(31*p+k*2.8-.72),-82+beat*2)
  for(let j=0;j<12;j++)dot(sin(j*PI/6)*13,cos(j*PI/6)*13,6,6,j>3&&j<10?'#fffdf1':'#8cbbda')
  dot(0,0,17,17,glow(-5,-7,24,...fleece))
  c.restore()
  if(ponder>0){
   const dx=sign*(64-39*ponder),dy=26-13*ponder
   dot(dx,dy,16,38,glow(dx,dy-21,57,...ink),-sign*(.38+.37*ponder))
  }
  c.restore()
 }
 return {backdrop,player}
})()

window.tutorialAction=(c,g,p)=>{
 const tau=2*Math.PI,{cos,sin}=Math
 const clamp=t=>Math.max(0,Math.min(1,t))
 function ease(a,b,t=p){const k=clamp((t-a)/(b-a));return k*k*(3-2*k)}
 const pulse=(a,b,w=.02)=>ease(a,a+w)-ease(b-w,b)
 const wave=n=>sin(tau*n*p)
 const navy='#081847',yellow='#ffe24b',ice='#80edff',green='#62ffb0'
 function at(x,y,size,fn,rotation=0){
  if(size<=0)return
  c.save();c.translate(x,y);c.rotate(rotation);c.scale(size,size);fn();c.restore()
 }
 function color(gradient,colors){
  colors.forEach((v,i)=>gradient.addColorStop(i/(colors.length-1),v))
  return gradient
 }
 const tint=(a,b,...colors)=>color(c.createLinearGradient(0,a,0,b),colors)
 const radial=(x,y,r,...colors)=>color(c.createRadialGradient(x,y,0,x,y,r),colors)
 function paint(fill,edge,width){
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
 }
 function oval(x,y,rx,ry,fill,edge,width=2,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);paint(fill,edge,width)
 }
 function box(x,y,w,h,r,fill,edge,width=2){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(fill,edge,width)
 }
 function path(d,fill,edge,width=2){
  const shape=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(shape)}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(shape)}
 }
 function label(text,x,y,size,fill='white',outline=null){
  c.font='900 '+size+'px rubik, system-ui';c.textAlign='center';c.textBaseline='middle'
  if(outline){c.strokeStyle=outline;c.lineWidth=size*.14;c.strokeText(text,x,y)}
  c.fillStyle=fill;c.fillText(text,x,y)
 }
 function halo(x,y,r,fill){oval(x,y,r,r,radial(x,y,r,fill,fill.slice(0,7)+'00'))}
 function star(x,y,r,fill='white'){
  at(x,y,r,()=>path('M0 -1Q.1 -.08 .85 0Q.1 .08 0 1Q-.1 .08 -.85 0Q-.1 -.08 0 -1',fill))
 }
 function burst(x,y,t,size=1){
  if(t<0||t>=1)return
  at(x,y,size,()=>{
   const k=1-(1-t)**3
   c.globalAlpha*=1-ease(.48,1,t)
   for(let i=0;i<17;i++){
    const a=tau*i/17,r=(82+i%4*21)*k
    star(r*cos(a),r*sin(a)+45*t*t,8+4*(i%3),[green,yellow,'white',ice][i%4])
   }
   at(0,-38*k,.4+.75*k,()=>label('+1',0,0,86,yellow,navy))
  })
 }
 function key(x,y,letter,active,size=1){
  at(x,y,size,()=>{
   box(-35,-31,70,69,13,active?'#ba6020':'#06133c')
   const dy=active?7:0
   box(-35,-31+dy,70,61,13,active?tint(-28,28,'#fff69c','#ffb920'):tint(-28,28,'#3378ce','#133390'),active?'#fffbd3':'#95ddff',3)
   label(letter,0,dy+2,43,active?navy:'white')
  })
 }
 function arrow(x,y,angle,on){
  at(x,y,1,()=>path('M-16 -5H0V-14L17 0 0 14V5H-16Z',on?yellow:ice,navy,2),angle)
 }
 function mouse(x,y,size,pressed=false){
  at(x,y,size,()=>{
   oval(0,8,43,55,'#0315438c')
   box(-39,-55,78,111,37,tint(-55,55,'white','#c9edff','#6eaafa'),navy,4)
   path('M-37 -7V-19Q-37 -52 -1 -53V-7Z',pressed?yellow:'#fff',pressed?'#ff8b18':'#3171bc',3)
   path('M1 -53V-7H37',null,'#3171bc',3)
   box(-5,-36,10,22,6,navy)
   if(pressed){halo(-19,-27,34,'#ffff94');star(-19,-27,22)}
  })
 }
 function present(x,y,size,lit=true,open=0){
  at(x,y,size,()=>{
   const ribbon=lit?tint(-32,30,'#fff8a0','#ffa30e','#fff092'):'#5d84bc'
   box(-35,-19,70,59,8,lit?tint(-19,40,'#88092f','#ff3043','#c70834'):tint(-19,40,'#153371','#30568d','#173779'),lit?'#ffcab1':'#587eb4',3)
   box(-9,-16,18,55,2,ribbon)
   path('M-28 1V26',null,'#ffffff50',4)
   at(0,-open*34,1,()=>{
    for(let i of [-1,1])oval(i*13,-36,15,8,null,ribbon,8,-i*.48)
    box(-40,-31,80,19,5,lit?tint(-31,-12,'#ff7789','#dc0b39'):'#3c699e',lit?'#fff4cb':'#6289be',2)
    box(-10,-30,20,17,1,ribbon)
   },-.22*open)
   if(lit)star(24,-28,9+4*wave(4))
  })
 }

 // A red scarf marks the player facing away. The spotter wears turquoise.
 function bird(x,y,size,blind,talk=0,tilt=0){
  window.lessonStage.player(c,p,x,y+12*size,Number(blind),{
   size, speak:talk, look:blind?0:1, raise:talk*.68, hush:blind, lean:tilt
  })
 }
 function monitor(x,y,s){
  at(x,y,s,()=>{
   box(-44,70,88,8,4,'#08152b','#90bfce',2)
   box(-11,60,22,13,3,'#10284a')
   box(-107,-64,214,129,15,tint(-64,70,'#3d5a72','#0c1e37'),'#ebc188',3)
   box(-99,-56,198,111,9,tint(-56,56,'#2ca0ee','#1249bd'))
   path('M-94 -50H-21L-93 22Z','#ffffff21')
   star(-71,-18,13);star(72,10,8)
  })
 }
 function bubble(x,y,text,width,scale=1){
  at(x,y,scale,()=>{
   box(-width/2,-31,width,62,20,navy)
   box(-width/2,-35,width,60,20,'#fff',ice,3)
   path('M-18 20L-9 40 12 20','#fff')
   label(text,0,-3,31,navy)
  })
 }

 function aim(){
  const tx=726,ty=146,diameter=[1.14,1,.78][g.level]??1
  const dx=ease(.235,.455)-ease(.93,1),dy=ease(.45,.605)-ease(.93,1)
  const x=498+dx*(tx-498),y=285+dy*(ty-285)
  const press=pulse(.69,.8)>.2
  monitor(134,126,.95)
  bird(132,232,1.14,true,0,.065*wave(3))
  label('Спиной к экрану',143,354,26,ice,navy)
  const clue = p<.21||p>.965?'Готов?':p<.445?'Правее!':p<.59?'Выше!':p<.685?'Стоп!':p<.79?'Жми!':'Точно!'
  const activeClue=Math.min(...[.21,.445,.59,.685,.79,.965].map(t=>ease(0,.019,Math.abs(p-t))))
  bird(375,251,.97,false,activeClue,.08*wave(4))
  bubble(375,96,clue,184,.88+.12*activeClue)
  const mx=208+dx*54,my=277-dy*61
  mouse(mx,my,.94,press)
  if(p>.59&&p<.93)at(mx,my+76,pulse(.59,.93),()=>label('ЛКМ',0,0,31,yellow,navy))

  const r=1+.1*pulse(.69,.75,.03)-ease(.736,.779)+ease(.935,1)
  if(r>.01){
   c.beginPath();c.moveTo(tx,0);c.lineTo(tx,ty-105*r*diameter);paint(null,'#ebb96b',2.5)
   oval(tx,315,77*r,8*r,'#06112d4f')
  }
  if(g.cost)at(720,349,1,()=>{
   box(-140,-24,280,48,22,'#071735e0','#edb878',1.6)
   label('Промах −'+g.cost+' с',0,1,26,'#ffe7b0')
  })
  at(tx,ty,r*diameter,()=>{
   halo(0,0,143,'#ffae43ac')
   oval(0,-92,12,15,null,'#ffdb4a',6)
   const metal=color(c.createLinearGradient(-21,0,21,0),['#a0592b','#ffe296','#fff9d8','#e3a343','#904829','#ffd971'])
   box(-21,-95,42,26,6,metal,'#9e5110',1.5)
   box(-23,-95,46,5,2,metal)
   for(let j=-3;j<=3;j++)box(j*5-1,-88,2,11,1,'#72422f88')
   oval(0,0,80,80,radial(-24,-36,119,'#ff8173','#ff1745','#b90332','#6b0730','#f85c70'),'#ffdf99',2)
   c.save()
   c.clip()
   path('M-81 10Q-13 87 85 -6V89H-81Z',tint(29,84,'#ff728300','#ff375977','#ffb53c99'))
   const tilt=.10*wave(2)
   for(let i=0;i<6;i++)at(0,0,1,()=>{
    path('M0 0V-53M-14 -39L0 -25 14 -39M-13 -19L0 -11 13 -19',null,'#fff1cc',4.4)
    oval(0,-60,3.5,3.5,'#ffdb83')
   },tau*i/6+tilt)
   const sx=125*wave(1)
   at(sx,0,1,()=>box(-36,-165,72,330,3,color(c.createLinearGradient(-36,0,36,0),['#ffffff00','#ffffff33','#ffffff00'])),.44)
   oval(-37,-51,24,8,'#ffffffbb',null,0,-.55)
   oval(-53,-32,7,3,'#fff3e2',null,0,-.57)
   path('M-70 10Q-66 48 -30 64',null,'#ffd7a7a6',3)
   c.restore()
   star(52,-58,17+6*wave(3))
  })
  if(p>.2&&p<.59){
   c.save();c.setLineDash([6,14]);c.beginPath();c.moveTo(x,y);c.lineTo(tx,y);c.lineTo(tx,ty);paint(null,'#ffffff80',4);c.restore()
   if(tx-x>68)arrow(tx-14,y,0,true)
  }
  const hit=Math.hypot(x-tx,y-ty)<80*diameter
  at(x,y,1-.18*pulse(.69,.77)-.82*pulse(.746,.96,.04),()=>{
   for(const [color,w] of [[navy,10],[hit?green:yellow,5]]){
    oval(0,0,32,32,null,color,w)
    for(let j=0;j<4;j++)at(0,0,1,()=>path('M0 -44V-21',null,color,w),tau*j/4)
    oval(0,0,w*.84,w*.84,color)
   }
  })
  burst(tx,ty,(p-.739)/.24)
 }

 function sled(){
  const left=ease(.03,.16)-ease(.18,.36),right=ease(.18,.36)-ease(.64,.74)
  const up=ease(.38,.49)-ease(.515,.64),down=ease(.515,.64)-ease(.78,.89),dodge=ease(.78,.89)-ease(.967,1)
  const x=660-465*left-111*right,y=164-60*up+49*down-60*dodge
  const a=p>.03&&p<.16,d=p>.18&&p<.36||p>.64&&p<.74
  const rising=p>.38&&p<.49||p>.78&&p<.89,falling=p>.515&&p<.64||p>.967
  // Three layers of parallax, from the distant tree line to clipped ice streaks.
  for(let i=0;i<17;i++){
   const xx=((i*97+1910-p*552)%980)-40,h=28+i*17%44
   at(xx,73,h/70,()=>{
    for(let j=0;j<3;j++)at(0,-j*19,1-j*.16,()=>{
     path('M0 -46Q-8 -14 -27 0Q0 10 27 0Q13 -9 0 -46Z',tint(-38,5,'#127986','#0d2d49'))
     path('M0 -49Q-6 -28 -17 -17Q-10 -16 -3 -21Q4 -15 16 -17Q6 -29 0 -49Z',tint(-48,-16,'#fff','#aeeaff'))
    })
   })
  }
  box(0,71,900,208,0,tint(71,279,'#9ce5f8','#4a94bf','#246596','#12376a'))
  box(0,70,900,3,1,'#efffffc9')
  for(let i=0;i<8;i++){
   const xx=((i*252+2250-p*1860)%1012)-40
   oval(xx,76,25,6,tint(70,82,'#fff','#86baca'))
  }
  for(let i=0;i<48;i++){
   const yy=84+i*43%184,xx=(i*163+2260-p*2180)%1024-67
   box(xx,yy,14+i%7*9,2,1,'#bcf6ff58')
  }

  // The gift travels into the sled's lane, then a snowbank follows from the right.
  const gx=660+980*(.756-p),gy=210,ox=660+1640*(.895-p)
  if(p<.714){
   halo(gx,gy,82,'#fff78cdd')
   oval(gx,gy+40,51,9,'#061b6170','#fff18b',3)
   present(gx,gy,(1-ease(.683,.714))*(.96+.04*wave(6)))
  }
  oval(ox,252,85,11,'#08196875')
  for(const [xx,yy,ww,hh] of [[-30,232,44,21],[14,223,52,30],[48,238,29,15]]){
   oval(ox+xx,yy,ww,hh,tint(yy-hh,yy+hh,'#fff','#e4fbff','#87caff'))
  }
  at(ox,199,.92,()=>{
   box(-4,1,8,36,3,'#87512b')
   path('M0 -34L34 21H-34Z','white','#dd1430',6)
   label('!',0,-1,35,'#c41430')
  })

  oval(x,y+47,95,11,'#032b7488')
  for(let i=0;i<32;i++){
   const t=(i/32+p*16)%1
   oval(x-62-134*t,y+39-Math.sin(t*3.1)*(8+i%7*6),5-4*t,4-3*t,'#edffffbc')
  }
  at(x,y+2*wave(8),1,()=>{
   c.save();c.beginPath();c.rect(-103,-106,206,120);c.clip()
   for(const i of [0,1]){
    const lean=.08*(Number(d)-Number(a))+.067*wave(6)+.055
    window.lessonStage.player(c,p,i?31:-36,-27+i*6+2*sin(p*43+i),i,{
     size:.513, speak:.31, look:1, lean, seat:true
    })
   }
   c.restore()
   path('M-45 21V42M42 21V42',null,navy,8)
   path('M-74 41H62Q79 41 83 26',null,'#903226',10)
   path('M-74 38H62Q79 38 83 23',null,yellow,7)
   path('M-76 -12Q-14 3 74 -14L59 24H-54Z',tint(-12,23,'#ff7789','#ff1343','#bb092b'),'#8c0d29',4)
   path('M-67 -1 Q-7 12 69 -4L57 19Q0 23 -55 20Z',tint(-2,23,'#990832','#e31a3e','#8a0b2c'))
   path('M-76 -12Q-14 3 74 -14',null,'#97421a',11)
   path('M-76 -12Q-14 3 74 -14',null,tint(-14,0,'#ffed9b','#f49a1e','#fff59d'),7)
   path('M-76 -14Q-14 1 74 -16',null,'#fff4ce',2)
   for(let i of [-2,-1,1,2])oval(20*i,11,2.8,2.8,'#ffde92')
   for(let i of [-1,1])oval(i*75,-13,7,7,yellow)
   star(0,10,14,yellow)
  },.055*(Number(d)-Number(a))+.025*wave(5))
  burst(729,117,(p-.699)/.134,.69)

  if(p>.735){
   const caption=g.cost?'Сугроб −'+g.cost+' с':'Сугроб замедляет'
   at(203,180,ease(.735,.78),()=>{
    box(-156,-27,312,54,24,'#091f47ee','#ffbc81',2)
    label(caption,0,1,27,'#ffe2a0')
   })
  }
  box(0,277,900,113,0,tint(277,390,'#132f59','#071632','#0c2141'))
  box(0,277,900,3,1,'#ffdb9c')
  label('1-й игрок',99,334,28,ice)
  arrow(206,334,Math.PI,a);key(270,333,'A',a);key(353,333,'D',d);arrow(415,334,0,d)
  box(453,297,3,74,1,'#bde9ff66')
  label('2-й игрок',565,334,28,ice)
  label('или',788,334,21,'#d1e9fb')
  mouse(702,334+(y-164)*.22,.69)
  arrow(751,311,-Math.PI/2,rising)
  arrow(751,357,Math.PI/2,falling)
  key(836,306,'R',rising,.66)
  key(836,356,'F',falling,.66)
 }

 function packages(){
  const second=p>=.61,who=second?3:6
  const row=Math.floor(who/4),col=who%4
  const press=pulse(.485,.597)>.2||pulse(.86,.95)>.2
  const t=(p-(second?.884:.51))/.1
  box(16,7,376,48,19,'#071535de','#edc587',1.6)
  label(p<.19?'Спиной к экрану':'Ряд сверху, столбец слева',204,31,p<.19?30:24,ice,navy)
  monitor(102,136,.86)
  bird(111,251,.98,true,0,.09*wave(3))
  bird(299,287,.88,false,.5+.49*wave(16),.12*wave(4))
  at(280,118,second?ease(.61,.66):pulse(.15,.61,.045),()=>{
   box(-110,-47,220,95,21,'white',ice,3)
   path('M-16 44L4 66 15 44','white')
   label((row+1)+'-й ряд',0,-16,29,navy)
   label((col+1)+'-й столбец',0,18,29,navy)
  })
  key(110,341,boxKeys[who],press,.96)
  if(g.cost)label('Ошибка −'+g.cost+' с',292,372,22,'#ffe3ab',navy)
  // Highlight both axes of the chosen parcel, matching the physical keypad.
  box(455,48+row*84,424,76,18,'#ffc73e4d')
  box(460+col*106,43,96,337,18,'#ffc73e4d')
  function number(x,y,n,active){
   oval(x,y,17,17,active?yellow:'#174179',active?'white':'#5c9acc')
   label(n,x,y+1,25,active?navy:ice)
  }
  for(let i=0;i<4;i++){
   number(432,86+i*84,i+1,i===row)
   number(508+i*106,24,i+1,i===col)
  }
  for(let i=0;i<boxKeys.length;i++){
   const x=508+(i%4)*106,y=86+Math.floor(i/4)*84
   const lit=i===who
   const k=lit?ease(0,.35,t):0
   at(x,y,lit?1+.025*wave(6):.95,()=>{
    if(lit)halo(0,0,78,'#ffdf55b0')
    box(-47,-37,94,74,14,lit?tint(-37,37,'#fff9a3','#fe981d'):tint(-37,37,'#17406a','#092148'),lit?'#fffbd9':(row===Math.floor(i/4)||col===i%4?'#d0ac73':'#3677ae'),lit?4:2)
    present(0,-7,(lit?.65:.54)*(1-.32*k),lit,k)
    box(-23,4,46,32,8,lit?(press?green:yellow):'#071e4b',lit?'#955824':'#5894d2',2)
    label(boxKeys[i],0,22,29,lit?navy:'#cdeaff')
    if(lit)burst(0,-12,t,.38)
   })
  }
 }

 c.save()
 c.lineCap=c.lineJoin='round'
 window.lessonStage.backdrop(c,g.id,p)
 try{
  if(g.id===0)aim()
  else if(g.id===1)sled()
  else if(g.id===3)packages()
 }finally{c.restore()}
}

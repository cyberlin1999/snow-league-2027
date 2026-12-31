// Rules theatre. Only the narration position drives the scene, including the pen trail.
window.tutorialTable = function tutorialTable(ctx,g,p,duo,durationSec=14.968){
 const c=ctx, tau=Math.PI*2, navy='#0a235c', gold='#ffe275', ice='#97f6ff', white='#ffffff'
 const clamp=n=>Math.max(0,Math.min(1,n))
 const smooth=(a,b,t=p)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
 const inOut=(a,b,r=.025)=>smooth(a,a+r)*(1-smooth(b-r,b))
 const palette=[
  ['#8ffaff','#0ed0f0','#0655c2'],['#ffb8b2','#ff355b','#9c053e'],
  ['#fff6b8','#ffcb37','#da5d0c'],['#bdffda','#47eda0','#078a71']
 ]
 function at(x,y,s,fn,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)
  fn();c.restore()
 }
 function paint(color,stroke,width=1){
  if(color){c.fillStyle=color;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function shade(y,h,colors){
  const grad=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v))
  return grad
 }
 function ball(x,y,r,colors){
  const grad=c.createRadialGradient(x-.32*r,y-.45*r,.01*r,x,y,r)
  colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v))
  return grad
 }
 function oval(x,y,rx,ry,col,edge,w=1){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);paint(col,edge,w)
 }
 function box(x,y,w,h,r,col,edge,line=1){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(col,edge,line)
 }
 function line(points,color,w,fill){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i])
  paint(fill,color,w)
 }
 function label(str,x,y,size,color=white,width=880,shadow=0){
  c.font='900 '+size+'px rubik,nunito,"Segoe UI",sans-serif'
  if(shadow){c.fillStyle='#06174cb0';c.fillText(str,x,y+shadow,width)}
  c.fillStyle=color;c.fillText(str,x,y,width)
 }
 function sparkle(x,y,r,color){
  at(x,y,r,()=>{
   c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(.12,-.14,.86,0);c.quadraticCurveTo(.12,.14,0,1)
   c.quadraticCurveTo(-.12,.14,-.86,0);c.quadraticCurveTo(-.12,-.14,0,-1);paint(color)
  })
 }
 function burst(x,y,t,r=110){
  if(t<=0||t>=1)return
  const spread=1-(1-t)**3
  c.save();c.globalAlpha*=1-t*t
  for(let i=0;i<20;i++){
   const a=i*2.4, d=spread*r*(.62+.38*Math.cos(i*8)**2)
   const u=x+d*Math.cos(a),v=y+d*Math.sin(a)+t*t*34
   const color=[gold,white,ice,'#ff7789'][i%4]
   if(i%3)line([[u,v],[u+Math.cos(a)*17*(1-t),v+Math.sin(a)*17*(1-t)]],color,5)
   else sparkle(u,v,10,color)
  }
  c.restore()
 }
 function key(x,y,w,text,pressed=0,h=53,accent=0){
  const colors=palette[accent],lift=pressed*7
  at(x,y,1,()=>{
   if(pressed){c.shadowColor=colors[1];c.shadowBlur=23*pressed}
   box(-w/2,-h/2+8,w,h,13,pressed?colors[2]:'#4165ab')
   c.shadowBlur=0
   box(-w/2,-h/2+lift,w,h,13,shade(-h/2+lift,h,pressed?[colors[0],colors[1]]:[white,'#c7e4ff']),pressed?colors[0]:white,2)
   label(text,0,lift+1,text.length===1?h*.74:h*.59,navy,w-16)
  })
 }
 // Cyan for the left button, coral for the right. A gold flash marks an actual click.
 function mouse(x,y,size,side=0,pressed=0,tilt=0){
  at(x,y+pressed*2,size,()=>{
   box(-24,-30,48,64,23,'#0a285e')
   box(-24,-30,48,60,23,shade(-30,60,[white,'#c7e9ff','#80b8f3']),white,2)
   for(const k of [0,1]){
    const active=side===k
    const fill=active?(pressed?palette[2]:palette[k]):[white,'#ecf7ff','#b3defc']
    if(active && pressed){c.shadowColor='#ffce22';c.shadowBlur=15*pressed}
    box(k?0:-23,-29+Number(active)*pressed*3,23,27-Number(active)*pressed*3,k?[0,23,1,1]:[23,0,1,1],shade(-29,27,fill),navy,1.8)
    c.shadowBlur=0
   }
   box(-3.5,-21,7,14,4,navy)
   if(pressed)sparkle(side?11:-11,-13,10,white)
  },tilt)
 }
 function talk(x,y,lines,scale=1,tone=0,w=230,tail=0){
  if(scale<=0)return
  const h=lines.length===1?61:84
  at(x,y,scale,()=>{
   const base=tone===1?'#ffe9ed':tone===2?'#fff5b4':white
   box(-w/2,-h/2+5,w,h,24,'#0a1c5f96')
   box(-w/2,-h/2,w,h,24,shade(-h/2,h,[white,base]),palette[tone][1],3)
   line([[tail-20,h/2-3],[tail+8,h/2+15],[tail+12,h/2-3]],null,0,base)
   lines.forEach((v,i)=>label(v,0,(i-(lines.length-1)/2)*33+1,lines.length===1?32:29,tone===1?'#ba163e':navy,w-20))
  })
 }
 // A pair of toy penguins. Their gaze, wings and beaks respond to the demonstration.
 function player(x,y,k,controls){
  window.lessonStage.player(c,p,x,y,k,controls)
 }
 c.save()
 window.lessonStage.backdrop(c,g.id,p)
 c.lineCap=c.lineJoin='round'
 c.textAlign='center'
 c.textBaseline='middle'

 function words(){
  const cards=[['Ёлка','дерево','наряжать','иголки'],['Мандарин','апельсин','долька','кожура'],
   ['Снеговик','морковка','лепить','ведро'],['Снежинка','узор','лучи','ладонь']]
  const deal=smooth(.38,.425)+smooth(.58,.625)+smooth(.82,.865)
  const idx=Math.round(deal),lift=deal-idx
  const good=inOut(.11,.248),guess=inOut(.195,.372),confirm=inOut(.248,.38)
  const pass=inOut(.438,.58),bad=inOut(.636,.82),more=smooth(.893,.925)
  const hit=inOut(.318,.38,.012),skip=inOut(.507,.58,.012),foul=inOut(.721,.82,.012)
  const result=hit||foul||skip
  const skipTime=g.skip??5,fine=g.fine??10
  const skipLabel=skipTime?'Пропуск −'+skipTime+' с':'Пропуск'
  const foulLabel=fine?'Запрет −'+fine+' с':'Запрет'
  const ban=g.ban??3, bans=cards[idx].slice(1,1+ban)
  const shift=Math.sin(p*160)*4*foul
  // Keep all glyphs legible while dealing the painted cards.
  at(450,149,1,()=>{
   c.shadowColor='#01061ad9';c.shadowBlur=15;c.shadowOffsetY=7
   box(-174,-126,348,266,25,'#244571','#f5cf94',2)
   c.shadowBlur=c.shadowOffsetY=0
   box(-166,-119,332,251,20,null,'#5291ae',2)
  },-.032)
  at(450+shift-58*lift,145-29*lift,1,()=>{
   c.globalAlpha*=1-smooth(.26,.5,Math.abs(lift))
   box(-174,-127,348,266,25,'#a06b40','#51303e',2)
   box(-174,-132,348,266,25,shade(-132,266,['#ffe7ba','#fffdf3','#fff6dd']),'#fff7c9',3)
   box(-164,-122,328,246,18,null,'#d4a261',2)
   box(-101,-134,202,54,18,shade(-134,54,['#205085','#143663','#0a2450']),'#edc783',2)
   sparkle(-81,-105,8,gold);sparkle(81,-105,8,gold)
   label('Карточка '+(idx+1),0,-103,22,'#fff2c9')
   label(cards[idx][0],0,-53,48,navy,310)
   box(-139,-24,278,3,1,'#93b7e6')
   c.globalAlpha*=1-result
   label(ban?'НЕ ПРОИЗНОСИТЬ':'БЕЗ ОДНОКОРЕННЫХ',0,-2,21,'#b31540',294)
   if(ban){
    bans.forEach((v,i)=>{
     const y=65+(i-(bans.length-1)/2)*33
     oval(-114,y,11.5,11.5,'#f82951')
     line([[-119,y],[-109,y]],white,3)
     label(v,12,y+1,28,'#a50f38',223)
    })
   }else{
    label('Само слово',0,44,28,navy)
    label('тоже нельзя',0,80,28,navy)
   }
  },-.11*lift)
  player(137,208,0,{size:.81,speak:good+confirm+bad+more>0,look:1,raise:good*.7+confirm,lean:-.06*bad})
  player(763,208,1,{size:.81,speak:guess+pass>0,look:-1,turn:2*smooth(.015,.102)-1,raise:.32*guess,lean:.1*(1-guess)})
  mouse(822,228+Math.sin(23*p+1)*2.8,.89,pass?1:guess?0:-1,hit||skip,.24)
  label('Объясняет',137,291,27,ice,240,3)
  label('Угадывает',763,291,27,'#ffd7da',244,3)
  talk(135,55,['На неё','вешают шары!'],good,0)
  talk(135,55,['Верно!'],confirm,0)
  talk(135,55,['Из снега…'],bad,1)
  talk(135,55,['Тает на руке!'],more,0)
  if(foul)line([[49,72],[220,38]],'#ff2649',5)
  talk(764,54,['Спиной к ТВ','Мышь в руках'],1-smooth(.153,.192),2)
  talk(764,54,['Ёлка!'],guess,2)
  talk(764,54,['Пропускаю!'],pass,2)
  talk(764,54,['Однокоренное','слово!'],inOut(.69,.82),1)
  if(result){
   const tone=hit?3:foul?1:0
   burst(450,203,(p-.318)/.102,184)
   at(450,192,.88+.12*result,()=>{
    c.globalAlpha*=result
    box(-166,-31,332,78,25,'#0a1433b0')
    box(-166,-39,332,78,25,shade(-39,78,palette[tone]),white,3)
    label(hit?'Верно! +1':foul?foulLabel:skipLabel,0,2,43,foul?white:navy,316,foul?3:0)
   },-.055)
  }
  box(14,313,335,68,21,'#031745db',foul?gold:'#457bca',2)
  key(101,344,143,'Пробел',foul,46,1)
  label(duo?'Напарник':'Судья в зале',257,333,22,white,154)
  label(foulLabel,257,362,26,foul?gold:'#ffa9ba',154)
  box(362,313,525,68,21,'#031745db',hit||skip?gold:'#457bca',2)
  line([[598,324],[598,370]],'#4366a6',2)
  mouse(406,346,.89,0,hit)
  label('ЛКМ',512,333,22,ice)
  label('Верно +1',512,362,26,hit?gold:white,151)
  mouse(644,346,.89,1,skip)
  label('ПКМ',771,333,22,'#ffa9ba')
  label(skipLabel,771,362,26,skip?gold:white,198)
 }

 function art(){
  const show=1-smooth(.152,.218),answer=smooth(.82,.85),press=inOut(.925,.99,.014)
  const ink='#143578',penStart=.218,undo=inOut(.398,.448,.008)
  // Each stroke is a path plus a legal, purely geometric spoken instruction.
  function circle(x,y,rx,ry,phase){
   return Array.from({length:67},(_,i)=>{
    const a=tau*i/66-Math.PI/2,r=1+.022*Math.sin(a*3+phase)+.013*Math.sin(a*5)
    return [x+r*rx*Math.cos(a),y+r*ry*Math.sin(a)]
   })
  }
  const paths=[
   [.34,['Большой круг','внизу'],circle(452,224,61,49,1)],
   [.406,[],[[394,213],[360,198],[374,164],[350,145]]],
   [.519,['Средний круг','в центре'],circle(451,144,46,36,0)],
   [.59,['Малый круг','вверху'],circle(451,77,34,32,1)],
   [.635,['Две линии','по бокам'],[[409,135],[381,120],[361,92]]],
   [.68,['Две линии','по бокам'],[[494,132],[526,119],[543,102]]],
   [.703,['Точки и дуга'],[[439,71],[440,70]]],
   [.726,['Точки и дуга'],[[462,70],[463,71]]],
   [.756,['Точки и дуга'],[[438,89],[443,93],[451,95],[459,94],[464,90]]],
   [.79,['Треугольник'],[[451,77],[472,84],[450,85],[451,77]]],
   [.80,['Три точки'],[[451,128],[450,129]]],
   [.81,['Три точки'],[[450,144],[450,145]]],
   [.82,['Три точки'],[[451,160],[451,161]]]
  ]
  c.save()
  c.shadowColor='#04071ecc';c.shadowBlur=17;c.shadowOffsetY=9
  box(255,13,390,281,19,'#9a2137','#ffbd7a',3)
  c.restore()
  box(260,19,380,269,19,'#d1b185','#73354a',2)
  box(261,11,378,273,19,shade(11,273,['#ede0be','#fffdf6','#fff9e6']),white,3)
  for(let i=0;i<8;i++)line([[272,49+30*i],[628,49+30*i]],'#bbd8ee',1.4)
  line([[304,15],[304,280]],'#ffadc1',2)
  for(let i=0;i<9;i++){
   oval(310+35*i,29,5.5,5.5,'#18346a')
   box(306+35*i,4,8,26,4,shade(4,26,['#914121','#ffbd63','#ffffce','#bd804b','#ffe5a2']))
  }
  let tip,command=[],drag=false
  for(let i=0;i<paths.length;i++){
   const [until,cue,points]=paths[i],start=i===2?.445:i?paths[i-1][0]:penStart
   if(p<start)break
   // A right click erases just the extra stroke. The first circle stays on the page.
   if(i===1 && p>=until){tip=null;command=[];drag=false;continue}
   const u=clamp((p-start)/(until-start)), v=Math.min(1,u*1.1)*(points.length-1)
   const j=Math.min(points.length-2,Math.floor(v))
   tip=points[j].map((n,k)=>n+(points[j+1][k]-n)*(v-j))
   line([...points.slice(0,j+1),tip],ink,points.length===2?9:5.7)
   command=cue;drag=p<until && u<.91
  }
  if(undo)burst(372,176,(p-.403)/.045,43)
  if(tip&&p<.845){
   at(tip[0]+(drag?0:5),tip[1]-(drag?0:6),1-smooth(.818,.845),()=>{
    line([[0,0],[22,-11],[8,-25],[0,0]],'#9c661f',1.5,'#ffdea1')
    line([[0,0],[8,-4],[3,-9],[0,0]],ink,1.3,ink)
    at(15,-18,1,()=>{
     box(0,-10,78,20,3,shade(-10,20,palette[2]),'#9f5d01',1.8)
     box(78,-10,18,20,5,shade(-10,20,palette[1]))
     box(73,-10,9,20,1,shade(-10,20,['#8194b3','#edfaff','#5a7bb6']))
    },-.84)
   },.73*(1-smooth(44,119,tip[1])))
  }
  if(show)at(450,154,show,()=>{
   box(-126,-99,252,131,18,shade(-99,131,['#165ace','#0a1e5c']),'#6988bc',6)
   box(-9,33,18,15,2,navy)
   box(-60,45,120,10,5,navy)
   label('ТВ',0,-30,65,white,220,4)
   label(g.secret?'Спрячьте слово':'Оба лицом к ТВ',0,90,35,navy,324)
  })
  const speaks=command.length&&p<.82,confirm=smooth(.873,.902)
  player(133,207,0,{size:.81,speak:speaks||confirm>0,look:1,raise:confirm*.7})
  player(768,207,1,{size:.81,speak:answer>.2,look:-1,raise:drag?.38:answer,hush:g.secret&&show>.2})
  // Only the instructor reads the secret. A held key is also available offline.
  if(g.secret){
   if(show)at(131,143,show,()=>{
    box(-112,-117,224,234,21,shade(-117,234,['#1c5072','#0b1437']),gold,3)
    label('Только для',0,-82,23,ice,210)
    label('напарника',0,-54,23,ice,210)
    key(0,-8,164,'Пробел',smooth(.013,.041),43,2)
    label('Удерживать',0,40,22,white,207)
    if(p>.035)label('Снеговик',0,81,36,gold,208)
   })
  }else at(78+52*show,224-85*show,.25+.75*show,()=>{
   box(-102,-128,204,256,31,shade(-128,256,['#c9ddff','#4064a5']),white,3)
   box(-95,-121,190,242,25,'#040f33')
   box(-87,-111,174,222,21,shade(-111,222,['#153482','#0e57c6']))
   box(-26,-105,52,10,5,'#030e2f')
   c.beginPath();c.arc(0,-64,15,Math.PI,tau);paint(null,gold,7)
   box(-23,-63,46,31,8,shade(-63,31,palette[2]))
   oval(0,-49,5,6,navy)
   if(show>.25){
    label('Секрет',0,-3,25,ice,148)
    label('Снеговик',0,39,34,white,161,3)
   }
   box(-29,95,58,5,3,white)
  },-.18*(1-show))
  label('Напарник',133,291,27,ice,222,3)
  label('Художник',768,291,27,'#ffd7da',222,3)
  // Keep the short finishing instructions visible for more than the pen's single stroke.
  if(speaks)talk(132,53,p>=.756?['Треугольник','и три точки']:command,1,0,222)
  talk(132,53,['Верно!'],confirm,0,222)
  talk(768,54,g.secret?['Закрываю','глаза!']:['Я рисую','и угадываю!'],1-smooth(.19,.225),2,226)
  talk(768,54,['Снеговик!'],answer,2,225)
  talk(767,52,['?'],inOut(.246,.817,.05),2,88)
  box(17,313,866,68,22,'#031745db','#457bca',1.8)
  if(!answer){
   mouse(83+Math.sin(45*p)*13,345,.9,0,Number(drag),-.14)
   label('Зажать ЛКМ',249,348,32,drag?gold:white,238)
   mouse(439,345,.9,1,undo,.14)
   label('ПКМ · Отменить линию',662,348,30,undo?gold:white,382)
  }else{
   label('F · Пропуск −'+(g.skip??15)+' с',239,348,32,gold,400)
   key(599,344,152,'Пробел',press,46,3)
   label('+1 · Дальше',777,348,28,press?gold:ice,169)
   burst(450,154,(p-.89)/.11,190)
  }
 }

 function midnight(){
  const length=durationSec>6?durationSec:14.968,elapsed=length*p
  const start=g.time||12,target=Math.min(start,.806*length),visible=Math.min(5,target*.73)
  const hidden=elapsed>=visible,first=elapsed>=target-.08,second=elapsed>=target+.12
  const calm=hidden&&!first,quiet=clamp((elapsed-visible)/(target-visible))
  const ring=(r,col,w=1)=>oval(0,0,r,r,null,col,w)
  const show=hidden?smooth(target+.12,target+.47,elapsed):1
  const glow=(elapsed-target+.08)/1.55
  if(second){
   burst(281,118,glow,133);burst(633,121,glow,145)
   burst(452,167,glow*.84,225)
  }
  if(show>0)at(450,165,show,()=>{
   const trim=shade(-135,270,['#ffefc1','#a15a2d','#ffdda1','#fffecc','#9f4c28','#efb66c'])
   oval(0,7,145,145,ball(0,0,149,['#9adaff','#164de0','#071234']),'#59292c',3)
   ring(140,'#fff0bc',5);ring(132,trim,16);ring(121,'#804300',4);ring(116,gold,3)
   oval(0,0,112,112,ball(0,0,114,['#247d9d','#113963','#070e34']))
   ring(80,'#60a4b86c',1);ring(75,'#60a4b84a',2)
   for(let i=0;i<36;i++)at(0,0,1,()=>{
    oval(0,-132,2.6,2.6,'#a26532');oval(0,-133,2,2,'#fff7d0')
   },tau*i/36)
   for(let i=0;i<60;i++){
    const a=i/60*tau,major=i%5===0
    const px=Math.sin(a),py=-Math.cos(a),r=major?89:99
    line([[px*r,py*r],[px*106,py*106]],major?gold:'#c4edff',major?5:2)
    if(major)oval(px*132,py*132,3.8,3.8,white)
   }
   const ticks=second?0:start-Math.floor(elapsed)-smooth(.83,.99,elapsed%1)
   const needle=-ticks*tau/60
   at(0,0,1,()=>{
    line([[0,-108],[-11,-82],[11,-82],[0,-108]],'#934303',1.8,gold)
   },needle)
   const text=second?'0':String(Math.ceil(start-elapsed))
   const bounce=second?1:1+.08*(1-smooth(0,.15,elapsed%1))
   at(0,2,bounce,()=>label(text,0,2,114,second?gold:white,146,6))
   const glint=Math.sin(35*p)
   sparkle(75,-107,12+5*glint,gold);sparkle(-88,100,14-5*glint,white)
   c.beginPath();c.arc(0,0,109,-2.93,-1.54);paint(null,'#fff9cb61',4)
  })
  if(hidden&&!second){
   const t=smooth(visible-.01,visible+.26,elapsed)
   at(450,165,t,()=>{
    oval(0,-29,66,66,ball(0,-29,68,['#468fe0','#183c9f','#071c63']),'#88cfff',3)
    line([[-38,-40],[-24,-40],[-4,-59],[-4,1],[-24,-18],[-38,-18],[-38,-40]],white,3,white)
    for(const r of [21,34]){
     c.beginPath();c.arc(-1,-29,r,-.86,.86);paint(null,white,5)
    }
    line([[-34,8],[36,-66]],'#5b153d',12)
    line([[-34,8],[36,-66]],'#ff3c5a',8)
    box(-192,49,384,57,25,'#071431ce','#dab47b',1.6)
    label('Считаем про себя',0,78,34,gold,359,3)
   })
   burst(450,160,(elapsed-visible)/.65,159)
  }
  for(const i of [0,1]){
   const x=i?738:162,passed=i?second:first
   const dt=elapsed-(target+(i?.12:-.08))
   const push=passed?1-smooth(.25,.55,dt):0
   const think=smooth(.03+i*.31,.22+i*.31,quiet)*(1-smooth(.71+i*.06,.94,quiet))
   player(x,219+push*12-5*think,i,{size:1.04,look:i?-1:1,hush:calm,raise:passed?1-push:.16,lean:(i?.18:-.18)*think,ponder:think})
   if(think>0)at(x+(i?106:-106),139-33*think,think,()=>{
    oval(i?-30:30,40,5,5,white)
    oval(i?-20:20,29,9,9,white)
    box(-39,-26,78,50,24,shade(-26,50,[white,'#c8f2ff']),ice,2)
    for(let n=-1;n<=1;n++)oval(17*n,2,5,5,navy)
   })
   box(x-100,13,200,50,24,'#071431df',i?'#eea384':'#5cbdc8',1.6)
   label('Игрок '+(i+1),x,39,30,i?'#ffb4bc':ice,188,3)
   if(i) key(x,337,220,'Пробел',push,63,1)
   else{
    box(x-110,304,220,72,21,'#031745db',push?gold:ice,2)
    mouse(x-64,339,.94,0,push)
    label('ЛКМ',x+32,341,43,push?gold:white,128)
   }
   if(passed){
    burst(x,332,dt/.63,114)
    at(x,89,.8+.2*smooth(0,.14,dt),()=>{
     box(-67,-22,134,44,20,shade(-22,44,palette[2]),'#fff8b4',2)
     label(i?'+0,12 с':'−0,08 с',0,1,27,navy,126)
    })
   }
  }
  if(second)label('Полночь!',450,343,39,gold,286,4)
  else if(hidden)label('Без подсказок',450,342,30,ice,307,3)
 }
 try{
  if(g.id===2)words()
  else if(g.id===4)art()
  else if(g.id===5)midnight()
 }finally{c.restore()}
}

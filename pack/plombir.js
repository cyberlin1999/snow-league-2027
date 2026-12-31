// Articulated vector host. All geometry is local to the instance.
function createPlombir(el) {
  const id = 'plombir' + (createPlombir.seq = (createPlombir.seq || 0)+1) + '-'
  const both = draw => [-1,1].map(s=>'<g transform="scale('+s+' 1)">'+draw(s===1?'R':'L')+'</g>').join('')
  const stops = colors => colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')
  const radial = (name,x,y,r,...colors)=>'<radialGradient id="@'+name+'" cx="'+x+'%" cy="'+y+'%" r="'+r+'%">'+stops(colors)+'</radialGradient>'
  const linear = (name,side,...colors)=>'<linearGradient id="@'+name+'" x2="'+(side?1:0)+'" y2="'+(side?0:1)+'">'+stops(colors)+'</linearGradient>'
  let state=823
  const rand=()=>((state=state*16807%2147483647)/2147483647)
  // Fine rim feathers, grouped into one shape per colour.
  function fluff(cx,cy,rx,ry,a,b,n,color,opacity){
    let path=''
    for(let i=0;i<n;i++){
      const angle=a+(b-a)*rand(), c=Math.cos(angle),s=Math.sin(angle)
      const d=rand()*4+1.4
      path+='M'+(cx+(rx-2)*c).toFixed(1)+' '+(cy+(ry-2)*s).toFixed(1)+'l'+(d*c-1.1*s).toFixed(1)+' '+(d*s+1.1*c).toFixed(1)+' '+(-d*c+2.3*s).toFixed(1)+' '+(-d*s-2.3*c).toFixed(1)+'Z'
    }
    return '<path d="'+path+'" fill="'+color+'" opacity="'+opacity+'"/>'
  }
  const wingPath='M-12 -10C6 -31 29 -13 44 21C61 55 58 98 44 101C22 106 -17 33 -12 -10Z'
  el.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="100%" height="100%" style="display:block;width:100%;height:100%;overflow:visible;stroke:none;fill:none" aria-hidden="true">
  <defs>
    ${radial('body',62,29,72,'#4b4850','#292839','#141322','#0c1d30','#29b9cf')}
    ${radial('black',63,22,73,'#474451','#242430','#131522','#092839','#57ccdd')}
    ${radial('wing',70,31,72,'#525261','#2a2a3b','#161725','#111a29','#43abc8')}
    ${radial('white',55,39,70,'#fffdf4','#fff8ed','#ffe8d5','#dbb7a5','#cea99e')}
    ${radial('belly',49,34,75,'#fffcf4','#fff4e8','#f7ded0','#bb9180','#88b3c9')}
    ${radial('blush',50,50,50,'#ffa089','#ffb19b','#ffe8d5')}
    ${linear('gold',false,'#ffbb16','#fff6a5','#ffbd14','#d27400','#743000','#f6a30b')}
    ${linear('rim',true,'#db7803','#ffe888','#ffbe14','#a94800','#ffca38')}
    ${linear('metal',true,'#10111a','#737487','#363844','#14131f','#55566a')}
    ${linear('rubber',true,'#080f1e','#464452','#12121f')}
    ${radial('mic',39,17,80,'#555363','#242330','#10111d')}
    ${radial('iris',51,84,77,'#ffc75c','#b6630d','#582713','#22131d','#100e16')}
    ${radial('eye',57,56,59,'#fff','#fffefa','#f0e7e3','#b59896')}
    ${radial('beak',59,22,82,'#fff56e','#ffc62c','#ff9412','#e05702','#932d00')}
    ${linear('chin',false,'#b93a00','#ff8d0a','#ffb22c','#ca4c02')}
    ${radial('inside',48,83,82,'#9d2337','#520817','#210813','#16060c')}
    ${radial('tongue',50,78,60,'#ff9391','#ff6167','#cf3240','#8d1125')}
    ${radial('feet',50,22,77,'#ffe85d','#ffb225','#fb7800','#d74700','#772a05')}
    ${radial('bow',69,21,88,'#ff6960','#fc2528','#b20a22','#67061c')}
    ${radial('shade',50,50,50,'#050f27','#061635')}
    <radialGradient id="@fade"><stop stop-color="#090624" stop-opacity=".59"/><stop offset="1" stop-color="#0e1736" stop-opacity="0"/></radialGradient>
    <radialGradient id="@cheek"><stop stop-color="#ff846f" stop-opacity=".48"/><stop offset="1" stop-color="#ffb690" stop-opacity="0"/></radialGradient>
    <pattern id="@mesh" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#000" opacity=".4"/><circle cx="3" cy="3" r=".75" fill="#fff" opacity=".13"/></pattern>
    <clipPath id="@mouthMask"><path id="@slot"/></clipPath>
    ${both(k=>`<clipPath id="@mask${k}"><path id="@lid${k}"/></clipPath>`)}
  </defs>
  <g transform="translate(200 0)" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cy="472" rx="134" ry="19" fill="url(#@fade)"/>
  ${both(k=>`<g id="@foot${k}" transform="translate(57 445)">
    <path fill="url(#@feet)" stroke="#ca5308" stroke-width="1.3" d="M-33 -19C-45 -5 -53 26 -27 27Q-9 35 7 28C31 34 55 24 47 8Q56 -7 30 -19C8 -32 -16 -38 -33 -19Z"/>
    <path d="M-34 24Q-19 22 -14 10M5 29Q18 25 21 12M47 9Q46 4 40 3" fill="none" stroke="#c04b0b" stroke-width="2.6"/>
    <path d="M-35 4Q-27 -11 -9 -10M-6 8Q1 -4 16 -1M25 3L34 4" fill="none" stroke="#ffed8c" opacity=".6" stroke-width="5"/>
  </g>`)}
  <g id="@body">
   <path d="M0 203C-108 203 -136 336 -109 404Q-88 456 0 455Q88 456 109 404C136 336 108 203 0 203Z" fill="url(#@body)"/>
   <path fill="url(#@belly)" d="M0 239C-55 242 -94 318 -91 383Q-90 449 0 451Q90 449 91 383C94 318 55 242 0 239Z"/>
   ${fluff(0,370,90,80,0,Math.PI,110,'#fff6ec',.46)}
   ${both(k=>`<g transform="translate(84 305)"><g id="@wing${k}">
    <path d="${wingPath}" fill="url(#@wing)" stroke="#121a2a" stroke-width="1.3"/>
    <path fill="#999cac" opacity=".25" d="M-7 -11C11 -30 41 0 50 43Q23 -4 -7 -11"/>
    <path d="M33 84Q50 105 52 72" fill="none" stroke="#5e859c" stroke-width="2.8" opacity=".45"/>
   </g></g>`)}
   <ellipse cy="277" rx="101" ry="51" fill="url(#@fade)"/>
   <g id="@head">
    <path d="M-133 150C-155 -21 155 -21 133 150" fill="none" stroke="#211922" stroke-width="26"/>
    <path d="M-133 143C-153 -22 153 -22 133 143" fill="none" stroke="url(#@gold)" stroke-width="16"/>
    <path d="M-132 109C-110 -20 109 -20 132 109" fill="none" stroke="#fff489" stroke-width="2.8"/>
    <path d="M-124 180C-130 90 -87 39 0 35C87 39 130 90 124 180C128 235 69 274 0 271C-69 274 -128 235 -124 180" fill="url(#@black)"/>
    ${fluff(0,159,125,123,-2.58,-.56,230,'#212736',.8)}
    ${fluff(0,159,126,123,-2.59,-1.69,115,'#76e3fe',.51)}
    ${fluff(0,159,126,123,-1.53,-.5,96,'#d1b6a0',.37)}
    <path d="M-34 48Q-26 30 -14 30L-18 24Q-6 24 0 34Q1 23 -4 19Q17 25 18 40Q21 31 26 33L22 48Q-12 58 -34 48" fill="#30313e"/>
    <path d="M-25 44Q-10 35 -16 28M-3 45Q5 39 0 24M8 46Q18 39 22 36" fill="none" stroke="#464454" stroke-width="2"/>
    <path d="M-32 44Q-24 36 -12 35Q-21 28 -16 26M-2 34Q4 35 1 23" stroke="#57cfe2" stroke-width="1.5" fill="none" opacity=".8"/>
    <path d="M0 169C-12 169 -7 61 -52 62C-93 61 -97 117 -108 149C-132 207 -99 261 0 266C99 261 132 207 108 149C97 117 93 61 52 62C7 61 12 169 0 169" fill="url(#@white)"/>
    ${fluff(0,188,110,77,.25,2.88,200,'#f6ddc9',.65)}
    ${both(k=>`
    <ellipse cx="81" cy="187" rx="31" ry="24" fill="url(#@cheek)"/>
    <g transform="translate(51 136)">
      <ellipse rx="38" ry="42" cy="-2" fill="url(#@fade)" opacity=".35"/>
      <g clip-path="url(#@mask${k})">
        <ellipse rx="34" ry="38" fill="url(#@eye)"/>
        <g id="@iris${k}">
          <ellipse rx="20" ry="22.5" fill="url(#@iris)" stroke="#271328" stroke-width="1.5"/>
          <path d="M-15 11Q-7 23 9 18" fill="none" stroke="#ffc34f" stroke-width="1.55" opacity=".65"/>
          <ellipse rx="14" ry="16.5" cy="-1.5" fill="#120c13"/>
          <ellipse cy="-9" rx="13" ry="6.5" fill="#4b7199" opacity=".28"/>
          <circle cx="${k==='R'?-8:8}" cy="-10.2" r="5.1" fill="white"/>
          <circle cx="${k==='R'?6:-6}" cy="4.7" r="2.5" fill="white" opacity=".88"/>
        </g>
      </g>
      <path id="@lash${k}" stroke="#211720" fill="none" stroke-width="4.5"/>
      <path id="@lower${k}" stroke="#672e21" fill="none" opacity=".48" stroke-width="1.7"/>
      <g id="@brow${k}">
        <path d="M-29 -37C-25 -65 8 -67 36 -30Q-5 -54 -29 -37" fill="url(#@black)"/>
        <path d="M-22 -48Q-2 -65 21 -41" fill="none" stroke="#867579" stroke-width="1.8" opacity=".5"/>
      </g>
    </g>
    <g transform="translate(127 156) rotate(-7)">
     <rect x="-16" y="-53" width="25" height="105" rx="12" fill="url(#@rubber)"/>
     <rect x="1" y="-66" width="18" height="31" rx="4" fill="url(#@rim)"/>
     <rect y="-48" width="25" height="99" rx="10" fill="url(#@rim)" stroke="#a76513"/>
     <ellipse cx="20" rx="16" ry="43" fill="url(#@gold)" stroke="#ffe665" stroke-width="1.7"/>
     <ellipse cx="26" rx="10" ry="33" fill="url(#@rim)"/>
     <path d="M6 -38V31M26 -24Q32 -20 32 -10" fill="none" stroke="#fffedf" stroke-width="2.5" opacity=".68"/>
     <path d="M4 -25H12M4 -20H12M4 -15H12" stroke="#ae6307" stroke-width="2"/>
    </g>`)}
    <g transform="translate(0 179)" id="@beak">
      <ellipse id="@beakShadow" cy="13" rx="60" ry="31" fill="url(#@fade)" opacity=".46"/>
      <path id="@jaw" fill="url(#@chin)" stroke="#b3490d" stroke-width="1.5"/>
      <g clip-path="url(#@mouthMask)">
        <rect x="-55" y="-12" width="110" height="84" fill="url(#@inside)"/>
        <g id="@tongue">
          <path fill="url(#@tongue)" d="M-35 7Q-32 -20 0 -11Q31 -25 36 6V32H-36Z"/>
          <path fill="none" stroke="#ac2338" stroke-width="2" d="M0 -11Q4 -5 3 1"/>
        </g>
      </g>
      <path d="M-45 -4C-17 0 -17 -24 0 -24C17 -24 17 0 45 -4Q43 6 15 6Q0 11 -15 6Q-43 6 -45 -4" fill="url(#@beak)" stroke="#bb4e0f" stroke-width="1.1"/>
      <path d="M-6 -20Q2 -24 8 -18" fill="none" stroke="#fffcaa" stroke-width="3"/>
      ${both(()=>'<ellipse cx="14" cy="-11" rx="2.5" ry="1.25" fill="#a44d0c" transform="rotate(34 14 -11)"/>')}
    </g>
    <circle cx="155" cy="179" r="7.5" fill="#3b2b21" stroke="#c57b28" stroke-width="2.5"/>
    <path d="M155 179Q153 221 101 221" fill="none" stroke="#181622" stroke-width="10"/>
    <path d="M153 179Q150 215 104 219" fill="none" stroke="#837e85" stroke-width="3.4"/>
    <g transform="translate(92 222) rotate(-15)">
      <rect x="-19" y="-14" width="40" height="28" rx="14" fill="url(#@mic)"/>
      <rect x="-18" y="-13" width="38" height="26" rx="13" fill="url(#@mesh)"/>
    </g>
   </g>
   <g id="@bow">
    <ellipse cy="8" rx="77" ry="39" fill="url(#@fade)" opacity=".7"/>
    ${both(()=>`<path d="M5 -6C48 -38 61 -38 58 0C54 36 51 39 7 12Z" fill="url(#@bow)" stroke="#990a1b" stroke-width="1.2"/>
      <path fill="#7c081a" opacity=".8" d="M7 -3Q28 1 47 -10Q26 4 9 5ZM6 6Q32 4 46 19Q24 11 6 11"/>
      <path d="M22 -13Q47 -33 53 -24" stroke="#ff9a75" opacity=".65" fill="none" stroke-width="2.3"/>`)}
    <rect x="-12" y="-13" width="24" height="29" rx="7" fill="url(#@bow)" stroke="#a31523" stroke-width="1.5"/>
   </g>
  </g></g></svg>`.replaceAll('@',id)

  const joints={}
  for(const node of el.querySelectorAll('svg [id]'))joints[node.id.slice(id.length)]=node
  function set(key,attr,value) {
    const v=String(value)
    if(joints[key].getAttribute(attr)!==v)joints[key].setAttribute(attr,v)
  }
  const move=(key,value)=>set(key,'transform',value)
  const path=(key,value)=>set(key,'d',value)
  function pose({mouth=0,blink=0,x=0,y=0,emotion='happy',wingL=0,wingR=0,step=0,tilt=0,bob=0}={}) {
    const laugh=emotion==='laugh', wow=emotion==='wow', kind=emotion==='kind'
    move('body','translate(0 '+(bob*7-Math.abs(step)*5)+') scale(1 '+(1-bob*.017)+')')
    move('head','translate(0 '+(bob*5-(wow?4:0))+') rotate('+(tilt*9)+' 0 218)')
    move('bow','translate(0 '+(280+bob*4)+') rotate('+(tilt*4-step*6)+')')
    for(const s of [-1,1]) {
      const k=s===1?'R':'L', wing=s===1?wingR:wingL
      const lift=Math.max(0,step*s)
      move('foot'+k,'translate('+(57+6*lift)+' '+(445-24*lift)+') rotate('+(-14*lift)+')')
      move('wing'+k,'scale('+(1-.20*Math.sin(wing*Math.PI)-.07*wing)+' 1) rotate('+(-119*wing+step*s*6)+')')
      const shut=laugh||emotion==='wink'&&s===1?1:blink
      const opening=1-shut
      const top=10-(wow?11:4)*opening
      const upper='M-29 '+top+'C'+(-29+16*shut)+' '+(-41+34*shut)+' '+(29-16*shut)+' '+(-41+34*shut)+' 29 '+top
      const lower='M-29 '+top+'C'+(-29+16*shut)+' '+((wow?37:28)*opening-7*shut)+' '+(29-16*shut)+' '+((wow?37:28)*opening-7*shut)+' 29 '+top
      path('lid'+k,upper+'C'+(29-16*shut)+' '+((wow?37:28)*opening-7*shut)+' '+(-29+16*shut)+' '+((wow?37:28)*opening-7*shut)+' -29 '+top+'Z')
      path('lash'+k,upper)
      path('lower'+k,lower)
      move('iris'+k,'translate('+(-6+x*7*s)+' '+(y*6+(wow?-2:2))+') scale('+(wow?.88:1)+')')
      move('brow'+k,'translate(0 '+(wow?-9:kind?-1:laugh?3:shut*5-3*mouth)+') rotate('+(kind?19:emotion==='wink'?(s===1?-8:7):-3*mouth)+' 0 -45)')
    }
    const open=Math.max(laugh?.83:wow?.44:0,mouth)
    const curve=kind?.84:1
    move('beak','translate(0 179) scale('+(wow?.61:1)+' '+curve+')')
    move('beakShadow','translate(0 '+(open*30)+')')
    const bottom=9+46*open
    path('jaw','M-45 -4C-31 '+(11+15*open)+' -16 '+(23+40*open)+' 0 '+(23+40*open)+'C16 '+(23+40*open)+' 31 '+(11+15*open)+' 45 -4Z')
    path('slot','M-43 -4Q0 8 43 -4C34 '+(10+20*open)+' 13 '+bottom+' 0 '+bottom+'C-13 '+bottom+' -34 '+(10+20*open)+' -43 -4Z')
    move('tongue','translate(0 '+(bottom-10)+')')
    set('tongue','opacity',Math.min(1,open*1.4))
    set('slot','transform','scale(1 '+Math.min(1,open*6)+')')
  }
  pose()
  return pose
}

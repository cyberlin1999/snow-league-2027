// Plombir's face is in head coordinates. +Z looks towards the audience, +Y up.
function attachFace(THREE, head, mat) {
  const pi=Math.PI, {sin,cos,pow,sqrt,abs,exp,max,min}=Math
  const clamp=(v,lo,hi)=>max(lo,min(hi,v))
  const root=new THREE.Group()
  root.name='Plombir · face'
  head.add(root)
  const fur=mat(0xffffff,.9), dark=mat(0x1b1521,.79), liner=mat(0x251721,.6)
  fur.vertexColors=true
  const bill=mat(0xff9814,.35), lip=mat(0xf7780c,.42), nostril=mat(0x77330c,.77)
  const cavity=mat(0xffffff,.86), tongue=mat(0xff626e,.56)
  cavity.vertexColors=true
  // Parametric patches share index buffers across poses. Normals follow deformation.
  function surface(name,N,M,material,parent=root) {
    const geo=new THREE.BufferGeometry(), idx=[]
    const xyz=new THREE.BufferAttribute(new Float32Array(3*(N+1)*(M+1)),3)
    const uv=new THREE.BufferAttribute(new Float32Array(2*(N+1)*(M+1)),2)
    for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
      const k=j*(N+1)+i
      uv.setXY(k,i/N,j/M)
      if(i<N&&j<M)idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)
    }
    geo.setAttribute('position',xyz)
    geo.setAttribute('uv',uv)
    geo.setIndex(idx)
    const mesh=new THREE.Mesh(geo,material)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.material.side=THREE.DoubleSide
    parent.add(mesh)
    function update(fn) {
      for(let j=0,k=0;j<=M;j++)for(let i=0;i<=N;i++,k++){
        const p=fn(i/N,j/M,k)
        xyz.setXYZ(k,p[0],p[1],p[2])
      }
      xyz.needsUpdate=true
      geo.computeVertexNormals()
    }
    return {mesh,geo,xyz,uv,update}
  }
  function colors(p){
    const c=new THREE.BufferAttribute(new Float32Array(p.xyz.count*3),3)
    p.geo.setAttribute('color',c)
    return c
  }
  const depth=(x,y)=>1.03*sqrt(max(.001,1-(x/1.15)**2-(y/1.08)**2))
  const gaussian=(x,y)=>exp(-(x*x+y*y))
  function cheek(x,y) {
    return .05+.086*gaussian((abs(x)-.61)/.305,(y+.235)/.265)
      +.054*gaussian(x/.65,(y+.59)/.37)
  }
  const faceZ=(x,y)=>depth(x,y)+cheek(x,y)
  const mask=surface('Vanilla cheeks',88,52,fur)
  mask.mesh.userData.fluff=true
  const blush=colors(mask)
  const ivory=new THREE.Color(0xfff6e8), rose=new THREE.Color(0xff796e), shade=new THREE.Color(0x956057)
  mask.update((u,v,k)=>{
    const a=sin((u-.5)*pi), x=a*1.056, r=sqrt(max(.0001,1-a*a))
    const top=r*(.82-.947*exp(-((x/.234)**2)))
    const bot=-.99*r
    const y=bot+(top-bot)*v
    const rim=max(pow(1-sin(pi*v),6),pow(abs(a),42))
    const z=depth(x,y)+cheek(x,y)*(1-rim)-.018*rim
    const blushSpot=gaussian((abs(x)-.735)/.197,(y+.226)/.146)
    const socket=gaussian((abs(x)-.439)/.31,(y-.132)/.307)
    const chin=gaussian(x/.38,(y+.345)/.16)
    const col=ivory.clone().lerp(rose,blushSpot*.85).lerp(shade,min(.9,.62*socket+.47*chin+.12*rim))
    blush.setXYZ(k,col.r,col.g,col.b)
    return [x,y,z]
  })

  // Hand-painted iris map. The highlights and iris travel together inside each eyelid.
  const paper=document.createElement('canvas')
  paper.width=paper.height=512
  const g=paper.getContext('2d')
  g.fillStyle='#fffdf8';g.fillRect(0,0,512,512)
  function oval(x,y,w,h,fill) {
    g.beginPath();g.ellipse(x,y,w,h,0,0,pi*2);g.fillStyle=fill;g.fill()
  }
  function gradient(x,y,r,stops){
    const paint=g.createRadialGradient(x,y,0,x,y,r)
    stops.forEach(([t,c])=>paint.addColorStop(t,c));return paint
  }
  oval(256,256,95,106,'#23111b')
  oval(256,256,90,100,gradient(250,328,153,[[0,'#fff8a0'],[.29,'#e98b16'],[.69,'#813014'],[1,'#231330']]))
  for(let i=0;i<164;i++){
    const a=pi*2*i/164
    const len=.74+.15*sin(37*i), size=.96+.03*cos(i)
    g.beginPath()
    g.moveTo(256+len*90*cos(a),256+len*100*sin(a))
    g.lineTo(256+size*90*cos(a),256+size*100*sin(a))
    g.strokeStyle=i%2?'#ffd88077':'#5d22145c';g.lineWidth=i%3===0?2:1;g.stroke()
  }
  oval(256,251,68,78,'#130d14')
  const shine=g.createLinearGradient(0,157,0,258)
  shine.addColorStop(0,'#687495cc');shine.addColorStop(1,'#35538511')
  oval(256,214,79,44,shine)
  oval(224,207,22,24,'white')
  oval(299,267,12,12,'#ffffffef')
  oval(264,190,6,6,'#d5faff')
  oval(232,315,7,5,'#fff2d4cd')
  const irisTexture=new THREE.CanvasTexture(paper)
  irisTexture.colorSpace=THREE.SRGBColorSpace
  irisTexture.anisotropy=4
  const eyes=[]
  for(const s of [-1,1]){
    const eyeMat=mat(0xfffcf6,.49)
    eyeMat.map=irisTexture
    eyeMat.emissive.set(0xffffff)
    eyeMat.emissiveMap=irisTexture
    eyeMat.emissiveIntensity=.15
    const eye=surface('Amber eye',32,14,eyeMat)
    const arch=surface('Upper lashes',34,8,liner)
    const waterline=surface('Lower eyelid',32,6,mat(0x9a6d5e,.81))
    const brow=surface('Velvet eyebrow',36,10,dark)
    const cx=s*.427, cy=.099
    const upper=(u,r,shut,wow)=>cy+.02+r*((wow?.321:.28)*(1-shut)+.068*shut)-.011*s*u
    const lower=(u,r,shut,wow)=>cy+.02+r*(-(wow?.279:.24)*(1-shut)+.068*shut)-.011*s*u
    let closed=0
    const zEye=(x,y)=>faceZ(x,y)+.012+.133*(1-closed)*max(0,1-((x-cx)/.298)**2-((y-cy)/.352)**2)
    let lastState='',lastX=-8,lastY=-8
    eyes.push((bx,by,shut,emotion,lift,asym)=>{
      brow.mesh.position.y=.069*lift+.058*asym*s
      brow.mesh.position.z=-.036*lift-.023*asym*s
      const state=shut+emotion, wow=emotion==='wow', kind=emotion==='kind'
      if(lastState!==state){
        closed=shut
        eye.mesh.visible=shut<.996
        eye.update((i,j)=>{
          const u=sin((i-.5)*pi), r=sqrt(max(0,1-u*u)), x=cx+.275*u
          const y=lower(u,r,shut,wow)*(1-j)+upper(u,r,shut,wow)*j
          return [x,y,zEye(x,y)]
        })
        for(const above of [true,false]){
          const line=above?arch:waterline
          line.mesh.visible=above||shut<.95
          line.update((i,j)=>{
            const u=sin((i-.5)*pi), r=sqrt(max(0,1-u*u)), x=cx+.275*u
            const y=(above?upper:lower)(u,r,shut,wow)
            const rad=(above?.026:.008)*(.31+.69*r)
            return [x,y+sin(j*pi*2)*rad,zEye(x,y)+cos(j*pi*2)*rad+.001]
          })
        }
        brow.update((i,j)=>{
          const u=2*i-1, x=cx+u*.243
          const inner=-s*u
          const y=.452+.079*(1-u*u)+.006*inner+(wow?.062:kind?.069*inner:shut*.046)
          const thick=.003+pow(max(0,sin(pi*i)),.64)*(.044+.012*inner)
          const yy=y+thick*cos(2*pi*j)
          const top=sqrt(1-(x/1.056)**2)*(.82-.947*exp(-((x/.234)**2)))
          const rim=clamp((top-yy+.02)*11,0,1)
          return [x,yy,depth(x,yy)+cheek(x,yy)*rim+.021+thick*sin(2*pi*j)*.94]
        })
      }
      if(state!==lastState||Math.abs(bx-lastX)>.002||Math.abs(by-lastY)>.002){
        const px=cx-s*.035+bx*.054, py=cy+.014-by*.054
        const f=wow?.922:.897
        for(let i=0;i<eye.xyz.count;i++){
          eye.uv.setXY(i,.5+(eye.xyz.getX(i)-px)*f,.5+(eye.xyz.getY(i)-py)*f)
        }
        eye.uv.needsUpdate=true
        lastState=state;lastX=bx;lastY=by
      }
    })
  }

  // The mandibles hinge at the smile corners. Their edges meet at rest.
  const billRoot=new THREE.Group()
  root.add(billRoot)
  const upper=surface('Upper beak',44,14,bill,billRoot)
  const jaw=surface('Lower beak',44,13,lip,billRoot)
  const mouth=surface('Inner beak',44,14,cavity,billRoot)
  const pink=surface('Tongue',24,9,tongue,billRoot)
  const throat=colors(mouth)
  const nostrils=[-1,1].map(s=>[s,surface('Nostril',12,7,nostril,billRoot)])
  const throatRed=new THREE.Color(0x8b1929), throatDark=new THREE.Color(0x200711)
  for(let k=0;k<mouth.xyz.count;k++){
    const c=throatRed.clone().lerp(throatDark,mouth.uv.getY(k))
    throat.setXYZ(k,c.r,c.g,c.b)
  }
  let prevOpen=-1,prevEmotion,prevShape=-1
  function smile(open,emotion,shape) {
    const wide=emotion==='laugh'
    const half=(wide?.435:.39)-.128*shape+.022*open
    const y0=-.266+.023*shape
    const lipY=u=>y0+(.084-.091*shape)*u*u+.018*pow(abs(u),6)+open*.034*(1-u*u)
    const floor=u=>lipY(u)-(.012+open*(.317+.051*shape))*pow(max(0,1-u*u),1.13-.49*shape)
    const tip=.32+.074*shape
    const lipZ=u=>faceZ(half*u,lipY(u))+.018+tip*(1-u*u)
    const floorZ=u=>faceZ(half*u,floor(u))+.018+(tip-.028-.078*open)*(1-u*u)
    const top=(u,v)=>{
      const x=half*u
      const h=(.206+shape*.02)*pow(1-u*u,2.07)
      const y=lipY(u)+h*sin(v*pi/2)
      return [x,y,faceZ(x,y)+.018+tip*(1-u*u)*cos(v*pi/2)-v*v*.038]
    }
    upper.update((i,j)=>top(i*2-1,j))
    for(const [s,hole] of nostrils)hole.update((i,j)=>{
      const u=(i-.5)*2
      const a=s*(.295+.039*u)
      const v=.489+.021*u+.042*(2*j-1)*sqrt(max(0,1-u*u))
      const p=top(a,v)
      p[1]+=.002;p[2]+=.004
      return p
    })
    jaw.update((i,j)=>{
      const u=i*2-1, x=u*half, v=1-j
      const y=floor(u)-(.121-.038*open)*(1-u*u)*sin(v*pi/2)
      return [x,y,faceZ(x,y)+.018+(tip-.028-.078*open)*(1-u*u)*cos(v*pi/2)-v*v*.04]
    })
    function inner(u,v) {
      const x=u*half, y=floor(u)*(1-v)+lipY(u)*v
      const z=floorZ(u)*(1-v)+lipZ(u)*v-.149*(1-u*u)*sin(pi*v)
      return [x,y,max(z,faceZ(x,y)+.016)]
    }
    mouth.update((i,j)=>inner(i*2-1,j))
    pink.mesh.visible=open>.085
    pink.update((i,j)=>{
      const u=i*2-1
      const v=.046+j*(.385+.048*sin(abs(u)*pi*1.65))*sqrt(max(0,1-u*u))
      const p=inner(u*.651,v)
      p[2]+=.009+.025*sin(j*pi)*(1-u*u)
      return p
    })
  }
  function pose({mouth=0,blink=0,x=0,y=0,emotion='happy',round=0,beat=0,asym=0,wink=0}={}) {
    const openness=clamp(mouth*1.03,0,1)
    const shape=clamp(round*.88+(emotion==='wow'?.27:0),0,1)
    const closed=clamp(blink,0,1)
    eyes.forEach((update,i)=>{
      const shut=max(closed,i===1?wink:0,emotion==='laugh'?.22:0)
      update(clamp(x,-1,1),clamp(y,-1,1),shut,emotion,beat,asym)
    })
    if(abs(openness-prevOpen)>.009||abs(shape-prevShape)>.012||emotion!==prevEmotion) {
      smile(openness,emotion,shape)
      prevOpen=openness;prevEmotion=emotion;prevShape=shape
    }
  }
  pose()
  return pose
}

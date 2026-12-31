// Shared studio lighting and reflection panels. Z increases towards the TV audience.
function studio(canvas,w,h,scene){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})
 renderer.setSize(w,h,false)
 renderer.setClearColor(0,0)
 renderer.outputColorSpace=THREE.SRGBColorSpace
 renderer.toneMapping=THREE.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.08
 scene.add(new THREE.HemisphereLight(0xfffaff,0xc6ceff,1.22))
 function light(color,power,...xyz){
  const l=new THREE.DirectionalLight(color,power);l.position.set(...xyz);scene.add(l)
 }
 light(0xfff1df,2.1,-3,6,5)
 light(0xffbd68,4.6,4,4,-4)
 light(0x69dfff,4.2,-5,1,-4)
 const env=document.createElement('canvas');env.width=512;env.height=256
 const c=env.getContext('2d')
 c.fillStyle='#323445';c.fillRect(0,0,512,256)
 for(const x of [12,136,245,360,455]){
  c.fillStyle=x===136?'#a4dfff':x===360?'#ffe6bc':'#ffffff'
  c.fillRect(x,42,27,94)
  c.fillRect(x+34,42,6,85)
  c.fillStyle='#80705c';c.fillRect(x-20,184,60,19)
 }
 c.fillStyle='#e0e4ff';c.fillRect(0,0,512,23)
 const t=new THREE.CanvasTexture(env);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;scene.environment=t
 return renderer
}
function hostModel(el){
 const canvas=document.createElement('canvas')
 try{
 const V=THREE.Vector3,scene=new THREE.Scene(),renderer=studio(canvas,704,880,scene)
 const camera=new THREE.PerspectiveCamera(23,.8,.2,32)
 camera.position.set(0,2.66,14.15);camera.lookAt(0,2.27,0)
 const bounce=new THREE.DirectionalLight(0xb1e2ff,.56)
 bounce.position.set(3,.7,4);scene.add(bounce)
 renderer.toneMappingExposure=.99
 const mat=(color,roughness=.55,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
 function group(parent,x=0,y=0,z=0){const o=new THREE.Group();parent.add(o);o.position.set(x,y,z);return o}
 function mesh(parent,geo,m,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o}
 function egg(parent,m,x,y,z,w,h,d){
  const o=mesh(parent,new THREE.SphereGeometry(1,48,32),m,x,y,z)
  o.scale.set(w,h,d);return o
 }
 function tube(parent,points,m,r){
  return mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new V(...p))),40,r,12,false),m)
 }
 const bird=group(scene),head=group(bird,0,3.15)
 const bodyPose=buildBody(THREE,bird,mat)
 const black=mat(0x12233d,.77),gold=mat(0xffb639,.24,.76),metal=mat(0x434960,.28,.65),leather=mat(0x21192b,.69),felt=mat(0x141321,.94)
 egg(head,black,0,0,0,1.15,1.08,1.03).userData.fluff=true
 const facePose=attachFace(THREE,head,mat)
 const hatPose=makeShowHat(head,mat)
 // Two-layer padded headphones and polished rims.
 const arc=(size,z)=>Array.from({length:21},(_,i)=>{const a=Math.PI*i/20;return [size*Math.cos(a),size*.993*Math.sin(a),z]})
 tube(head,arc(1.16,-.1),leather,.076)
 tube(head,arc(1.216,-.083),gold,.053)
 for(const side of [-1,1]){
  const ear=group(head,side*1.095,0,.036)
  ear.rotation.set(.15,-side*.19,-side*.065)
  egg(ear,leather,0,0,0,.203,.488,.384)
  egg(ear,gold,side*.133,0,0,.171,.487,.399)
  egg(ear,metal,side*.225,0,0,.12,.385,.311)
  egg(ear,mat(0x007b92,.28,.38),side*.25,0,0,.112,.35,.295)
  egg(ear,gold,side*.34,0,0,.051,.157,.133)
  for(const r of [.25,.32]){
   const rim=mesh(ear,new THREE.TorusGeometry(r,.014,6,48),gold,side*.322,0,0)
   rim.rotation.y=Math.PI/2;rim.scale.x=.8
  }
  tube(ear,[[side*.02,.48,0],[side*.136,.38,.16],[side*.202,.1,.23]],gold,.04)
 }
 tube(head,[[1.274,-.05,.322],[1.31,-.32,.52],[1.15,-.54,.87],[.77,-.59,1.011]],metal,.037)
 const mic=egg(head,felt,.76,-.584,1.007,.185,.121,.129)
 const tally=mat(0xfc2715,.3)
 tally.emissive.set(0xff180a)
 egg(head,tally,.855,-.56,1.112,.026,.026,.018)
 mic.rotation.z=.18
 mic.userData.fluff=true
 // Sparse colour-matched down along surface normals, including cheek contours.
 const fluff=[]
 bird.traverse(o=>{if(o.userData.fluff)fluff.push(o)})
 let seed=47
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(const obj of fluff){
  const geo=obj.geometry,a=geo.attributes.position,n=geo.attributes.normal,colors=geo.attributes.color
  if(!a||!n)continue
  const pos=[],col=[],base=obj.material.color
  const samples=clamp(a.count*3,400,10500)
  const index=geo.index
  const vec=new V()
  function sample(k,u,v,attr){
   const at=i=>vec.fromBufferAttribute(attr,index?index.getX(k+i):k+i)
   return new V().addScaledVector(at(0),1-u-v).addScaledVector(at(1),u).addScaledVector(at(2),v)
  }
  for(let i=0;i<samples;i++){
   const k=Math.floor(rand()*(index?.count||a.count)/3)*3,r1=Math.sqrt(rand()),r2=rand()
   const v=sample(k,1-r1,r1*r2,a),normal=sample(k,1-r1,r1*r2,n).normalize()
   const size=.009+rand()*.022
   const tail=v.clone().addScaledVector(normal,size);tail.y-=.008+rand()*.016;tail.x+=(rand()-.5)*.02
   pos.push(v.x,v.y,v.z,tail.x,tail.y,tail.z)
   const b=colors?new THREE.Color().fromBufferAttribute(colors,index?index.getX(k):k).multiply(base):base.clone()
   if(b.r<.11)b.lerp(new THREE.Color(0x7995c5),.18*rand())
   b.multiplyScalar(.65+.55*rand())
   col.push(b.r,b.g,b.b,b.r,b.g,b.b)
  }
  const hair=new THREE.BufferGeometry()
  hair.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  hair.setAttribute('color',new THREE.Float32BufferAttribute(col,3))
  obj.add(new THREE.LineSegments(hair,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.23})))
 }
 // Soft contact shadow on a plane under the feet.
 const tile=document.createElement('canvas');tile.width=tile.height=128
 const c=tile.getContext('2d'),shade=c.createRadialGradient(64,64,0,64,64,64)
 shade.addColorStop(0,'#020721fc');shade.addColorStop(.44,'#020721c7');shade.addColorStop(1,'#02072100');c.fillStyle=shade;c.fillRect(0,0,128,128)
 const shadow=mesh(scene,new THREE.PlaneGeometry(3.17,.46),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(tile),transparent:true,depthWrite:false}),0,-.056,.12)
 const rostrum=group(scene,0,-.075,0)
 for(const [r,y,h,color,metalness] of [[1.55,-.1,.154,0x0d2753,.41],[1.56,-.16,.032,0xffbc49,.72],[1.56,-.003,.039,0xffcd68,.73],[1.52,.043,.059,0x2770a2,.39]]){
  const tier=mesh(rostrum,new THREE.CylinderGeometry(r,r,h,80),mat(color,.39,metalness),0,y,0)
  tier.scale.z=.77
 }
 shadow.rotation.x=-1.53;shadow.scale.y=3.6;shadow.position.y=.005
 el.replaceChildren(canvas)
 let backup
 canvas.addEventListener('webglcontextlost',()=>{backup=createPlombir(el)})
 function render(p){
  if(backup)return backup(p)
  const {x,y,tilt,bob,step,mouth,emotion,beat=0,focus=x,nod=0}=p
  rostrum.visible=!!p.onStage
  tally.emissiveIntensity=.08+mouth*2.4
  bird.position.y=.055*Math.abs(step)
  bird.scale.y=1-.018*bob
  bird.rotation.y=focus*.214+step*.105+(p.turn||0)
  bird.rotation.z=-tilt*.037+step*.042
  head.rotation.set(.104*y+nod+(emotion==='wow'?-.083:0),focus*.219,-tilt*.149)
  head.position.set(tilt*.06,3.15-.042*bob+.055*beat,.035*beat)
  hatPose(p);bodyPose(p);facePose(p)
  renderer.render(scene,camera)
 }
 render({x:0,y:0,tilt:0,bob:0,step:0,mouth:0,emotion:'happy'})
 return render
 }catch(e){console.warn('Пломбир в режиме 2D',String(e));return createPlombir(el)}
}

// Evening dress fitted to Plombir's pear-shaped silhouette. No network textures.
function dressPlombir(torso,bow,mat,weave){
 const {sin,cos,PI,sqrt,max,abs}=Math
 const gold=mat(0xffc362,.265,.76),midnight=mat(0x082445,.65),facing=mat(0x09629a,.41,.16),silk=mat(0x123461,.34,.11)
 const enamel=mat(0x00bdb5,.21,.29)
 for(const m of [midnight,facing,silk]){m.bumpMap=weave;m.bumpScale=.0026;m.side=THREE.DoubleSide}
 function part(parent,geom,material,x=0,y=0,z=0){
  const mesh=new THREE.Mesh(geom,material)
  mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 function stud(parent,x,y,z,r,material){
  const item=part(parent,new THREE.SphereGeometry(1,20,14),material,x,y,z)
  item.scale.set(r,r,r*.61);return item
 }
 function curve(path,material,r,n=28){
  const points=Array.from({length:n+1},(_,i)=>new THREE.Vector3(...path(i/n)))
  const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),n,r,6,false)
  return part(torso,geo,material)
 }
 function panel(path,material,m,n){
  const geo=new THREE.PlaneGeometry(1,1,m,n)
  const a=geo.attributes.position
  for(let i=0;i<a.count;i++)a.setXYZ(i,...path((i%(m+1))/m,Math.floor(i/(m+1))/n))
  geo.computeVertexNormals()
  return part(torso,geo,material)
 }
 const yAt=t=>.48+t*1.69
 // The front blends two overlapping volumes. A soft maximum leaves no crease
 // where the bib meets the jacket. Tail and sleeves stay free to move.
 function suit(s,t,a,offset=0){
  const y=yAt(t), h=(y-1.34)/1.19, radius=sqrt(max(0,1-h*h))
  const x=(1.09-.16*h)*radius*sin(a)
  const z=(.95-.09*h)*radius*cos(a)-.05
  const b=(y-1.265)/1.067
  const d=1-b*b-(x/(.91-.13*b))**2
  const bib=.502-.043*b+.532*sqrt(max(0,d)) + 2*Math.min(0,d)
  const front=cos(a)>0?.5*(z+bib+sqrt((z-bib)**2+.003)):z
  return [s*(x+sin(a)*offset),y,front+offset*cos(a)]
 }
 for(const s of [-1,1]){
  const cut=t=>.148+.49*t*t+.045*cos(t*PI*1.95)
  const jacket=(u,t)=>suit(s,t,cut(t)+(PI-cut(t))*u,.019)
  panel(jacket,midnight,64,42)
  curve(t=>jacket(0,t),gold,.013)
  curve(u=>jacket(u,0),silk,.031)
  // Peaked lapels with rolled satin facing, notches and gilt piping.
  function lapel(u,t){
   const v=.235+.765*t
   const peak=Math.max(0,1-abs(t-.73)*12)
   const notch=Math.max(0,1-abs(t-.805)*12)
   const spread=(.024+.505*sin(PI*t*.71)+.157*peak-.156*notch)
   return suit(s,v,cut(v)-.031+u*spread,.054+.048*sin(u*PI))
  }
  panel(lapel,facing,12,52)
  curve(t=>lapel(.01,t),gold,.021,52)
  curve(t=>lapel(.97,t),silk,.023,52)
  curve(t=>lapel(.887,t),gold,.008,52)
  for(const t of [.128,.263]){
   const [x,y,z]=suit(s,t,cut(t)+.092,.046)
   stud(torso,x,y,z,.063,gold)
  }
 }
 // Enamel brooch, waistcoat studs and a short watch chain.
 stud(bow,0,0,.179,.119,gold)
 stud(bow,0,0,.213,.088,enamel)
 stud(bow,-.018,.012,.247,.043,mat(0xffe795,.24,.41))
 for(const t of [.37,.495,.62]){
  const [,y,z]=suit(1,t,0)
  stud(torso,0,y,z-.025,.048,silk)
  stud(torso,0,y,z-.004,.031,gold)
 }
 const chain=(u,drop)=>suit(-1,.265+.112*u-drop*sin(PI*u),.265+.605*u,.071)
 curve(u=>chain(u,.136),gold,.013)
 curve(u=>chain(u,.089),gold,.009)
 stud(torso,...chain(1,0),.045,gold)
}

// Tilted silk top hat with a flared crown. Pivot just above the headband.
function makeShowHat(head,mat){
 const hat=new THREE.Group()
 hat.name='Chapeau';hat.position.set(-.49,1.019,.12);head.add(hat)
 const dark=mat(0x092442,.35,.14),ribbon=mat(0xc50c31,.41,.12),gold=mat(0xffc459,.24,.8)
 const crown=mat(0x16466b,.46),stone=mat(0x03cbcb,.19,.21)
 function add(g,m,x=0,y=0,z=0){
  const item=new THREE.Mesh(g,m);hat.add(item);item.position.set(x,y,z);return item
 }
 function spun(profile,m){
  const geo=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),48)
  m.side=THREE.DoubleSide
  return add(geo,m)
 }
 spun([[0,-.044],[.43,-.034],[.531,.001],[.543,.026],[.47,.041],[.377,.032],[.346,.254],[.4,.49],[.39,.526],[0,.53]],dark)
 spun([[.377,.035],[.369,.087],[.36,.193]],ribbon)
 spun([[.355,.208],[.351,.258],[.401,.489]],crown)
 for(const [y,r,t] of [[.012,.538,.014],[.196,.358,.012],[.502,.396,.014]]){
  add(new THREE.TorusGeometry(r,t,7,56),gold,0,y).rotation.x=Math.PI/2
 }
 const badge=new THREE.Group()
 badge.position.set(.088,.149,.368);badge.rotation.y=.23;hat.add(badge)
 const pts=[]
 for(let i=0;i<12;i++){
  const a=Math.PI*i/6,r=i%2?.054:.137
  pts.push(new THREE.Vector2(Math.sin(a)*r,Math.cos(a)*r))
 }
 badge.add(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts),{depth:.023,bevelSize:.007,bevelThickness:.006,bevelSegments:2}),gold))
 const gem=new THREE.Mesh(new THREE.SphereGeometry(.043,20,12),stone)
 badge.add(gem);gem.position.z=.036
 return ({tilt,bob,beat=0,step})=>{
  hat.rotation.set(.077+.036*bob,.2,-.02*tilt+.436+.041*step-.034*beat)
  hat.position.y=1.01+.037*beat+.018*Math.abs(step)
 }
}

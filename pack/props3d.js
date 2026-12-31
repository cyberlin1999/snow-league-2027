// Local PBR props. Geometry and samplers are shared by all copies of a prop;
// only the returned Group is transformed by the scene.
function makeBauble(THREE,variant=0) {
  return snowPropLibrary(THREE).bauble(variant)
}
function makePresent(THREE,index=0) {
  return snowPropLibrary(THREE).present(index)
}
function snowPropLibrary(T) {
  if(!snowPropLibrary.cache)snowPropLibrary.cache=new WeakMap()
  const cache=snowPropLibrary.cache
  if(cache.has(T))return cache.get(T)

  const {sin,cos,PI,sqrt,abs,max,min,pow}=Math
  const tau=2*PI, sat=x=>min(1,max(0,x))
  const indexOf=(x,n)=>((x|0)%n+n)%n
  function mesh(parent,name,geo,material) {
    const m=new T.Mesh(geo,material)
    m.name=name
    m.castShadow=m.receiveShadow=true
    parent.add(m)
    return m
  }

  // Pack all sub-surfaces with the same finish into one indexed draw.
  function builder() {
    const p=[],uv=[],color=[],idx=[],normal=[]
    function grid(n,m,point,flip=false) {
      const start=p.length/3
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const u=i/n,v=j/m
        const [x,y,z,light=1,U=u,V=v,dir]=point(u,v,i,j)
        p.push(x,y,z)
        uv.push(U,V)
        if(Array.isArray(light))color.push(...light)
        else color.push(light,light,light)
        if(dir)normal.push(...dir)
        if(i<n&&j<m) {
          const a=start+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1
          if(flip)idx.push(a,c,b,c,d,b)
          else idx.push(a,b,c,c,b,d)
        }
      }
    }
    function finish() {
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
      geo.setIndex(idx)
      if(normal.length===p.length)geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
      else geo.computeVertexNormals()
      geo.computeBoundingSphere()
      return geo
    }
    return {grid,finish}
  }
  function texture(bytes,w,h,srgb=true) {
    const map=new T.DataTexture(bytes,w,h,T.RGBAFormat)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    if(srgb)map.colorSpace=T.SRGBColorSpace
    map.anisotropy=2
    map.needsUpdate=true
    return map
  }
  // Signed distance to the closest arm of a snow crystal. Both the foil
  // stamped paper and the glass ornaments use this sixfold geometry.
  function snow(x,y) {
    const r=sqrt(x*x+y*y)
    if(r>1.08)return 5
    const a=Math.atan2(x,y)
    const t=a-Math.round(a*3/PI)*PI/3
    const w=abs(r*sin(t)),h=r*cos(t)
    const spine=max(w-.049,h-1)
    const top=max(abs(h-w*.87-.61)*.76-.045,w-.243)
    const low=max(abs(h-w*.83-.335)*.77-.038,w-.161)
    return min(spine,top,low,r-.144)
  }
  function sparkle(x,y) {
    return sqrt(abs(x))+sqrt(abs(y))-1
  }
  function hash(i) {
    let v=Math.imul(i^(i>>>16),0x7feb352d)
    v=Math.imul(v^(v>>>15),0x846ca68b)
    return ((v^(v>>>16))>>>0)/4294967296
  }

  // A shared equirectangular mask stores the gilding, enamel, glitter and
  // roughness. The visible motif is centred on the +Z meridian of SphereGeometry.
  let glass,metal,ornament,surface
  const jewelColors=[0xf01836,0x00bda6,0x9950ed,0x158bea,0xff7420]
  const lacquers=[]
  function makeMask(){
    const W=1024,H=512,N=W*H
    surface=new Uint8Array(N*4)
    // A single atlas packs the snow crystal, spruce, eight-point star and
    // faceted ice diamond. Only a small area under the medallion differs.
    for(let j=0;j<H;j++){
      const lat=((j+.5)/H-.5)*PI,ay=abs(lat)
      for(let i=0;i<W;i++){
        const k=j*W+i, n=hash(k)
        const phi=((i+.5)/W-.25)*tau
        const x=phi-Math.round(phi*4/tau)*tau
        const y=lat, ax=abs(x), r=sqrt(x*x+y*y)
        let kind=0
        if(r<.50) {
          const d=snow(x/.463,y/.463)
          if(d<.036)kind=d<0?2:1
          if(r<.068)kind=1
          if(r<.033)kind=3
        }
        if(abs(r-.535)<.008||abs(r-.571)<.005)kind=1
        if(r>.48&&r<.55&&cos(24*Math.atan2(y,x))>.945)kind=2
        const dist=ay-.752-.064*cos(phi*8)
        if(abs(dist)<.018||abs(dist+.066)<.007)kind=1
        if(abs(dist-.067)<.019&&cos(phi*64)>.73)kind=2
        if(dist>.152&&dist<.32&&sparkle((ax-.39)/.11,(dist-.239)/.105)<0)kind=2
        if(dist>.36&&abs(cos(phi*16))>.954)kind=1
        if(sparkle((ax-PI/4)/.133,y/.172)<0)kind=1
        if(sparkle((ax-.606)/.066,(ay-.387)/.087)<0)kind=2
        if((ax-.37)**2+(ay-.245)**2<.00054)kind=2
        if(kind===0&&n>.991)kind=4
        surface.fill(kind,4*k,4*k+4)
        if(r<.48){
          const spruce=min(max(ax-.052,abs(y+.33)-.08),
            max(ax-(.387-y)*.64,.048-y),max(ax-(.257-y)*.68,-.117-y),max(ax-(.148-y)*.72,-.294-y))
          const a=Math.atan2(x,y),ray=a-Math.round(a*4/PI)*PI/4
          const star=r*(cos(ray)+abs(sin(ray))*3.24)
          const gem=abs(x)*1.26+ay
          const dot=(ax-.31)**2+(ay-.22)**2<.00069
          surface[4*k+1]=spruce<.023?((spruce<0&&abs(y-.09)>.018&&abs(y+.094)>.018)?2:1):dot?1:0
          surface[4*k+2]=star<.47?(star<.36&&r>.076?2:1):dot?2:0
          surface[4*k+3]=gem<.449?(gem>.4||gem<.1||min(ax,ay)<.015||abs(gem-.267)<.018?1:2):dot?2:0
        }
      }
    }
  }
  function glassFinish(i) {
    if(lacquers[i])return lacquers[i]
    if(!surface)makeMask()
    const c=jewelColors[i],raw=new Uint8Array(surface.length),grain=new Uint8Array(raw.length)
    const pattern=[0,1,2,3,2][i]
    const palette=[[c>>>16,(c>>>8)&255,c&255],[255,194,61],[255,245,216],[255,255,255],[255,207,124]]
    for(let j=0;j<512;j++) {
      const fade=.69+.31*sin(PI*(j+.5)/512)
      for(let x=0;x<1024;x++){
        const k=j*1024+x
        const kind=surface[4*k+pattern]
        const pigment=palette[kind]
        const light=kind?1:(fade*(.945+.075*hash(k+137)))
        grain[4*k]=kind===1?192:kind===2?151:kind===3?238:100
        grain[4*k+1]=(kind===1?46:kind===2?82:kind===4?25:52)+Math.round(11*hash(k))
        grain[4*k+2]=kind===1?216:kind===2?35:kind===4?233:98
        grain[4*k+3]=255
        for(let ch=0;ch<3;ch++)raw[k*4+ch]=min(255,pigment[ch]*light)
        raw[k*4+3]=255
      }
    }
    const roughMap=texture(grain,1024,512,false)
    return lacquers[i]=new T.MeshPhysicalMaterial({
      map:texture(raw,1024,512),roughnessMap:roughMap,metalnessMap:roughMap,
      bumpMap:roughMap,bumpScale:.0045,
      metalness:1,roughness:1,clearcoat:1,clearcoatRoughness:.105,
      emissive:0xffffff,emissiveMap:null,emissiveIntensity:.055,envMapIntensity:1.05
    })
  }
  function clasp() {
    const b=builder()
    // Fluted crown with a crimped scallop and rolled collars.
    b.grid(96,6,(u,v,i,j)=>{
      const a=tau*u,c=cos(16*a)
      const radius=[.212,.214,.197,.194,.188,.145,.0001][j]
      const r=radius+(j<4?.009:0)*c
      const h=[.966+.018*c,.991+.006*c,1.005,1.096,1.123,1.143,1.144][j]
      return [r*sin(a),h,r*cos(a),(.91+.085*c)*(j===0?.73:1)]
    })
    function ring(radius,tube,height,vertical=false) {
      b.grid(48,10,(u,v)=>{
        const a=tau*u,h=tau*v
        const r=radius+tube*cos(h)
        const x=r*sin(a), y=tube*sin(h),z=r*cos(a)
        return vertical?[x,height+z,-y]:[x,height+y,z]
      })
    }
    ring(.194,.014,1.096)
    ring(.188,.013,1.005)
    ring(.105,.019,1.241,true)
    return b.finish()
  }
  function bauble(i) {
    const item=new T.Group()
    item.name='Glass ornament'
    glass ||= new T.SphereGeometry(1,64,48)
    metal ||= new T.MeshStandardMaterial({color:0xffc54a,roughness:.225,metalness:.78,vertexColors:true})
    ornament ||= clasp()
    const finish=glassFinish(indexOf(i,5))
    finish.emissiveMap=finish.map
    mesh(item,'Blown glass',glass,finish)
    mesh(item,'Gilded crown and hanger',ornament,metal)
    return item
  }
  // One shared paper mesh, one shared ribbon mesh and a single draw for all
  // the loops and tails. Nearly all detail is on the bevels and silhouettes.
  function boxPart(b,x0,y0,z0,rx,ry,rz,r,shade,detail=0) {
    const ext=[rx,ry,rz]
    const samples=h=>detail?[-h,-h+r*.29,-h+r,h-r,h-r*.29,h]:[-h,-h+r,h-r,h]
    for(let axis=0;axis<3;axis++)for(const side of [-1,1]) {
      const u=(axis+1)%3,v=(axis+2)%3
      const cols=samples(ext[u]),rows=samples(ext[v])
      b.grid(cols.length-1,rows.length-1,(_,__,i,j)=>{
        const p=[0,0,0]
        p[axis]=ext[axis]*side;p[u]=cols[i];p[v]=rows[j]
        const q=p.map((val,k)=>min(ext[k]-r,max(-ext[k]+r,val)))
        const normal=new T.Vector3(p[0]-q[0],p[1]-q[1],p[2]-q[2]).normalize()
        const a=normal.toArray()
        const point=q.map((t,k)=>t+a[k]*r)
        const tint=shade(point[0],point[1],point[2])
        return [point[0]+x0,point[1]+y0,point[2]+z0,tint,p[u]*1.34,p[v]*1.34,a]
      },side<0)
    }
  }
  function wrapping() {
    const wrap=builder(),tape=builder(),bow=builder()
    const cover=(x,y,z)=>.82+.16*sat(.5+y)-.22*sat((y-.485)*12)
    const top=(x,y,z)=>1.1-.14*sat(.6-y*5)-.27*sat(1-3.6*(x*x+z*z))*sat(y*10)
    const satin=(x,y,z)=>.945+.12*y
    // Body bottom y=-.925, lid y=.173 to .453.
    boxPart(wrap,0,-.369,0,.691,.556,.691,.058,cover,1)
    boxPart(wrap,0,.313,0,.729,.14,.729,.038,top,1)
    // The two straps wrap around the box and its overhanging lid separately.
    boxPart(tape,0,-.368,0,.128,.557,.706,.015,satin)
    boxPart(tape,0,-.368,0,.706,.557,.128,.015,satin)
    boxPart(tape,0,.314,0,.134,.16,.75,.019,satin)
    boxPart(tape,0,.311,0,.75,.155,.134,.019,satin)
    // Two narrow foil rules at the lid's rim and foot of the package.
    boxPart(tape,0,.217,0,.732,.011,.732,.006,()=>1.15)
    boxPart(tape,0,-.815,0,.694,.009,.694,.005,()=>1.09)
    // Softly rounded centre of the knot.
    boxPart(tape,0,.603,.056,.134,.124,.166,.065,
      (x,y,z)=>.97+.18*y-.18*abs(x)/.134,1)

    // Curves of each satin loop fold back through the knot. A slight twist
    // catches side lights; selvedges are integral to the same surface.
    const rim=[-1,-.91,-.78,-.32,0,.32,.78,.91,1]
    const edgeTone=j=>j===0||j===8?1.32:j===1||j===7?.76:1
    for(const side of [-1,1]) {
      bow.grid(26,rim.length-1,(u,v,i,j)=>{
        const theta=tau*u
        const t=.5-.5*cos(theta)
        const h=sin(theta)
        const w=rim[j]
        const width=(.085+.097*t)*w
        const twist=side*.19+.28*cos(theta+.45)
        const x=side*(.054+.539*t+.029*h+width*.18)
        const y=.583+.113*t+(h>0?.166:.146)*h*(.5+t)+width*sin(twist)
          +.013*w*w-.009*cos(w*PI*1.65)*(1-t)
        const z=.045-.036*t+width*cos(twist)+.045*h
        const tone=(.97+.13*h-.18*(1-t)-.18*max(-h,0))*edgeTone(j)
        return [x,y,z,tone,1.7*u,.32*v]
      },side>0)
      // Separate wide cascading ends. Uneven swallowtail cuts avoid a rigid
      // mirrored front profile and keep the centre clear of the number label.
      bow.grid(17,rim.length-1,(u,v,i,j)=>{
        const w=rim[j]
        const cut=sat((u-.8)*5)*(1-abs(w))
        const t=u-.093*cut
        const corner=sat((t-.57)/.27)*PI*.5
        const across=sin(corner),down=1-cos(corner)
        const ribbon=.081+.043*sin(PI*t)
        const x=side*(.048+.384*pow(t,.87)+ribbon*w)
        const y=.566-.064*sin(t*PI*1.34)-.157*down
          -1.96*max(t-.84,0)+.016*sin(w*PI)+.014*w*across+.025*(side>0?1:0)*t
        const z=.108+.828*min(t,.57)+.188*across
          +.037*max(t-.84,0)+.024*sin(w*PI*.76)*across-.036*w*(1-across)
        return [x,y,z,(.91+.09*cos(PI*t)-.13*cos(w*PI))*edgeTone(j),1.1*t,.31*v]
      },side<0)
    }
    return [wrap.finish(),tape.finish(),bow.finish()]
  }
  const paint=[
    [0xe51e42,0xffcb46],[0x11afab,0xffe5a4],[0x634bd9,0xffb236],
    [0x1488e9,0xffdc65],[0xfc658c,0xfff0d6],[0x1fa66b,0xffba3c],
    [0xe77817,0x9b0945],[0x8334bf,0xffc9df],[0x0875a0,0xf52847]
  ]
  let parcel,paper,twill
  const materials=[]
  function presentFinish(i) {
    if(materials[i])return materials[i]
    if(!paper){
      const N=192,p=new Uint8Array(N*N*4),q=new Uint8Array(N*N*4)
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){
        const k=y*N+x
        const u=x/N,v=y/N,dx=(u-.25)-Math.round(u-.25),dy=(v-.25)-Math.round(v-.25)
        const a=snow(dx/.162,dy/.162)
        const b=sparkle((abs(dx)-.5)/.111,(abs(dy)-.5)/.111)
        const dot=(abs(dx)-.5)**2+dy*dy<.0015||dx*dx+(abs(dy)-.5)**2<.0015
        const hot=a<0||dot||b<0
        const base=hot?254:201+12*hash(k)
        p.set([base,base,base,255],4*k)
        const level=128+39*sin(tau*x/6)+39*cos(tau*y/6)+36*sin(tau*(x+y)/12)
        q.set([level,level,level,255],4*k)
      }
      paper=texture(p,N,N)
      twill=texture(q,N,N,false)
    }
    const [main,trim]=paint[i]
    const card=new T.MeshStandardMaterial({
      color:main,roughness:.38,metalness:.145,vertexColors:true,
      map:paper,bumpMap:paper,bumpScale:.00135,
      emissive:main,emissiveIntensity:.043
    })
    const silk=new T.MeshPhysicalMaterial({
      color:trim,roughness:.305,metalness:.356,vertexColors:true,
      sheen:.6,sheenColor:0xffe7cb,sheenRoughness:.38,
      bumpMap:twill,bumpScale:.0017,side:T.DoubleSide,
      emissive:trim,emissiveIntensity:.038
    })
    return materials[i]=[card,silk]
  }
  function present(i) {
    const item=new T.Group()
    item.name='Wrapped gift'
    parcel ||= wrapping()
    const [card,silk]=presentFinish(indexOf(i,9))
    mesh(item,'Printed paper',parcel[0],card)
    mesh(item,'Ribbon and trim',parcel[1],silk)
    mesh(item,'Ribbon folds',parcel[2],silk)
    return item
  }
  const lib={bauble,present}
  cache.set(T,lib)
  return lib
}

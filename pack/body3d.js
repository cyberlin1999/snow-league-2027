// A continuous pear-shaped torso, padded bib, webbed feet and jointed flippers.
// All coordinates are in the host's local frame. +Z faces the audience.
function buildBody(THREE, body, mat) {
  const {sin, cos, PI, pow, max, min, abs, exp, sign} = Math
  const clamp = x => max(0,min(1,x))
  const soft = (x,p) => sign(x)*pow(abs(x),p)
  const gauss = x => exp(-x*x)
  function group(parent,name,x=0,y=0,z=0) {
    const obj=new THREE.Group()
    obj.name=name
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }

  // Deform a closed sphere, then weld the lighting normals at the UV seam
  // and poles. No negative scales are needed on the mirrored limbs.
  function cushion(parent,name,material,fn,fluff=false,n=32,m=22) {
    const geo=new THREE.SphereGeometry(1,n,m)
    const p=geo.attributes.position, colors=[]
    for(let i=0;i<p.count;i++) {
      const [x,y,z,shadow=1,warm=0]=fn(p.getX(i),p.getY(i),p.getZ(i))
      p.setXYZ(i,x,y,z)
      colors.push(shadow,shadow*(1-warm*.075),shadow*(1-warm*.15))
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    material.vertexColors=true
    geo.computeVertexNormals()
    const normals=geo.attributes.normal
    function merge(start,end) {
      const v=new THREE.Vector3()
      for(let i=start;i<=end;i++) {
        v.x+=normals.getX(i);v.y+=normals.getY(i);v.z+=normals.getZ(i)
      }
      v.normalize()
      for(let i=start;i<=end;i++)normals.setXYZ(i,v.x,v.y,v.z)
    }
    merge(0,n)
    merge(m*(n+1),m*(n+1)+n)
    for(let j=1;j<m;j++) {
      const a=j*(n+1),b=a+n
      const v=new THREE.Vector3().fromBufferAttribute(normals,a)
      v.add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize()
      normals.setXYZ(a,v.x,v.y,v.z)
      normals.setXYZ(b,v.x,v.y,v.z)
    }
    geo.computeBoundingSphere()
    const mesh=new THREE.Mesh(geo,material)
    mesh.name=name
    mesh.castShadow=true
    mesh.receiveShadow=true
    if(fluff)mesh.userData.fluff=true
    parent.add(mesh)
    return mesh
  }

  const down=mat(0x191d2c,.83)
  const white=mat(0xfff6ed,.83)
  const flight=mat(0x242939,.74)
  const tips=mat(0x202434,.78)
  const gold=mat(0xff9719,.44)
  const torso=group(body,'plumage')

  // Flattened base and ample haunches, narrower under the chin.
  cushion(torso,'back',down,(x,y,z)=>{
    const width=1.035-.167*y+.023*gauss((y+.4)*4)
    return [width*soft(x,.94),1.34+1.19*soft(y,.92),
      (.894-.093*y)*z-.054-.05*max(0,-y),
      1-.36*gauss((y-.81)*4)-.21*gauss((y+1)*4)]
  },true,56,40)
  cushion(torso,'bib',white,(x,y,z)=>{
    const h=1.265+1.067*soft(y,.94)
    const w=(.875-.129*y)*x
    const rise=.486+.522*z-.043*y
    const underBow=gauss((h-2.046)*8)*gauss(w*2.15)
    const underChin=gauss((h-2.32)*4.3)
    const rim=pow(abs(x),6)
    const bottom=gauss((y+1)*4.3)
    return [w,h,rise,1-.19*bottom-.17*rim-.27*underBow-.32*underChin,
      .13+.64*underBow+.55*bottom]
  },true,60,44)
  cushion(torso,'tail',down,(x,y,z)=>[
    .4*x,.65+.24*y-.20*z,-.83+.41*z,.78+.15*y
  ],true,22,16)

  const limbs=[]
  for(const s of [-1,1]) {
    const suffix=s<0?'L':'R'
    const shoulder=group(torso,'shoulder'+suffix,s*.823,1.75,.152)
    // The leading edge is bowed, the tips turn toward the audience.
    cushion(shoulder,'flipper'+suffix,flight,(x,y,z)=>{
      const t=.5-.5*y
      const arc=sin(t*PI)
      const sweep=s*(.342*t+.103*arc)
      const breadth=.256+.055*y
      return [sweep+breadth*x,-.407+.623*y+s*.092*x,
        .203*t+.061*arc+(.196+.021*y)*z,
        1-.22*t*t-.19*gauss((t-.05)*8)]
    },true,40,30)

    const wrist=group(shoulder,'wrist'+suffix,s*.239,-.439,.144)
    const feathers=[]
    // Shorter outermost feather and longer centre feather make a scalloped tip.
    for(let i=-1;i<=1;i++) {
      const feather=group(wrist,'primary'+suffix+i,s*i*.1,.009*i,.016-.018*i*i)
      const length=.662-.068*i*i-.036*i
      cushion(feather,'plume'+suffix+i,tips,(x,y,z)=>{
        const t=.5-.5*y
        return [s*(.122*t+.031*sin(PI*t))+.115*x*(1+.17*y),
          .068-length*t+s*x*.014,
          .09*t+.06*sin(PI*t)+(.115+.021*y)*z,
          .8+.16*z-.07*i*i]
      },true,22,15)
      feathers.push(feather)
    }

    // Splayed feet. The toe web is one closed mesh, with two sculpted
    // grooves that deepen towards the front but stop below the instep.
    const ankle=group(body,'ankle'+suffix,s*.48,.147,.167)
    cushion(ankle,'foot'+suffix,gold,(x,y,z)=>{
      const u=soft(x,.84)
      const v=soft(z,.81)
      const forward=clamp((v+.08)*1.15)
      const split=gauss((abs(u)-.31)*10.6)*forward*forward
      const web=gauss((abs(u)-.61)*5.4)*forward
      const h=y>=0?.206*soft(y,.84)*(1-.19*forward)-.061*split:
        -.147*(1-pow(1+y,2.8))
      return [u*(.407+.04*v),h,
        .165+.522*v+.052*web-.088*split,
        1-.53*split-.18*max(0,-y)-.22*gauss((v+.43)*2)*max(0,y),.56*forward]
    },false,60,26)
    cushion(ankle,'instep'+suffix,gold,(x,y,z)=>[
      .223*x,.106+.151*y,.051+.251*z,.72+.15*z
    ],false,24,16)
    limbs.push({s,shoulder,wrist,feathers,ankle})
  }

  // Periodic twill relief, generated locally. Mipmaps keep the minute
  // details quiet when the host sits in the corner of the TV.
  const size=128
  const data=new Uint8Array(size*size*4)
  for(let v=0;v<size;v++)for(let u=0;u<size;u++) {
    const k=(v*size+u)*4
    const a=PI*u/4,b=PI*v/4, twill=sin((a-b)*.5)
    const relief=.48+.18*cos(a)+.18*cos(b)+.12*twill
    const channel=Math.round(255*relief)
    data[k]=data[k+1]=data[k+2]=channel
    data[k+3]=255
  }
  const weave=new THREE.DataTexture(data,size,size,THREE.RGBAFormat)
  weave.wrapS=weave.wrapT=THREE.RepeatWrapping
  weave.repeat.set(6,4)
  weave.magFilter=THREE.LinearFilter
  weave.minFilter=THREE.LinearMipmapLinearFilter
  weave.generateMipmaps=true
  weave.needsUpdate=true
  function satin(color) {
    const cloth=new THREE.MeshPhysicalMaterial({
      color, roughness:.416, metalness:.016, sheen:.57,
      sheenColor:0xff6861, sheenRoughness:.54,
      bumpMap:weave, bumpScale:.0032
    })
    return cloth
  }
  const red=satin(0xe3182c), band=satin(0xf51b2c)
  const bow=group(body,'bowTie',0,2.078,.873)
  const petals=[]
  for(const s of [-1,1]) {
    const loop=group(bow,'loop'+s)
    // The fabric widens from a pinched knot to a thick rounded fold.
    // Two gathering seams sink into the surface and taper out near the hem.
    cushion(loop,'ribbon'+s,red,(x,y,z)=>{
      const t=.5+.5*soft(s*x,.62)
      const v=soft(y,.69)
      const weight=1-t*t
      const folds=(.89*gauss((v-.235+.12*t)*6.5)+gauss((v+.29+.08*t)*5.75))*weight
      const highlight=gauss((v+.035)*5)*weight
      const edge=gauss((t-.935)*27)
      const width=.023+.567*t
      const height=(.102+.245*t)*v+.011*sin(PI*t)
      const depth=(.125+.028*sin(PI*t))*soft(z,.73)-.034*t
        -.057*folds+.016*highlight+.009*edge
      return [s*width,height,depth,
        1-.34*folds-.25*gauss(t*6)-.18*max(0,-v)-.07*edge]
    },false,58,42)
    petals.push(loop)
  }
  cushion(bow,'knot',band,(x,y,z)=>{
    const v=soft(y,.58)
    return [.117*soft(x,.62)*(1+.075*v*v),.139*v,
      .043+.137*soft(z,.58)-.008*v*v,1-.23*abs(x)-.17*max(0,-v)]
  },false,34,26)

  dressPlombir(torso,bow,mat,weave)
  function pose({wingL=0,wingR=0,step=0,tilt=0,bob=0,mouth=0,beat=0,flick=0,emotion='happy'}={}) {
    const laugh=emotion==='laugh'?1:0
    const breath=bob*.011+mouth*.008
    torso.scale.set(1+breath,1-breath*.48,1+breath*.6)
    bow.rotation.set(-.095+mouth*.054+step*.039,-tilt*.068,
      -tilt*.078+step*.093+.013)
    bow.position.y=2.078-.022*bob+.013*mouth
    bow.position.z=.873+breath
    for(const limb of limbs) {
      const {s,shoulder,wrist,ankle,feathers}=limb
      const lift=max(0,step*s)
      const swing=clamp(s===1?wingR:wingL)
      const extension=sin(PI*swing)
      shoulder.rotation.set(-.17-.35*extension+.11*s*step,
        s*(.046+.1*swing),s*(2.09*swing-.112*s*step),'ZXY')
      shoulder.position.y=1.75+.06*swing+.041*beat
      wrist.rotation.set(-.27*extension-.18*beat,
        s*(.095*swing-.053*mouth),s*(.14*swing+.078*step*s+.35*swing*flick))
      for(let i=0;i<3;i++) {
        feathers[i].rotation.z=s*(i-1)*(.063+.109*swing+.03*extension)
      }
      ankle.position.set(s*(.48+.057*lift),.147+.224*lift,.167+.17*s*step)
      ankle.rotation.set(-.186*lift,s*(.192+.104*lift),s*.095*lift,'YXZ')
      petals[s===1?1:0].rotation.z=s*(.013+.054*mouth+.014*laugh-.035*bob)
    }
  }
  pose()
  return pose
}

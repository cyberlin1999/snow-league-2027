// Pocket watch for the final. Every moving element belongs to "hand".
// Local units: the case has radius 1, the central 0.55 is reserved for HTML.
function makeMidnight(THREE) {
  const T=THREE, group=new T.Group(), hand=new T.Group()
  group.name='Midnight · engraved pocket watch'
  hand.name='Removable seconds indicator'
  group.add(hand)
  const {PI,sin,cos}=Math, tau=2*PI
  const metal=(color,roughness,metalness=.84,glow=0x000000)=>new T.MeshStandardMaterial({
    color,metalness,roughness,emissive:glow
  })
  const gold=metal(0xffb43c,.26,.83,0x321100)
  const champagne=metal(0xffdc7a,.21,.78,0x4d2605)
  const light=metal(0xffe8a7,.27,.64,0x673608)
  const bronze=metal(0x9a4a10,.36,.76,0x1d0900)
  const inset=metal(0x301807,.50,.46)
  const lapis=metal(0x0d284b,.26,.47,0x021023)
  const ruby=metal(0xf81427,.19,.32,0x850308)
  const diamond=metal(0x71e4ff,.18,.31,0x12648a)
  const sphere=new T.SphereGeometry(1,10,7)
  const box=new T.BoxGeometry()
  const faceted=new T.OctahedronGeometry(1,0)

  // Group repeated pieces into instanced draws, including all numeral strokes.
  const batches=[]
  const dummy=new T.Object3D()
  function part(geometry,material,x,y,z,sx=1,sy=1,sz=1,a=0,parent=group) {
    let batch=batches.find(b=>b.geometry===geometry&&b.material===material&&b.parent===parent)
    if(!batch)batches.push(batch={geometry,material,parent,transforms:[]})
    dummy.position.set(x,y,z)
    dummy.scale.set(sx,sy,sz)
    dummy.rotation.set(0,0,a)
    dummy.updateMatrix()
    batch.transforms.push(dummy.matrix.clone())
  }
  // Local y of each radial ornament points towards the edge of the watch.
  function mark(geo,m,a,r,z,w,h,d,offset=0,turn=0) {
    part(geo,m,r*sin(a)+offset*cos(a),r*cos(a)-offset*sin(a),z,w,h,d,turn-a)
  }
  function turned(m,profile,name) {
    const geom=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),160)
    geom.rotateX(PI/2)
    const item=new T.Mesh(geom,m)
    item.name=name
    group.add(item)
  }
  function ring(m,r,t,z) {
    const mesh=new T.Mesh(new T.TorusGeometry(r,t,10,144),m)
    mesh.position.z=z
    group.add(mesh)
  }

  // Rounded turned case, recessed blackened channels, stepped crystal surround.
  turned(gold,[[0,-.14],[.84,-.14],[.91,-.132],[.97,-.097],[.994,-.046],
    [.999,.008],[.986,.059],[.96,.095],[.93,.108],[.816,.11],[.791,.084],[.778,.031]],'Gilt case')
  ring(bronze,.99,.009,-.037)
  ring(champagne,.991,.008,.023)
  ring(inset,.967,.011,.089)
  ring(gold,.962,.017,.097)
  ring(champagne,.946,.007,.118)
  turned(lapis,[[.942,.107],[.93,.118],[.847,.118],[.837,.109]],'Champlevé enamel')
  ring(bronze,.846,.008,.118)
  ring(champagne,.835,.013,.126)
  ring(gold,.819,.016,.114)
  ring(inset,.798,.006,.09)
  ring(light,.794,.003,.085)
  // Beaded case edge and intertwined laurel relief, interrupted by twelve jewels.
  for(let i=0;i<144;i++)mark(sphere,champagne,i*tau/144,.973,.106,.008,.009,.008)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    for(let j=1;j<=7;j++){
      const b=a+j*tau/96
      const turn=j<=4?1:-1
      for(const s of [-1,1]){
        mark(sphere,turn*s===1?gold:champagne,b,.893+s*.014,.122,.0074,.027,.008,0,s*turn*.96)
      }
    }
    mark(sphere,bronze,a,.893,.124,.041,.049,.015)
    mark(sphere,champagne,a,.893,.132,.036,.044,.013)
    mark(faceted,i%3===0?ruby:diamond,a,.893,.139,.029,.037,.025)
  }

  // A winding stem with a fluted onion crown and suspension loop, set diagonally.
  const crown=new T.Group()
  crown.rotation.z=-PI/4
  group.add(crown)
  function stem(m,y,bottom,top,h) {
    const item=new T.Mesh(new T.CylinderGeometry(top,bottom,h,32),m)
    item.position.y=y
    crown.add(item)
  }
  stem(bronze,1.019,.083,.061,.128)
  stem(champagne,1.044,.075,.078,.023)
  stem(gold,1.088,.049,.057,.098)
  stem(inset,1.121,.066,.062,.045)
  part(sphere,gold,0,1.168,0,.108,.081,.095,0,crown)
  for(let i=0;i<24;i++){
    const a=tau*i/24
    part(sphere,champagne,.097*cos(a),1.169,.086*sin(a),.012,.057,.012,0,crown)
  }
  stem(champagne,1.229,.089,.073,.027)
  const bow=new T.Mesh(new T.TorusGeometry(.157,.022,12,56),gold)
  bow.position.set(0,1.123,-.042)
  bow.scale.set(1.15,1.09,1)
  crown.add(bow)

  // Blue radial guilloché, a dark satin centre and soft raised edge.
  const face=new T.RingGeometry(0,.808,144,40)
  const pos=face.getAttribute('position'),rgb=[]
  const deep=new T.Color(0x04102b), edge=new T.Color(0x113e71)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),r=Math.hypot(x,y),a=Math.atan2(y,x)
    const f=Math.max(0,1-Math.abs(r-.59)*4)
    const luminosity=.76+.16*y+.09*sin(36*a+r*13)*Math.min(1,r*3)
    const col=deep.clone().lerp(edge,f*.75).multiplyScalar(luminosity)
    rgb.push(col.r,col.g,col.b)
    pos.setZ(i,.056+.013*r*r)
  }
  face.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  face.computeVertexNormals()
  const dial=new T.Mesh(face,new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.15,emissive:0x010922}))
  group.add(dial)
  ring(lapis,.545,.003,.062)
  ring(bronze,.569,.004,.067)
  ring(gold,.575,.0027,.07)
  ring(bronze,.719,.003,.07)
  ring(champagne,.724,.0024,.069)
  // Matching astronomical inlays above and below the score. They belong to
  // the fixed dial, never to the disappearing seconds hand.
  for(const base of [0,PI]){
    for(let i=-9;i<=9;i++){
      const angle=base+i*.083
      if(i%3===0){
        const s=i===0?1.45:1
        mark(faceted,champagne,angle,.463,.084,.012*s,.036*s,.009)
        mark(faceted,light,angle,.463,.086,.025*s,.009*s,.009)
      }else mark(sphere,diamond,angle,.463,.078,.0055,.0055,.0055)
    }
  }
  // A convex crystal with broad, quiet reflections of the studio windows.
  // A single transparent mesh avoids a transmission pass on the handheld.
  const dome=new T.RingGeometry(0,.799,112,40),verts=dome.attributes.position
  const reflections=[]
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),y=verts.getY(i),r=Math.hypot(x,y)/.799
    const u=.89*y-.46*x
    const soft=(a,w)=>Math.exp(-((u-a)**2)/(w*w))
    const edge=r**17
    const light=.105*soft(.56,.17)+.098*soft(.718,.022)+.067*soft(-.68,.1)+.17*edge
    verts.setZ(i,.282-.065*r*r)
    reflections.push(.53,.83,1,light)
  }
  dome.setAttribute('color',new T.Float32BufferAttribute(reflections,4))
  const cover=new T.Mesh(dome,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,toneMapped:false
  }))
  cover.name='Domed sapphire crystal'
  group.add(cover)
  for(let i=0;i<60;i++) {
    const a=tau*i/60, fifth=i%5===0
    mark(box,fifth?light:champagne,a,fifth?.758:.766,.078,fifth?.013:.005,fifth?.045:.025,.013)
    if(fifth)mark(faceted,champagne,a,.751,.09,.013,.022,.009)
    else mark(sphere,light,a,.741,.076,.003,.003,.003)
  }

  // Raised serif Roman numerals. The lower half is turned towards the viewer.
  const labels=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  const widths={I:.034,V:.072,X:.075}
  for(let i=0;i<12;i++){
    const a=tau*i/12, flip=i>3&&i<9, dir=flip?-1:1
    const glyphs=[...labels[i]]
    let pen=-glyphs.reduce((v,c)=>v+widths[c],0)*.5
    const stroke=(px,py,w,h,turn=0)=>{
      mark(box,light,a,.646+dir*py,.078,w,h,.015,dir*px,turn)
    }
    for(const c of glyphs){
      const cx=pen+widths[c]/2
      if(c==='I'){
        stroke(cx,0,.014,.084)
        for(const s of [-1,1])stroke(cx,s*.042,.029,.008)
      }else{
        for(const s of [-1,1]){
          stroke(cx+(c==='V'?s*.014:0),0,s===1?.009:.014,c==='V'?.087:.095,-s*(c==='V'?.329:.509))
          stroke(cx+s*.023,.042,.024,.008)
          if(c==='X')stroke(cx+s*.023,-.042,.024,.008)
        }
      }
      pen+=widths[c]
    }
  }

  // Jewel-tipped seconds pointer. Its entire sweep stays outside the text area.
  function lozenge(material,width,tip,end,z) {
    const outline=new T.Shape()
    outline.moveTo(0,tip)
    outline.lineTo(width,end-.041)
    outline.lineTo(0,end)
    outline.lineTo(-width,end-.041)
    outline.closePath()
    const geo=new T.ExtrudeGeometry(outline,{depth:.008,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2})
    const item=new T.Mesh(geo,material)
    item.position.z=z
    hand.add(item)
  }
  lozenge(champagne,.051,.565,.814,.143)
  lozenge(ruby,.036,.594,.802,.157)
  part(sphere,light,0,.761,.177,.022,.022,.012,0,hand)
  part(faceted,ruby,0,.761,.189,.015,.015,.01,0,hand)
  for(const {geometry,material,parent,transforms} of batches){
    const mesh=new T.InstancedMesh(geometry,material,transforms.length)
    transforms.forEach((m,i)=>mesh.setMatrixAt(i,m))
    parent.add(mesh)
  }
  function update(secondsLeft) {
    hand.visible=Number.isFinite(secondsLeft)
    if(hand.visible)hand.rotation.z=tau*secondsLeft/60
  }
  update(null)
  return {group,update}
}

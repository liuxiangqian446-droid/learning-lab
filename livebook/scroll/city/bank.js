'use strict'
function buildShore(ctx){
  const steps=buildShore.prepare(ctx)
  let state
  do{state=steps.next()}while(!state.done)
  return state.value
}
buildShore.prepare=function* prepare(ctx){
 const {T,scene,random:r,addSolid,bake,uniforms}=ctx
 const v=(...a)=>new T.Vector3(...a),R=(a,b)=>a+(b-a)*r(),pick=a=>a[Math.floor(r()*a.length)]
 const PI=Math.PI,{sin,cos}=Math
 const mass=new T.Group(),unit=new T.BoxGeometry(),palette=new Map()
 function paint(c){if(!palette.has(c))palette.set(c,new T.MeshLambertMaterial({color:c}));return palette.get(c)}
 function box(x,y,z,w,h,d,c,group=mass){
   const o=new T.Mesh(unit,typeof c==='object'?c:paint(c))
   o.position.set(x,y,z);o.scale.set(w,h,d);group.add(o);return o
 }
 function stroke(a,b,r1,r2,tint,group=mass,n=6){
   const line=b.clone().sub(a)
   const m=new T.Mesh(new T.CylinderGeometry(r2,r1,line.length(),n,1),paint(tint))
   m.position.addVectors(a,b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(v(0,1,0),line.normalize())
   group.add(m);return m
 }
 function* ground(){
   const cloth=document.createElement('canvas');cloth.width=cloth.height=1024
   const g=cloth.getContext('2d')
   g.fillStyle='#8a7863';g.fillRect(0,0,1024,1024)
   for(let j=0;j<20;j++){
     let y=j*51.2,x=R(-125,-20)
     while(x<1024){
       let w=R(72,146)
       g.fillStyle=pick(['#c4ac8b','#d2b995','#c0a687','#bda283','#bca78e','#d1b897'])
       g.beginPath();g.roundRect(x+1,y+1,w-2,49,R(2,6));g.fill()
       g.strokeStyle='#f7e5bc95';g.lineWidth=1.6;g.beginPath();g.moveTo(x+5,y+2);g.lineTo(x+w-6,y+2);g.stroke()
       for(let k=0;k<20;k++){
          g.fillStyle=pick(['#7e735723','#f1d99c50'])
          g.fillRect(x+R(0,w*.84),y+R(2,47),R(1,21),R(.5,2.3))
       }
       x+=w
     }
   }
   yield 'paving'
   const im=g.getImageData(0,0,1024,1024)
   for(let k=0;k<im.data.length;k+=4){
     if(k%524288===0)yield 'stone'
     const a=R(-13,13)
     for(let j=0;j<3;j++)im.data[k+j]+=a
   }
   g.putImageData(im,0,0)
   const mat=new T.CanvasTexture(cloth)
   mat.colorSpace=T.SRGBColorSpace;mat.anisotropy=5;mat.wrapS=mat.wrapT=T.RepeatWrapping;mat.repeat.set(1,32)
   return new T.MeshLambertMaterial({map:mat})
 }
 const city=ctx.land&&window.ShanPortscape?.(ctx)
 const settlement=city?.next?yield* city:city
 const stone=yield* ground()
 const run=settlement?65:130
 if(settlement)stone.map.repeat.y=16
 for(const side of [-1,1]){
   if(!settlement)box(59.75*side,.25,0,102.5,1.74,260,0xb49d7b)
   box(12.6*side,1.13,0,8.2,.04,run*2,stone)
   for(let j=-71;j<72;j++){
     const z=j*1.15
     if(settlement&&Math.abs(z)>64)continue
     for(let k=0;k<3;k++)box(side*8.46,.07+k*.41,z+(k%2?.5:0),.32,.392,1.135,pick(k===2?[0xb4a182,0xc6ac8a,0xc4aa88]:[0x6e7064,0x8a8271,0x8c8273]))
     if(j%3===0&&Math.abs(z)>3.8){
       box(side*8.62,1.52,z,.17,.91,.17,0x624432)
       box(side*8.62,1.91,z,.206,.156,.206,0xbf8350)
       if(Math.abs(z+3.45)>3.8){
         box(side*8.62,1.8,z+1.73,.10,.12,3.45,0x885738)
         box(side*8.62,1.45,z+1.73,.07,.07,3.45,0x855432)
       }
     }
   }
   if(settlement)continue
   for(let j=0;j<25;j++){
     const x=side*R(40,100)
     for(let i=0;i<14;i++){
       const z=R(-114,110),h=R(3.4,8.4),a=R(4,9),d=R(6,13)
       box(x,h*.5,z,a,h,d,pick([0xe0c683,0x936646,0xc19a72,0xbe9778]))
       const roof=pick([0x3d5050,0x354545,0x253d40,0x5b5549])
       for(const s of [-1,1])
         box(x+s*a*.26,h+.61,z,.69*a,.28,d+.97,roof).rotation.z=-s*.46
       box(x,h+.6+a*.16,z,.32,.41,d+1.32,roof)
     }
   }
 }
 if(!settlement){
  // City wall, watchtowers and a receding pagoda roofline
  for(const k of [-1,1]){
    const z=96*k
    for(const side of [-1,1])box(side*57,4,z,96,8,5,0x947e66)
    box(0,9.05,z,29,4.5,6.7,0x8e8068)
    for(let j=-66;j<=66;j+=2)box(j,Math.abs(j)<15?11.7:8.56,z-2.53*k,1.2,1.28,.72,0x968675)
    for(let i=0;i<3;i++){
      let h=11+i*3
      box(0,h+.97,z,18-i*4,2.5,6,0x8f4c34)
      for(let j=-4;j<=4;j++)box(j*1.56,h+.83,z-3.1*k,.95,1.4,.09,0x251e19)
      for(const s of [-1,1])
        box(0,h+2.15,z+s*2.44,22-i*4,.51,5.9,0x375958).rotation.x=s*.37
      box(0,h+3.22,z,23-i*4,.4,.5,0x425552)
    }
  }
  for(const [x,z] of [[-30,-51],[28,54],[-48,25]]){
    for(let j=0;j<7;j++){
       let height=1.12+j*3.3,radius=4.3-j*.32
       const hut=new T.Mesh(new T.CylinderGeometry(radius*.9,radius,3.5,8),paint(0x965336))
       hut.position.set(x,height+1.75,z);mass.add(hut)
       const roof=new T.Mesh(new T.CylinderGeometry(radius*.56,radius*1.36,1.76,8),paint(0x274549))
       roof.position.set(x,height+3.32,z);mass.add(roof)
       for(let j=0;j<8;j++){
         const a=(j+.5)*PI*.25
         box(x+sin(a)*radius*.901,height+1.47,z+cos(a)*radius*.901,radius*.45,1.8,.1,0xffbd59).rotation.y=a
       }
    }
    stroke(v(x,23.5,z),v(x,29,z),1.58,.04,0x916c45,mass,8)
  }
 }
 // Every hanging shoot is a curved ribbon of individually pitched leaf pairs.
 const foliage=[],colours=[],wind=[],indexes=[],shoots=[],willowTips=[]
 function leaf(a,b,w,c,k){
    const i=foliage.length/3,mid=a.clone().lerp(b,.43)
    const axis=b.clone().sub(a).cross(v(.48,0,1)).normalize().multiplyScalar(w)
    const u=mid.clone().add(axis),d=mid.clone().sub(axis)
    for(const p of [a,u,b,d]){foliage.push(p.x,p.y,p.z);colours.push(c.r,c.g,c.b);wind.push(k)}
    indexes.push(i,i+1,i+2,i,i+2,i+3)
 }
 const willow=(x,z,scale)=>{
    const sign=Math.sign(x),P=(a,b,c)=>v(x+a*scale,b*scale+1.15,z+c*scale)
    const bark=0x544338
    if(settlement)willowTips.push([x,1.15+1.78*scale,z,scale])
    addSolid(x-.33,x+.33,z-.38,z+.38)
    stroke(P(0,-.06,0),P(-sign*.25,1.69,.03),.33*scale,.207*scale,bark)
    stroke(P(-sign*.25,1.69,.03),P(0,3.21,.25),.215*scale,.156*scale,bark)
    for(let m=0;m<9;m++){
      let a=m*.698+R(-.2,.2),l=R(1.48,3.1),h=R(3.15,5.45)
      const joint=P(cos(a)*l*.55,h+.53,sin(a)*l*.55),tip=P(cos(a)*l,h,sin(a)*l)
      // Keep a record of the real branch tips. At long range a cluster
      // of hanging shoots is a single brush mark in the city relief.
      if(settlement)willowTips.push([tip.x,tip.y,tip.z,scale,a,x,z])
      stroke(P(0,3.14,.25),joint,.126*scale,.066*scale,bark)
      stroke(joint,tip,.068*scale,.02*scale,bark)
      const count=Math.abs(z)<32?21:9
      for(let i=0;i<count;i++){
        const start=joint.clone().lerp(tip,r()*1.09)
        start.x+=R(-.63,.63)*scale;start.z+=R(-.64,.64)*scale;start.y+=R(-.36,.48)*scale
        const height=Math.max(.72,Math.min(R(.86,3.06)*scale,start.y-(Math.abs(start.x)>9.9?3.7:1.96)))
        const tint=new T.Color(pick(ctx.era===3?[0xc34725,0xdd7631,0xac401f,0xe69b32]:[0x738437,0x9a9d41,0x779148,0x4d6936,0xa4aa49]))
        const steps=count===9?7:15
        let prev=start
        for(let k=1;k<=steps;k++){
          const f=k/steps,dx=f*.6*scale
          const p=v(start.x+cos(a)*dx+.052*sin(f*6),start.y-height*f,start.z+sin(a)*dx)
          const dir=k%2===0?-1:1
          const tail=v(p.x+dir*.094*scale,p.y-.145*scale,p.z+cos(k*1.9)*.113*scale)
          const shade=tint.clone().multiplyScalar(R(.58,1.55))
          shoots.push(prev.x,prev.y,prev.z,p.x,p.y,p.z)
          leaf(prev,tail,scale*(steps===7?.069:.033),shade,.32+f)
          prev=p
        }
      }
    }
 }
 for(const [x,z,scale] of [[9.16,14.4,1.07],[9.13,32,1.25],[9.11,-12,1],[9.15,-36,1.25],[-9.14,7.3,1.1],[-9.12,-22,1.3],[-9.15,26,1.2],[-9.24,44,1.18],[9.16,53,1.3],[-9.1,-45,1.1]]){
   yield 'willow'
   willow(x,z,scale)
 }
 for(let i=0;i<2400;i++){
    const x=(r()<.5?-1:1)*R(8.8,14.15),z=R(-56,52)
    const a=v(x,1.166,z),t=new T.Color(pick([0x9b6a2f,0xcb7338,0x978748,0xc09d5c]))
    leaf(a,v(x+R(-.133,.13),1.16,z+R(-.12,.165)),R(.013,.033),t,0)
 }
 yield 'twigs'
 const twig=new T.BufferGeometry()
 twig.setAttribute("position",new T.Float32BufferAttribute(shoots,3))
 const twigMat=new T.LineBasicMaterial({color:0x6c8035,transparent:true,opacity:.24})
 scene.add(new T.LineSegments(twig,twigMat))
 const leaves=new T.BufferGeometry()
 for(const [name,values,k] of [['position',foliage,3],['color',colours,3],['wind',wind,1]])leaves.setAttribute(name,new T.Float32BufferAttribute(values,k))
 leaves.setIndex(indexes);leaves.computeVertexNormals()
 const green=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 green.onBeforeCompile=s=>{
   s.uniforms.moment=uniforms.clock
   s.vertexShader='uniform float moment;attribute float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    transformed.x+=wind*.083*sin(moment*1.52+position.z+position.y*.62);
    transformed.z+=wind*.092*cos(moment*1.25+position.x*.75+position.y*.4);`)
 }
 const plant=new T.Mesh(leaves,green)
 if(settlement)plant.userData.willowTips=willowTips
 plant.castShadow=plant.receiveShadow=true;scene.add(plant)
 yield 'banks'
 if(ctx.progressive)yield* bake(mass)
 else bake(mass)
 const birds=new T.BufferGeometry(),flock=new T.LineSegments(birds,new T.LineBasicMaterial({color:0x363134}))
 const lines=new Float32Array(6*6*27)
 birds.setAttribute('position',new T.BufferAttribute(lines,3));flock.frustumCulled=false;scene.add(flock)
 return {floor:settlement?.floor,update(t){
   settlement?.update(t)
   let j=0
   for(let i=0;i<27;i++){
      let a=i*13.72,x=(i%3-1)*15+31*sin(t*.079+i*.16),y=15+sin(a*6)*2.5+3*cos(t*.17+i*5),z=-12-((i*13+t*1.85)%66),lift=sin(t*5.4+i)*.41
      for(const sign of [-1,1]){
        let p=[x,y,z]
        for(let k=1;k<=3;k++){
           let q=[x+sign*k*.224,y+Math.sin(k/3*PI)*.122+lift*k/3,z+.05*k]
           lines.set([...p,...q],j);j+=6;p=q
        }
      }
   }
   birds.attributes.position.needsUpdate=true
 }}
}

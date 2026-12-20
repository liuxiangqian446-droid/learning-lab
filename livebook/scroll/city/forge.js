'use strict'
window.forgeCity = function(T,canvas,era){
 const scene=new T.Scene(), seed=12381
 const camera=new T.PerspectiveCamera(53,1,.085,430)
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const mobile=matchMedia('(pointer:coarse)').matches
 const low=/swiftshader|llvmpipe/i.test((gl=>gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER))(renderer.getContext()))
 const {sin,cos,min,max,PI}=Math, vec=(...a)=>new T.Vector3(...a)
 const lights=[],solids=[],tone=era===3
 let s=seed
 function random(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
 function glow(x,y,z,size=2,color=0xffc26b,opacity=.6){lights.push([x,y,z,size,color,opacity])}
 function addSolid(...a){solids.push(a)}
 function deck(x){return 1.15+4*max(0,1-(x/12.5)**2)}
 // Batch repeated architectural details by their *surface*, preserving the
 // original transform of the parent. A single beam costs no draw call.
 function bake(group){
   const bins=new Map()
   group.updateWorldMatrix(true,true)
   const inverse=group.matrixWorld.clone().invert()
   const m=new T.Matrix4(),nm=new T.Matrix3(),pos=vec(),normal=vec()
   group.traverse(o=>{
     if(!o.isMesh)return
     const g=o.geometry,a=g.attributes,mat=Array.isArray(o.material)?o.material[0]:o.material
     if(!a.normal)g.computeVertexNormals()
     const unlit=mat.isMeshBasicMaterial||mat.emissive?.getHex()>0
     const key=[!!unlit,mat.map?.uuid||'',mat.transparent?mat.opacity:1,mat.alphaTest||0].join(':')
     if(!bins.has(key))bins.set(key,{mat,unlit,p:[],n:[],c:[],uv:[],idx:[]})
     const b=bins.get(key),k=b.p.length/3
     m.multiplyMatrices(inverse,o.matrixWorld);nm.getNormalMatrix(m)
     const col=mat.color||new T.Color(1,1,1),em=mat.emissive,lit=mat.emissiveIntensity||1
     const r=col.r+(em?em.r*lit:0),v=col.g+(em?em.g*lit:0),l=col.b+(em?em.b*lit:0)
     for(let i=0;i<a.position.count;i++){
       pos.fromBufferAttribute(a.position,i).applyMatrix4(m)
       normal.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm)
       b.p.push(pos.x,pos.y,pos.z);b.n.push(normal.x,normal.y,normal.z)
       const C=a.color
       if(C)b.c.push(C.getX(i)*r,C.getY(i)*v,C.getZ(i)*l)
       else b.c.push(r,v,l)
       if(mat.map)b.uv.push(a.uv?.getX(i)||0,a.uv?.getY(i)||0)
     }
     if(g.index)for(const i of g.index.array)b.idx.push(k+i)
     else for(let j=0;j<a.position.count;j++)b.idx.push(k+j)
   })
   group.clear()
   for(const {mat,unlit,p,n,c,uv,idx} of bins.values()){
     const g=new T.BufferGeometry()
     for(const [k,arr,len] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]])
       if(arr.length)g.setAttribute(k,new T.Float32BufferAttribute(arr,len))
     g.setIndex(idx)
     const material=new (unlit?T.MeshBasicMaterial:T.MeshLambertMaterial)({vertexColors:true,side:T.DoubleSide,map:mat.map||null,opacity:mat.opacity,transparent:mat.transparent,alphaTest:mat.alphaTest||0})
     const mesh=new T.Mesh(g,material)
     mesh.castShadow=!unlit&&!mat.transparent;mesh.receiveShadow=!unlit
     group.add(mesh)
   }
   scene.add(group)
   return group
 }
 const hemi=new T.HemisphereLight(0xfff2da,0xab8776,1.58)
 const sun=new T.DirectionalLight(0xffdaa4,3.12)
 sun.position.set(-39,39,-77)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1024:mobile?1536:2048)
 const sc=sun.shadow.camera
 Object.assign(sc,{left:-38,right:38,top:34,bottom:-34,near:24,far:178});sc.updateProjectionMatrix()
 sun.shadow.bias=-.00024;sun.shadow.normalBias=.036;sun.shadow.radius=2.2
 const rim=new T.DirectionalLight(0xc0dfef,.47);rim.position.set(48,30,20)
 scene.add(sun,hemi,rim)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.type=low?T.BasicShadowMap:T.PCFShadowMap
 scene.fog=new T.FogExp2(0xffdba2,.014)
 const uniforms={clock:{value:0},twilight:{value:tone?1:0},boatZ:{value:22},speed:{value:.5},tap:{value:vec(0,0,-8)},sunDir:{value:vec(-.29,.145,-1).normalize()}}
 const ctx={T,scene,camera,renderer,era,seed,random,bake,addSolid,glow,deck,solids,uniforms,mobile,low}
 const sky=buildSky(ctx),sea=buildWater(ctx)
 const shore=buildShore(ctx),buildings=window.buildHouses?.(ctx)
 const people=window.buildLives?.(ctx),river=window.buildRiver?.(ctx)
 const bits=window.buildDetails?.(ctx)
 Object.assign(ctx,{river,people})
 const post=cityFilm(ctx)
 let dark=tone?1:0,night=dark,frame=0,prevShadow=-1
 let high=1
 const daylight=[hemi,sun,rim,scene.fog]
 const colors=[['#ffeccc','#a5c2ff'],['#ffdaa3','#9bbdff'],['#b6ddff','#e3ae7b'],['#f5bd85','#365274']].map(a=>a.map(c=>new T.Color(c)))
 function timeOfDay(v){
   night=v;uniforms.twilight.value=v
   daylight.forEach((l,i)=>l.color.lerpColors(...colors[i],v))
   hemi.intensity=1.33-.85*v;sun.intensity=3.55-2.66*v;rim.intensity=.48-.27*v
   hemi.groundColor.lerpColors(new T.Color(0xbd8663),new T.Color(0xa86660),v)
   scene.fog.density=.0105+.002*v
 }
 timeOfDay(night)
 const halo=cityLanterns(ctx,lights)
 function resize(){
   let w=canvas.clientWidth,h=canvas.clientHeight
   const px=min(devicePixelRatio,1.65,Math.sqrt((low?680000:mobile?1510000:2480000)/(w*h)))*high
   camera.aspect=w/h;camera.updateProjectionMatrix()
   w=Math.ceil(w*px);h=Math.ceil(h*px)
   renderer.setSize(w,h,false);post.resize(w,h);sea.resize(w,h)
 }
 resize()
 function draw(t,delta,story,force=false){
   frame++
   if(Math.abs(dark-night)>.0001)timeOfDay(night+(dark-night)*(1-Math.exp(-delta*1.85)))
   uniforms.speed.value=story.launch?Math.min(1,Math.abs(story.speed||0)*.8):.22;uniforms.clock.value=t;uniforms.boatZ.value=story.boatZ
   for(const o of [sky,shore,buildings,people,river,bits])o?.update?.(t,delta,camera,story)
   camera.updateMatrixWorld();sky.mesh.position.copy(camera.position)
   halo.update(t,night)
   if(force||prevShadow<0||t-prevShadow>(low?.8:mobile?.18:.072)){
     renderer.shadowMap.needsUpdate=true
     prevShadow=t
   }
   if(force||(low?frame%5===1:!mobile||frame%2===1||story.moving))sea.reflect()
   post.show()
 }
 return Object.assign(ctx,{draw,resize,getDark:()=>night,toggle:()=>dark=1-dark,setDark:v=>{dark=v;timeOfDay(v)},detail:k=>{high=k;resize()}})
}
function cityLanterns({T,scene},lights){
 const texture=document.createElement('canvas')
 texture.width=texture.height=96
 const g=texture.getContext('2d'),grad=g.createRadialGradient(48,48,0,48,48,48)
 for(let [a,c]of [[0,1],[.09,.66],[.21,.29],[.5,.07],[1,0]])grad.addColorStop(a,'rgba(255,255,255,'+c+')')
 g.fillStyle=grad;g.fillRect(0,0,96,96)
 const tex=new T.CanvasTexture(texture)
 const batch=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,blending:T.AdditiveBlending,transparent:true,depthWrite:false,vertexColors:false,side:T.DoubleSide}),Math.max(1,lights.length))
 batch.count=lights.length
 const obj=new T.Object3D(),color=new T.Color()
 for(const [i,[x,y,z,size,tint,alpha]] of lights.entries()){
   obj.position.set(x,y,z);obj.scale.setScalar(size);obj.updateMatrix()
   batch.setMatrixAt(i,obj.matrix);batch.setColorAt(i,color.set(tint).multiplyScalar(alpha*2))
 }
 batch.material.onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
    vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz,1.);
    mvPosition.xy += position.xy*instanceMatrix[0].x;
    mvPosition.z+=.13;
    gl_Position=projectionMatrix*mvPosition;`)
 batch.renderOrder=4;scene.add(batch)
 return {update(t,n){batch.material.opacity=(.48+.75*n)*(.95+.05*Math.sin(t*3))}}
}

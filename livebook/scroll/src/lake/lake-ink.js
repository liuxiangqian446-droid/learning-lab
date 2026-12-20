'use strict'
// Winter on the lake. World units are metres. The receding banks are drawn
// with dry strokes once per visit, then wrapped round the actual camera space.
window.winterLake=function(T,scene,renderer){
 const v=(...a)=>new T.Vector3(...a), pi=Math.PI
 let seed=173
 const rand=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 const canvas=document.createElement('canvas')
 canvas.width=6144;canvas.height=680
 const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 function mountain(level){
   const offsets=Array.from({length:10},()=>[4+Math.ceil(rand()*4),rand()*6])
   const shade=['#bbcbd6','#91a9bc','#68869f','#42647c'][level]
   const top=[]
   for(let i=0;i<W;i++){
     const a=i/W*2*pi
     let height=0
     offsets.forEach(([factor,p],j)=>height+=Math.sin(Math.round(factor*1.95**j)*a+p)*.51**(j*.91))
     const peak=(3.2+height+Math.cos(11*a)*.4)*[40,31,24,15][level]
     top.push(Math.floor(H-peak*(.75+.25*Math.sin(a*7+level))))
   }
   const fill=ctx.createLinearGradient(0,H-210,0,H)
   fill.addColorStop(0,shade);fill.addColorStop(.6,shade);fill.addColorStop(1,'#cbd9dd')
   ctx.fillStyle=fill
   ctx.beginPath();ctx.moveTo(0,H)
   top.forEach((y,x)=>ctx.lineTo(x,y));ctx.lineTo(W,H);ctx.fill()
   ctx.save();ctx.clip()
   for(let i=0;i<18000;i++){
     const x=rand()*W|0,y=top[x]+rand()**1.8*130,k=3+rand()*31
     ctx.globalAlpha=.025+rand()*.084
     ctx.strokeStyle=rand()<.55?'#274054':'#f2f6f0'
     ctx.lineWidth=rand()*2+.7
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-k*.45,y+k*.28,x-k*(.58+rand()*.98),y+k);ctx.stroke()
   }
   ctx.restore()
   for(let i=0;i<W;i+=1+Math.round(rand()*2)){
     const h=rand()**2*[2,4,8,13][level],y=top[i]+1
     ctx.fillStyle=shade;ctx.globalAlpha=.4+rand()*.47
     ctx.beginPath();ctx.moveTo(i-h*.29,y);ctx.lineTo(i-.3,y-h);ctx.lineTo(i+h*.22,y);ctx.fill()
   }
   ctx.globalAlpha=1
 }
 for(let i=0;i<4;i++)mountain(i)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping
 const sky=new T.Mesh(new T.SphereGeometry(485,64,32),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{peaks:{value:texture},t:{value:0}},
   vertexShader:`varying vec3 ray;
     void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
   fragmentShader:`varying vec3 ray;
     uniform sampler2D peaks;
     uniform float t;
     float hash(vec2 p){return fract(sin(dot(p,vec2(15.723,96.423)))*4329.3);}
     float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
       return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
     void main(){
       vec3 d=normalize(ray);
       float u=atan(d.x,-d.z)/6.283185+.5,h=d.y;
       vec3 c=mix(vec3(.51,.65,.725),vec3(.018,.052,.115),smoothstep(.0,.42,h));
       vec2 p=vec2(4.14*d.x+t*.003,h*22.+d.z*3.75);
       float streak=noise(p)*.54+.26*noise(p*2.2)+.13*noise(p*4.2)+.07*noise(p*8.);
       vec3 light=normalize(vec3(-.495,.205,-1.));
       float r=length(d-light);
       c+=vec3(.64,.45,.235)*exp(-r*8.);
       c=mix(c,vec3(1.,.953,.766),1.-smoothstep(.028,.029,r));
       c=mix(c,vec3(.51,.649,.78),smoothstep(.435,.99,streak)*.39);
       vec4 ink=textureLod(peaks,vec2(u,max(.001,h*1.32)),0.);
       float veil=.48+smoothstep(.02,.18,h)*.53-.22*streak;
       c=mix(c,ink.rgb*vec3(.74,.86,.93),ink.a*clamp(veil,0.,1.));
       c=mix(vec3(.59,.704,.76),c,smoothstep(-.009,.031,h));
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`
 }))
 sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky)
 scene.fog=new T.FogExp2(0xc9d9df,.014)
 const sunny=new T.DirectionalLight(0xfff1dd,1.55)
 sunny.position.set(-22,32,-9);scene.add(sunny,new T.HemisphereLight(0xe5f0ff,0x97adc4,1.8))
 // Causeway, a long dark brush mark, its rail posts and bare willows.
 const bank=new T.Group();scene.add(bank)
 const wall=new T.MeshLambertMaterial({color:0x415664}),white=new T.MeshLambertMaterial({color:0xf4f6f5})
 function block(x,y,z,w,h,d,m){
   const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);bank.add(mesh);return mesh
 }
 block(0,.22,0,255,.65,3.35,wall);block(0,.6,0,255,.14,3.55,white)
 const twigs=[],light=[]
 function line(x,y,z,xx,yy,zz,col){col.push(x,y,z,xx,yy,zz)}
 const branch=(x,y,z,a,len,depth)=>{
   const xx=x+Math.cos(a)*len,yy=y+Math.sin(a)*len,zz=z+rand()-.5
   const width=depth**2*.19+.08
   for(let j=0;j<width;j++){
     const dx=j*.059
     line(x+dx,y,z,xx+dx*.7,yy,zz,twigs)
   }
   if(depth<1)return
   branch(xx,yy,zz,a+rand()*.93-.43,len*(.45+rand()*.53),depth-1)
   branch(xx,yy,zz,a+rand()*1.2-.72,len*(.55+rand()*.34),depth-1)
 }
 for(let x=-120;x<120;x+=5+rand()*9){
   for(let j=0;j<2;j++)branch(x,.56,rand(),1.2+rand()*.78,.96+rand(),5)
 }
 for(let i=-125;i<125;i+=2.6){
   line(i,.55,1.6,i,1.24,1.6,twigs);line(i,1.18,1.6,i+2.6,1.18,1.6,twigs)
   line(i,.7,1.67,i+2.6,.7,1.67,light)
 }
 for(const [points,color] of [[twigs,0x304250],[light,0xfafcff]]){
   const buf=new T.BufferGeometry();buf.setAttribute('position',new T.Float32BufferAttribute(points,3))
   bank.add(new T.LineSegments(buf,new T.LineBasicMaterial({color,transparent:true,opacity:.71})))
 }
 bank.position.set(0,0,-48);bank.rotation.y=-.093
 // Rounded profile of a single bridge, with an actual open passage.
 const arch=new T.Shape()
 arch.moveTo(-8,.65);arch.quadraticCurveTo(0,6,8,.65);arch.lineTo(4,.65);arch.bezierCurveTo(3,3.2,-3,3.2,-4,.65);arch.closePath()
 const bridge=new T.Mesh(new T.ExtrudeGeometry(arch,{depth:3.56,bevelEnabled:false}),wall);bridge.position.set(-22,0,-1.8);bank.add(bridge)
 const curve=new T.QuadraticBezierCurve3(v(-30,.65,1.78),v(-22,6,1.78),v(-14,.65,1.78))
 bank.add(new T.Mesh(new T.TubeGeometry(curve,24,.13,5),white))
 // A separate, reflected camera is used for the lake. The waves displace
 // reflection lookups; the projected silhouettes move with the observer.
 const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4()
 const reflection=new T.WebGLRenderTarget(768,512,{type:T.UnsignedByteType})
 const splashes=Array.from({length:5},()=>v(0,0,-100))
 let ripple=0,stroke=-1
 const blade=v()
 const color=new T.ShaderMaterial({
   uniforms:{mirrorMap:{value:reflection.texture},mirrorView:{value:matrix},time:{value:0},vessel:{value:v()},rings:{value:splashes},vel:{value:0}},
   vertexShader:`uniform mat4 mirrorView;varying vec4 refl;varying vec3 point;
     void main(){ vec4 w=modelMatrix*vec4(position,1.);point=w.xyz;refl=mirrorView*w;
       gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform sampler2D mirrorMap;uniform float time;uniform vec3 vessel;uniform float vel;
    uniform vec3 rings[5];
    varying vec4 refl;varying vec3 point;
    void wave(inout vec2 n,vec2 d,float f,float a,float s){
      n+=d*cos(dot(d,point.xz)*f+time*s)*a;
    }
    void main(){
      vec2 uv=refl.xy/refl.w*.5+.5;
      float l=length(cameraPosition-point);
      vec2 g=vec2(0.);
      wave(g,vec2(.11,.99),8.,.35,1.3);wave(g,vec2(-.51,.85),11.,.18,-1.65);
      wave(g,vec2(.24,-.98),19.,.16,1.7);wave(g,vec2(.75,.65),4.,.23,-.8);
      wave(g,vec2(.12,1.),32.,.11,1.9);wave(g,vec2(-.81,.36),.95,.35,1.);
      float crest=0.;
      for(int i=0;i<5;i++){
        vec2 diff=point.xz-rings[i].xy;float k=time-rings[i].z,r=length(diff);
        float a=(r-1.25*k);
        float hz=sin(a*21.)*exp(-a*a*4.-k*1.35);
        g+=diff/(.1+r)*hz*6.;crest+=max(0.,hz);
      }
      vec2 boat=point.xz-vessel.xz;
      float bow=abs(length(boat/vec2(.78,2.6))-1.);
      float wash=exp(-bow*8.)*(.37+.19*sin(bow*32.-time*4.));
      float wake=abs(abs(boat.x)-.65-.27*boat.y);
      float rill=exp(-wake*5.-max(boat.y,0.)*.24)*smoothstep(.0,2.,boat.y);
      crest+=wash+rill*.55*vel;
      vec2 disp=g*vec2(.0032,.014)*(.62+5./(5.+l));
      vec3 echo=texture2D(mirrorMap,clamp(uv+disp,.001,.999)).rgb;
      vec3 diffuse=mix(vec3(.038,.107,.169),vec3(.56,.665,.74),smoothstep(.0,75.,l));
      vec3 c=mix(diffuse,echo,.57+.18*smoothstep(5.,32.,l));
      c+=vec3(.06,.084,.096)*g.y+.56*crest;
      vec3 direction=normalize(point-cameraPosition);
      float moon=length(direction-normalize(vec3(-.495,-.205,-1.)));
      c+=vec3(1.,.75,.35)*exp(-moon*15.)*pow(max(0.,g.y),4.);
      c=mix(c,vec3(.59,.704,.76),smoothstep(65.,270.,l));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 })
 const lake=new T.Mesh(new T.PlaneGeometry(720,720),color)
 lake.rotation.x=-pi/2;scene.add(lake)
 // Snowflakes move in a camera-centred volume. Fixed world coordinates
 // preserve parallax while wrapping only the flakes outside that volume.
 const size=11500,array=[]
 for(let i=0;i<size;i++)array.push(rand(),rand(),rand())
 const buf=new T.BufferGeometry();buf.setAttribute('position',new T.Float32BufferAttribute(array,3))
 const snow=new T.Points(buf,new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{time:{value:0},ratio:{value:1}},
   vertexShader:`uniform float time,ratio; varying float strength;
     void main(){
       float drift=position.y*14.+time*.3;
       vec3 p=position*40.+vec3(sin(drift)*.65-time*.23,-time*(.52+.8*position.z),.2*cos(drift));
       vec3 pos=mod(p-cameraPosition+20.,40.)-20.;
       vec4 mv=viewMatrix*vec4(pos+cameraPosition,1.);
       gl_Position=projectionMatrix*mv;
       float z=-mv.z;
       strength=smoothstep(.38,2.,z)*(1.-smoothstep(12.,20.,z))*.82;
       gl_PointSize=clamp((9.+position.x*11.)*ratio/max(.5,z),1.,11.);}
   `,fragmentShader:`varying float strength;
     void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.97,.992,1.,strength*(1.-smoothstep(.14,.5,d)));}`
 }))
 snow.frustumCulled=false;snow.renderOrder=12;scene.add(snow)
 const pointer=new T.Raycaster(),plane=new T.Plane(v(0,1,0),0)
 return {
   tap(camera,x,y,now){
     pointer.setFromCamera({x,y},camera)
     const hit=pointer.ray.intersectPlane(plane,v())
     if(hit){splashes[ripple++%5].set(hit.x,hit.z,now)}
   },
   resize(w,h,ratio){
     const scale=Math.min(1,ratio,1024/Math.max(w,h))
     reflection.setSize(Math.ceil(w*scale),Math.ceil(h*scale))
     snow.material.uniforms.ratio.value=ratio
   },
   paint(camera,boat,time,speed){
     if(time-stroke>1.7-speed*1.31&&boat.userData.blade){
       boat.localToWorld(blade.copy(boat.userData.blade))
       splashes[ripple++%5].set(blade.x,blade.z,time)
       stroke=time
     }
     sky.material.uniforms.t.value=time
     color.uniforms.time.value=time
     color.uniforms.vessel.value.copy(boat.position);color.uniforms.vel.value=speed
     snow.material.uniforms.time.value=time
     const target=camera.getWorldDirection(v()).add(camera.position);target.y*=-1
     mirror.position.copy(camera.position);mirror.position.y*=-1
     mirror.up.set(0,-1,0)
     mirror.lookAt(target);mirror.projectionMatrix.copy(camera.projectionMatrix)
     mirror.updateMatrixWorld();matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
     lake.visible=snow.visible=false
     renderer.setRenderTarget(reflection);renderer.render(scene,mirror)
     renderer.setRenderTarget(null);lake.visible=snow.visible=true
     renderer.render(scene,camera)
   },
   dispose(){texture.dispose();reflection.dispose()}
 }
}

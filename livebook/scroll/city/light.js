'use strict'
// Linear-light sky, reflection, film curve. No panoramic images.
const cityNoise=`
float hash21(vec2 v){
 vec3 p=fract(vec3(v.xyx)*vec3(.1031,.093,.1099));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float n2(vec2 p){
 vec2 i=floor(p),d=fract(p);d=d*d*(3.-2.*d);
 return mix(mix(hash21(i),hash21(i+vec2(1,0)),d.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),d.x),d.y);
}
float clouds(vec2 p){
 float v=0.,k=.55;
 for(int i=0;i<5;i++){
   v+=n2(p)*k;
   p=mat2(1.65,1.28,-1.28,1.65)*p+1.9;k*=.48;
 }
 return v;
}`
function buildSky({T,scene,uniforms}){
 const sky=new T.Mesh(new T.SphereGeometry(292,48,28),new T.ShaderMaterial({
   uniforms,side:T.BackSide,depthWrite:false,
   vertexShader:`varying vec3 ray;void main(){
    ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position.z=gl_Position.w;}`,
   fragmentShader:`uniform float clock,twilight;uniform vec3 sunDir;varying vec3 ray;
   ${cityNoise}
   void main(){
     vec3 d=normalize(ray);
     float h=max(.0,d.y),a=dot(d,sunDir),u=max(a,0.),dist=length(sunDir-d);
     float t=pow(min(1.,h*1.81),.65);
     vec3 day=mix(vec3(1.,.507,.188),vec3(.055,.312,.46),t);
     vec3 night=mix(vec3(.097,.178,.31),vec3(.008,.018,.07),t);
     vec3 c=mix(day,night,twilight);
     vec2 p=d.xz/(h+.114)*1.68;
     p.x+=clock*.009;
     p.y*=1.9;
     float alt=clouds(vec2(p.x*.56,p.y*.79));
     float n=clouds(p*.8+alt*.55);
     float cloud=smoothstep(.405,.76,n+.1*alt)*smoothstep(.01,.28,h);
     vec3 cover=mix(vec3(.99,.69,.405),vec3(.057,.13,.22),twilight);
     c=mix(c,cover*(1.27-.59*n),cloud*.78);
     c+=vec3(.39,.148,.024)*pow(u,7.)*(1.-twilight);
     vec3 lum=mix(vec3(1.15,.63,.16),vec3(.29,.61,.94),twilight);
     c+=lum*(1.-cloud*.6)*(.008/(dist*dist+.005)+.18*exp(-dist*10.));
     c+=mix(vec3(5.,4.,1.7),vec3(1.3,1.6,1.9),twilight)*(1.-smoothstep(.034,.036,dist));
     vec2 star=d.xz/(d.y+1.27)*540.;
     c+=twilight*step(.9946,hash21(floor(star)))*smoothstep(.075,.4,h)*(1.-smoothstep(.035,.24,length(fract(star)-.5)));
     gl_FragColor=vec4(c,1.);
   }`
 }))
 sky.renderOrder=-50;sky.frustumCulled=false;scene.add(sky)
 return {mesh:sky}
}
function buildWater({T,scene,renderer,camera,uniforms,mobile,low}){
  const reflection=new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType})
  const other=new T.PerspectiveCamera(),look=new T.Vector3(),animMatrix=new T.Matrix4()
  const shader=new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{...uniforms,waterImage:{value:reflection.texture},mirror:{value:animMatrix}},
    vertexShader:`varying vec3 p;varying vec4 reflected; uniform mat4 mirror;
     void main(){
       p=(modelMatrix*vec4(position,1.)).xyz;
       reflected=mirror*vec4(p,1.);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
    fragmentShader:`uniform sampler2D waterImage;uniform float twilight,clock,boatZ,speed;uniform vec3 tap;
    uniform vec3 sunDir;varying vec4 reflected;varying vec3 p;
    ${cityNoise}
    void main(){
      vec2 s=p.xz;
      vec3 V=cameraPosition-p;
      float range=length(V);V=normalize(V);
      vec2 f=vec2(.041*clock,-clock*.32);
      vec2 q=(s-f)*vec2(1.45,6.4);
      float ripple=n2(q*.6+.39*clock)*2.-1.;
      float chop=n2(q*1.71+vec2(ripple,.57*clock))*2.-1.;
      float bend=n2(s*.82+.135*clock);
      float wave=sin(s.y*9.+clock*1.7+bend*6.+s.x*1.7)*.32+ripple*.68+chop*.36;
      float delta=s.y-boatZ;
      float wake=abs(s.x)-(.56+.32*(delta+5.));
      float nearHull=smoothstep(-6.,-3.9,delta)*(1.-smoothstep(2.,16.,delta))*exp(-2.05*abs(wake));
      float crest=sin(wake*18.+ripple*1.5+clock*2.);
      float small=1.-smoothstep(9.,66.,range);
      float radius=distance(s,tap.xy);
      float elapsed=clock-tap.z;
      float ring=sin(17.*radius-22.*elapsed)*exp(-2.3*abs(radius-1.35*elapsed))*(1.-smoothstep(0.,3.4,elapsed));
      float wav=wave*(.58+.42*small)+nearHull*crest*speed+ring*1.72;
      vec3 N=normalize(vec3((bend-.5)*.094+.039*chop+.072*nearHull,1.,wav*.113));
      vec2 uv=reflected.xy/reflected.w*.5+.5;
      uv+=vec2(N.x*.14,N.z*.23)*mix(.42,1.,small);
      vec3 refl=texture2D(waterImage,clamp(uv,.003,.997)).rgb;
      float fres=.25+pow(1.-clamp(dot(N,V),0.,1.),3.)*.65;
      vec3 water=mix(vec3(.043,.172,.154),vec3(.009,.035,.068),twilight);
      vec3 color=mix(water*(.85+.2*wave),refl*vec3(.95,.91,.82),fres);
      float shade=.42+.58*smoothstep(-2.,3.4,abs(s.y-.5));
      color*=shade*(1.-.33*smoothstep(7.7,8.55,abs(s.x)));
      vec3 H=normalize(sunDir+V);
      float shine=pow(max(0.,dot(H,N)),390.);
      float splinter=pow(max(0.,dot(H,N)),77.);
      color+=mix(vec3(1.,.54,.2),vec3(.33,.61,.92),twilight)*(shine*2.35+splinter*.23)*shade;
      float bubbles=smoothstep(.26,.85,nearHull+chop*.21+.24*crest);
      color+=vec3(.72,.75,.62)*(.07*small*smoothstep(.97,1.1,wav)+.45*bubbles*speed+abs(ring)*.33)*(1.-twilight*.67);
      color=mix(color,mix(vec3(1.,.65,.34),vec3(.05,.113,.20),twilight),smoothstep(47.,143.,range)*.9);
      gl_FragColor=vec4(color,1.);
    }`
  })
  const water=new T.Mesh(new T.PlaneGeometry(17.16,330),shader)
  water.rotation.x=-Math.PI*.5;scene.add(water)
  return {resize(w,h){let k=Math.min(.65,(low?354:mobile?590:980)/w);reflection.setSize(Math.ceil(w*k),Math.ceil(h*k))},
    reflect(){
      other.position.copy(camera.position);other.position.y*=-1
      camera.getWorldDirection(look);look.y*=-1
      other.up.set(0,1,0).applyQuaternion(camera.quaternion);other.up.y*=-1
      other.lookAt(look.add(other.position));other.updateMatrixWorld()
      other.projectionMatrix.copy(camera.projectionMatrix)
      animMatrix.multiplyMatrices(other.projectionMatrix,other.matrixWorldInverse)
      water.visible=false
      renderer.setRenderTarget(reflection);renderer.render(scene,other)
      renderer.setRenderTarget(null);water.visible=true
    }}
}
function cityFilm({T,scene,renderer,camera,uniforms,mobile,low}){
 const c=new T.WebGLRenderTarget(32,32,{type:T.HalfFloatType,samples:low||mobile?0:2,depthTexture:new T.DepthTexture(32,32,T.UnsignedIntType)})
 const pixel=new T.Vector2()
 const stage=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const filter=new T.ShaderMaterial({depthTest:false,depthWrite:false,
   uniforms:{...uniforms,pixel:{value:pixel},mainTex:{value:c.texture},zBuf:{value:c.depthTexture}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}`,
   fragmentShader:`
    varying vec2 v;
    uniform float twilight;
    uniform sampler2D mainTex,zBuf;uniform vec2 pixel;
    float dist(vec2 p){return .085/(1.-texture2D(zBuf,p).r*.9998023);}
    vec3 soft(vec3 x){return clamp(x*(1.82*x+.15)/(x*(1.64*x+.74)+.175),0.,1.);}
    void main(){
      vec3 color=texture2D(mainTex,v).rgb;
      float z=dist(v);
      float occl=0.;
      vec3 halo=vec3(0.);
      float edge=0.;
      for(int i=0;i<10;i++){
         float a=float(i)*2.4;
         vec2 dir=vec2(cos(a),sin(a))*pixel;
         float r=float(i)+1.;
         float d=z-dist(v+dir*r*min(1.94,24./z+.21));
         occl+=smoothstep(.009*z+.015,.065*z+.016,d)*(1.-smoothstep(.15*z+.3,.53*z+.3,d));
         vec3 bright=texture2D(mainTex,v+dir*r*1.6).rgb;
         halo+=min(vec3(3.),max(bright-vec3(.84),vec3(0.)));
         if(i<4)edge+=step(z*.12+.06,abs(dist(v+dir*1.08)-z));
      }
      color*=1.-occl*.052-edge*.019;
      if(twilight>.001){
        color+=twilight*vec3(.006,.012,.016)*(1.-smoothstep(7.,35.,z));
      }
      color+=halo*.021;
      vec2 wave=v-.5;
      color*=1.-.59*dot(wave,wave);
      color=soft(color*vec3(1.04,.98,.95)*mix(1.02,1.37,twilight));
      color=pow(color,vec3(.467));
      color=1.075*(color-.5)+.5;
      color+=vec3(.0,.033,.046)*(1.-smoothstep(.06,.48,color.r))*(1.-twilight);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5;
      gl_FragColor=vec4(color+grain*.017,1.);
    }`
 })
 if(low)filter.fragmentShader=filter.fragmentShader.replace('i<10;i++','i<3;i++').replace('r=float(i)+1.','r=(float(i)+1.)*2.')
 stage.add(new T.Mesh(new T.PlaneGeometry(2,2),filter))
 return {resize(w,h){pixel.set(1/w,1/h);c.setSize(w,h)},show(){
    renderer.setRenderTarget(c);renderer.render(scene,camera)
    renderer.setRenderTarget(null);renderer.render(stage,screen)
 }}
}

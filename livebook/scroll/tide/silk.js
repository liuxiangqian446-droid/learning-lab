'use strict'
// A single sheet of silk. The second plane carries moving figures and
// their translucent reflections. The tide only refracts the latter.
window.JiangSilk=function(canvas){
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,preserveDrawingBuffer:false})
 if(!gl)return null
 const vs=`#version 300 es
 out vec2 st;
 void main(){
   vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   st=vec2(p.x,1.-p.y);
   gl_Position=vec4(2.*p-1.,0.,1.);
 }`
 const fs=`#version 300 es
 precision highp float;
 uniform sampler2D mountain,actors,rnd;
 uniform vec2 size,cam;
 uniform vec4 touch[5];
 uniform float t,scale,shore,chill,lightX;
 in vec2 st;
 out vec4 frag;
 float noise(vec2 p){return textureLod(rnd,(p+.5)/256.,0.).r;}
 float square(float x){return x*x;}
 float fb(vec2 p){
   return .5*noise(p)+.275*noise(p*2.14)+.15*noise(p*4.63)+.075*noise(p*9.73);
 }
 float sat(float v){return clamp(v,0.,1.);}
 void main(){
   vec2 pos=(st-.5)*size/scale+cam;
   float sky=pos.y-614.;
   float d=max(0.,sky);
   vec2 unit=scale/size;
   vec2 seed=pos+vec2(14080.,300.);
   float grain=noise(gl_FragCoord.xy)-.5;
   float flake=noise(seed*vec2(.63,1.3))-.5;
   float stain=fb(seed*vec2(.09,.063))-.5;
   vec2 diff=vec2(stain*1.65+flake*.96,flake*.66+grain*.31);
   vec2 uv=st+diff*unit/(.9+.24*scale);
   float dir=pos.x-lightX;
   float wind=noise(vec2(pos.x*.013,sky*.096-t*.76));
   float fine=noise(vec2(pos.x*.067+t*.41,sky*.42-t*.67));
   float wave=fb(vec2(pos.x*.024+t*.48,sky*.21+t*.55));
   float crest=wind*.42+fine*.23+wave*.55-.60;
   float h=sat(d/285.);
   float rr=0.;
   for(int k=0;k<5;k++){
     float age=t-touch[k].z;
     vec2 delta=(pos-touch[k].xy)*vec2(1.,3.8);
     float dis=length(delta)-age*124.;
     if(age<2.55&&age>=0.&&abs(dis)<70.)rr+=exp(-square(dis*.036)-age*.85)*sin(dis*.42);
   }
   float swish=(crest+.23*rr)*smoothstep(0.,35.,d);
   vec2 bend=vec2((5.+62.*h)*swish,(11.+63.*h)*swish);
   vec2 reflectUV=vec2(uv.x,shore-max(.7,d*.83)*unit.y)+bend*unit;
   vec3 land=texture(mountain,d>0.?reflectUV:uv).rgb;
   vec4 face=texture(actors,uv);
   float opacity=face.a;
   vec3 pigment=land;
   float shine=exp(-square(dir/(155.+.51*d)));
   if(d>0.){
      vec3 river=mix(vec3(.49,.73,.72),vec3(.03,.25,.31),sat(d/550.));
      pigment=mix(land,river,.15+.53*sat(d/620.));
      pigment+=.058*swish+rr*.075;
      float core=exp(-square((dir+swish*182.)/(18.+h*78.)));
      float wide=exp(-square(dir/(66.+h*170.)));
      float bright=smoothstep(.06,.36,swish);
      vec3 light=mix(vec3(1.,.59,.21),vec3(.62,.89,1.),chill);
      pigment+=light*(.055*shine+.14*wide+.15*core+bright*(.18+wide*.36)+
        (smoothstep(.25,.37,swish)+(1.-smoothstep(.16,.59,abs(swish-.27)))*core)*.32);
      pigment=mix(pigment,vec3(1.,.911,.65),(.4+.58*core)*smoothstep(.62,.86,fine)*wide);
      vec4 shade=texture(actors,uv+bend*unit*vec2(.39,.26));
      float shadow=smoothstep(.013,.43,shade.a)*(1.-smoothstep(.62,.86,shade.a));
      pigment=mix(pigment,shade.rgb,shadow*(.77-.36*h));
      opacity=smoothstep(.62,1.,opacity);
   }
   // Carried veils move much more slowly than the river. The light is
   // longest over the water, with a narrower bank of cloud in the valley.
   vec2 cloud=vec2(pos.x*.004-t*.033,pos.y*.021);
   float wisp=fb(cloud+noise(cloud*.41)*.86);
   float film=pow(sat((wisp-.32)*2.),2.)*.49;
   float mist=exp(-square((sky+118.)/78.))+.39*exp(-square((sky+256.)/95.))+.19*exp(-square(sky/30.));
   vec3 white=mix(vec3(1.,.954,.817),vec3(.85,.95,1.),chill);
   pigment=mix(pigment,white,mist*film+.033*wisp);
   pigment+=vec3(.118,.055,.016)*shine*(1.-chill)*exp(-square((sky+87.)/336.));
   pigment=mix(pigment,face.rgb,opacity);
   float luminance=dot(pigment,vec3(.23,.65,.12));
   vec2 edge=st*(1.-st);
   pigment*=.93+.078*pow(max(0.,16.*edge.x*edge.y),.25);
   pigment+=.047*grain+.026*flake+.045*stain;
   pigment=mix(vec3(luminance),pigment,1.12);
   pigment=mix(pigment,vec3(.985,.966,.902),smoothstep(490.,1400.,abs(sky))*(1.-smoothstep(.24,.72,scale)));
   frag=vec4(pigment,1.);
 }`
 const program=gl.createProgram()
 for(const [type,str] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,str);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader))
   gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=key=>gl.getUniformLocation(program,key)
 const unif=Object.fromEntries(['size','cam','scale','shore','t','touch','lightX','chill'].map(k=>[k,loc(k)]))
 const planes=['mountain','actors','rnd'].map((name,i)=>{
    gl.uniform1i(loc(name),i)
    gl.activeTexture(gl.TEXTURE0+i)
    const tex=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    for(const id of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,id,i===2?gl.REPEAT:gl.CLAMP_TO_EDGE)
    return tex
 })
 const bytes=new Uint8Array(65536)
 const random=JiangBrush.random(83384)
 for(let i=0;i<65536;i++)bytes[i]=random(0,256)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,bytes)
 function bind(i,cv){
   gl.activeTexture(gl.TEXTURE0+i)
   gl.bindTexture(gl.TEXTURE_2D,planes[i])
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv)
 }
 function paint(view,bg,front,time,touch){
   const {w,h,x,y,s,sea,sun,cold}=view
   gl.viewport(0,0,canvas.width,canvas.height)
   if(bg)bind(0,bg)
   bind(1,front)
   gl.uniform2f(unif.size,w,h);gl.uniform2f(unif.cam,x,y)
   gl.uniform1f(unif.scale,s);gl.uniform1f(unif.shore,sea/h)
   gl.uniform1f(unif.t,time);gl.uniform1f(unif.lightX,sun)
   gl.uniform1f(unif.chill,cold);gl.uniform4fv(unif.touch,touch)
   gl.drawArrays(gl.TRIANGLES,0,3)
 }
 return {paint}
}

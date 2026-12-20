'use strict'
// The river runs in -Z. The bridge runs in X. The event clock, the traveller,
// the ship and the camera are separate, so changing perspective leaves the
// same people and the same ship in place.
function riverWalk(ctx){
 const {T,deck,camera,solids}=ctx
 const {PI,abs,min,max,cos,sin,exp,hypot,atan2}=Math
 const clamp=(x,l=0,r=1)=>min(r,max(l,x)),mix=(x,y,f)=>x+(y-x)*f
 const ease=x=>(x=clamp(x),x*x*(3-2*x))
 const V=(...a)=>new T.Vector3(...a)
 const walk={x:11.35,z:21,yaw:.09,pitch:0,bob:0}
 const story={boatZ:19,mast:1,alarm:0,blocked:false,passed:false,aboard:false,moving:false,night:0,walking:false,height:8.6,launch:false}
 const keys=new Set(),pad=[0,0]
 let q=0,auto=false,free=false,target=null,turn=0,pitch=0,tilt=0,fly=null,hold=0,mast=1,speed=0,age=0
 const info=()=>({q,auto,free,target,pitch,turn,speed,walk,story})
 const aim=(x,y,z,X,Y,Z,f)=>{
   const yaw=atan2(x-X,z-Z),a=atan2(Y-y,hypot(X-x,Z-z))
   return [x,y,z,yaw,a,f]
 }
 function tween(a,b,t){
    const s=b.slice()
    for(;s[3]-a[3]>PI;)s[3]-=PI*2
    for(;s[3]-a[3]<-PI;)s[3]+=PI*2
    return s.map((v,i)=>mix(a[i],v,t))
 }
 // A single Catmull-style path allows the eye to continue moving between
 // authored poses. Yaw & pitch are angles, never a camera-facing billboard.
 function spline(frames,p){
   let i=1
   while(i<frames.length-1&&p>frames[i][0])i++
   const a=frames[max(0,i-2)],b=frames[i-1],c=frames[i],d=frames[min(i+1,frames.length-1)]
   const dx=c[0]-b[0],t=clamp((p-b[0])/dx),t2=t*t,t3=t2*t
   return b.slice(1).map((v,j)=>{
     const k=j+1,db=(c[k]-a[k])*dx/(c[0]-a[0]),dc=(d[k]-b[k])*dx/(d[0]-b[0])
     return v+(3*t2-2*t3)*(c[k]-v)+(t3-2*t2+t)*db+(t3-t2)*dc
   })
 }
 const frames=[
   [0,4.5,10.3,34,.174,-.18,50],
   [.24,5.6,9.1,32,.194,-.184,49],
   [.55,9.7,6.3,27.3,.33,-.14,53],
   [.83,11.53,3.33,24.2,.162,-.035,62],
   [1,11.38,2.73,22.3,.056,.028,65],
   [1.19,11.36,2.74,15.6,.038,.03,65],
   [1.37,11.42,2.76,8.54,.028,.042,65],
   [1.53,12.76,2.74,3.26,.265,.052,65],
   [1.6,12.98,2.77,1.04,.988,.136,65],
   [1.65,12.42,2.82,.12,1.47,.245,64],
   [1.8,6.12,5.79,.06,1.61,.089,62],
   [1.91,2.28,6.66,.12,2.33,-.052,65],
   [2,.79,6.82,.38,2.946,-.176,65],
   [2.19,.24,7.17,2.46,3.15,-.29,58],
   [2.41,1.93,6.23,5.97,2.95,-.29,60],
   [2.68,2.41,4.25,9.27,1.7,-.11,66],
   [2.85,1.16,2.85,10.15,.36,.06,70],
   [3,.18,2.4,10.38,.014,.074,71]
 ]
 function frameAt(p,t){
   const z=story.boatZ
   const slim=clamp((1.12-camera.aspect)*1.65)
   const side=aim(7.58,4.17,9.42,0,3.91,clamp(z-.9,1.42,10.4)+slim*(clamp(z-2.2,1.6,13)-clamp(z-.9,1.42,10.4)),64)
   const under=1-ease((Math.abs(z-3.42)-.85)/4.7)
   const eye=aim(.18,2.405+.027*sin(t*1.71),z-3.42,0,3.11+under*6.2,z-13.4,71)
   if(p<=3){
      const m=spline(frames,p)
      if(p>=2.19){
        const f=ease((p-2.19)/.81)
        m[2]+=f*(z-13.8);m[1]+=f*(eye[1]-2.40);m[4]+=f*(eye[4]-.074)
      }
      if(p>1.638&&p<1.907){
        m[1]=deck(m[0])+1.62
      }
      return m
   }
   const f=p-3
   // Ease out to starboard. Lift above the parapet if the vessel has
   // already passed underneath when a visitor changes viewpoints.
   const a=tween(eye,side,ease(f))
   a[1]+=sin(PI*f)*.84
   if(z<6.2){
     const retreat=clamp((6.2-z)/6)
     a[0]+=sin(PI*f)*4.7*retreat
     if(abs(a[2])<4.8)a[1]=max(a[1],(deck(a[0])+2.1)*ease((4.8-abs(a[2]))/2.45))
   }
   return a
 }
 function reset(){
    free=auto=false;target=fly=null;turn=pitch=tilt=age=hold=speed=q=0
    mast=1;Object.assign(story,{mast:1,launch:false,boatZ:19,alarm:0,blocked:false,passed:false,height:8.6})
    keys.clear();pad.fill(0)
 }
 function reposition(to,instant=false){
   const v=clamp(to,0,4)
   if(free){fly={at:[walk.x,walk.y,walk.z,walk.yaw+turn,walk.pitch+pitch,67],f:0};free=false}
   auto=false;turn=pitch=0
   if(instant){q=v;target=fly=null}
   else target=v
 }
 function step(d){
    if(free)return
    auto=false
    target=clamp((target??q)+d,0,4)
 }
 function tour(){
   if(auto||target!==null){auto=false;target=null;return}
   if(free)reposition(min(3,q))
   target=null;turn=pitch=0
   if(q>3.97){if(story.passed)reset();else{mast=0;return}}
   auto=true
 }
 function park(){
    auto=false;target=null
 }
 function spin(dx,dy){
   park()
   turn-=dx*2.87/Math.min(1000,innerWidth*1.15)
   pitch=clamp(pitch-dy*2.05/innerHeight,-1.18,1.18)
 }
 function enter(on,force=false){
   if(free===on)return
   if(!on){reposition(q);return}
   park()
   const near=q>=.94&&q<=2.052,arr=frameAt(q,0)
   if(!near){
      if(!force)fly={at:[...arr.slice(0,3),arr[3]+turn,arr[4]+pitch,arr[5]],f:0}
      q=q<1?1:2
      turn=pitch=0
   }
   const [x,y,z,a,b]=frameAt(q,0)
   Object.assign(walk,{x,y,z,yaw:a,pitch:b,bob:0})
   free=true
 }
 function go(x,z){
    const u=abs(x),w=abs(z)
    if(u>14.03||w>65.4||u<8.92&&w>2.04||u<12.6&&w>2.04&&w<2.63)return false
    for(const [xmin,xmax,zmin,zmax] of solids)
      if(x>xmin-.2&&x<xmax+.2&&z>zmin-.2&&z<zmax+.2)return false
    // The bridge vendors leave the middle lane open.
    if(w>1.42&&u<11.3&&abs(walk.z)<=1.42)return false
    return true
 }
 function pace(dt){
    const down=a=>keys.has(a)?1:0
    let dx=pad[0]+down('d')-down('a')+down('arrowright')-down('arrowleft')
    let dz=-pad[1]+down('w')-down('s')+down('arrowup')-down('arrowdown')
    const speed=keys.has('shift')?5.3:2.94,mag=hypot(dx,dz)
    const a=walk.yaw+turn,f=dt*speed/max(1,mag)
    let x=walk.x+f*(dx*cos(a)-dz*sin(a)),z=walk.z+f*(-dz*cos(a)-dx*sin(a))
    const start=[walk.x,walk.z]
    if(go(x,walk.z))walk.x=x
    if(go(walk.x,z))walk.z=z
    // A small forgiving arc at either end guides the walker onto the bridge.
    if(abs(walk.z)>2.04&&abs(walk.z)<2.91&&abs(walk.x)<12.68&&abs(dz)+abs(dx)>.05)
       walk.x=Math.sign(walk.x)*min(12.76,abs(walk.x)+dt*4)
    const dist=hypot(walk.x-start[0],walk.z-start[1])
    walk.bob+=dist*2.9
    const h=(abs(walk.z)<=2.05?deck(walk.x):1.15)+1.62
    walk.y=mix(walk.y,h,1-exp(-dt*19))
    story.moving=dist>.0005
    return [walk.x,walk.y+.035*sin(walk.bob*2),walk.z,walk.yaw,walk.pitch,67]
 }
 function slack(value){
    if(value>mast&&story.launch&&story.boatZ<4.06&&story.boatZ>-6.9){
       // No raising through a beam while the vessel is still underneath.
       const maxAngle=Math.atan2(2.18,4.06-story.boatZ)
       value=min(value,max(maxAngle,Math.asin(2.18/6.77))*2/PI)
    }
    mast=clamp(value)
 }
 // Find the first point of the moving spar at lintel height, projected
 // on the canal axis. The pivot sits 1.65 m forward of the boat origin.
 function advance(dt){
    const old=story.mast,d=mast-old
    story.mast=old+clamp(d,-dt*.42,dt*.47)
    const angle=story.mast*PI*.5
    story.height=1.83+6.77*sin(angle)
    if(!story.launch&&q>=2.985){story.launch=true;story.boatZ=13.8;speed=1.22}
    if(!story.launch){story.boatZ=19-5.2*ease(q/2.75)}
    else{
      const stop=story.height>4.01 ? 4.06-2.18/Math.tan(angle) : -17
      const space=stop<=-16?1:clamp((story.boatZ-stop)*.8,.16,1)
      speed=mix(speed,(story.passed?.76:1.68)*space,1-exp(-dt*2.8))
      const next=story.boatZ-dt*speed
      story.blocked=next<=stop+.015&&stop>-16
      story.boatZ=max(min(stop,story.boatZ),next)
      if(story.blocked)speed=0
      story.passed=story.boatZ< -8.03
      if(story.boatZ<=-16.98)speed=0
    }
    story.speed=speed
    story.alarm=ease((18-story.boatZ)/4.72)*ease((story.mast-.18)/.56)*(1-ease((-story.boatZ-2)/5))
 }
 function update(t,dt,stilled=false){
   const old=q
   if(auto){
     const rates=[.183,.084,.225,.337]
     q=min(4,q+dt*rates[min(3,Math.floor(q))])
     if(q>=4)auto=false
   }
   if(target!==null){
      const delta=target-q
      const step=dt*min(.78+abs(delta)*.62,.052+abs(delta)*4)
      q+=clamp(delta,-step,step)
      if(abs(delta)<.002){q=target;target=null}
   }
   if(!stilled){advance(dt);age+=dt}
   story.moving=q!==old&&q>.965&&q<2
   story.walking=free||q>=.97&&q<2.05
   story.aboard=!free&&q>=2.82&&q<3.34
   let a=free?pace(dt):frameAt(q,t)
   if(q===0&&!free&&target===null&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     a[0]+=.42*sin(age*.22);a[1]+=.11*sin(age*.35)
   }
   if(story.moving&&!free){a[1]+=.029*sin(q*175);a[0]+=.017*sin(q*83)}
   if(fly){
     fly.f+=dt*.89
     a=tween(fly.at,a,ease(fly.f));a[1]+=Math.sin(fly.f*PI)*1.5
     if(fly.f>=1)fly=null
   }
   camera.position.set(...a.slice(0,3))
   camera.rotation.set(clamp(a[4]+pitch,-1.45,1.45),a[3]+turn,tilt,'YXZ')
   let fov=a[5]+clamp((1.18-camera.aspect)*18,0,15)
   if(Math.abs(camera.fov-fov)>.001){camera.fov=fov;camera.updateProjectionMatrix()}
   story.night=ctx.getDark()
 }
 return {story,info,update,reset,reposition,step,tour,park,spin,enter,slack,keys,pad,get wanted(){return mast}}
}

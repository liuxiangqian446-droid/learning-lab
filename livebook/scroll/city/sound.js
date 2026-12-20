// Physical cues for the walk. The river and both banks come from the shared
// Foley library. Feet, spars and tackle follow actual movement in the scene.
window.citySound=function citySound(){
  'use strict'
  const {sin,exp,PI,abs,min,max,hypot}=Math
  const clamp=(x,a=0,b=1)=>min(b,max(a,x)),rand=(a,b)=>a+Math.random()*(b-a)
  let sound=null
  function start(){
    const ac=new (window.AudioContext||window.webkitAudioContext)()
    const volume=(amount,dest)=>{
      const gain=ac.createGain();gain.gain.value=amount
      if(dest)gain.connect(dest)
      return gain
    }
    const master=volume(0,ac.destination),reflection=volume(0,master),hall=ac.createConvolver()
    const direct=volume(1,master),bank=volume(.102,direct),boat=volume(.11),feet=volume(.105,direct)
    const pan=ac.createStereoPanner?.(),shade=ac.createBiquadFilter()
    shade.type='lowpass';shade.frequency.value=1830;shade.Q.value=-3
    boat.connect(shade)
    if(pan)shade.connect(pan).connect(direct)
    else shade.connect(direct)
    const field=window.CrossingSound(ac,bank)
    const sources=new Set(),hz=ac.sampleRate
    // First returns from the curved timbers are distinct from the softer
    // tail reflecting between water and deck. Send increases inside the arch.
    const ir=ac.createBuffer(2,Math.round(hz*.87),hz)
    for(let c=0;c<2;c++){
      const data=ir.getChannelData(c)
      let v=0
      for(let i=0;i<data.length;i++){
        v+=.285*(Math.random()*2-1-v)
        if(i>hz*.031)data[i]=v*.048*exp(-7.3*i/hz)
      }
      for(const [time,gain] of [[.012,.31],[.028,-.22],[.055,.174],[.083,.092]]){
        data[Math.round((time+c*.0042)*hz)]+=gain
      }
    }
    hall.normalize=false;hall.buffer=ir
    direct.connect(hall).connect(reflection)
    // A cache of short impact and friction signatures. All contact sounds
    // start and end at zero. The source rate is independent of device rate.
    const clips=new Map(),rate=24000
    function sample(name){
      if(clips.has(name))return clips.get(name)
      const buffer=ac.createBuffer(1,Math.ceil(rate*({stone:.32,plank:.5,strain:.66,seat:.71,water:1.06}[name])),rate)
      const y=buffer.getChannelData(0)
      function noise(t,d,level,low,high,attack){
        const first=Math.round(t*rate),n=min(Math.round(d*rate),y.length-first)
        const h=1-exp(-2*PI*high/rate),l=1-exp(-2*PI*low/rate)
        let a=0,b=0
        for(let i=0;i<n;i++){
          const p=i/n
          a+=h*(Math.random()*2-1-a);b+=l*(a-b)
          y[first+i]+=level*(a-b)*min(1,p/attack)*(1-p)*(1-p)
        }
      }
      function mode(t,f,g,dec,slide=0){
        const first=Math.round(t*rate),n=min(Math.round(7*dec*rate),y.length-first)
        const damp=exp(-1/(rate*dec))
        for(let i=0;i<n;i++){
          const x=i/rate
          y[first+i]+=g*sin(2*PI*x*(f+.5*slide*x))*min(1,490*x)
          g*=damp
        }
      }
      if(name==='stone'||name==='plank'){
        const wood=name==='plank'
        noise(0,.106,1.28,48,wood?794:1281,.105)
        noise(.068,.168,.65,183,wood?1120:2170,.17)
        mode(.003,wood?113:95,.224,.034,-146)
        mode(.063,wood?165:132,.111,.029,-119)
        if(wood){
          mode(.006,211,.17,.064,-39);mode(.018,395,.074,.042,-87)
          mode(.084,274,.058,.046)
        }else for(let i=0;i<56;i++)noise(rand(.03,.195),rand(.004,.021),rand(.017,.071),540,3500,.12)
      }else if(name==='strain'){
        // Hemp sliding through the block. Small slips over a resonant axle.
        noise(.01,.586,.47,305,1870,.61)
        for(let i=0;i<22;i++){
          const p=i/22,t=.52*p+rand(.002,.009),pressure=sin(p*PI)
          const f=135+75*pressure+22*sin(12*p)
          noise(t,.043,.67*pressure,184,2240,.08)
          mode(t,f,.13*pressure,.022,-184)
          mode(t,f*2.07,.048*pressure,.021,-249)
        }
      }else if(name==='seat'){
        for(const [f,g,dec] of [[73,.46,.098],[131,.37,.066],[192,.21,.053],[302,.15,.056],[491,.068,.035]]){
          mode(.004,f,g,dec,-61)
          mode(.154,f*1.08,g*.37,dec*.64)
        }
        noise(0,.114,1.28,88,1708,.042);noise(.135,.23,.62,75,799,.17)
      }else{
        noise(0,.99,.72,70,361,.25);noise(.12,.72,.31,216,1880,.29)
        for(let i=0;i<72;i++){
          const f=rand(260,1290)
          mode(rand(.124,.766),f,rand(.009,.048),.014,f*rand(5,12))
        }
      }
      let peak=.00001
      for(let i=0;i<y.length;i++)peak=max(peak,abs(y[i]))
      for(let i=0;i<y.length;i++)y[i]*=min(1,(y.length-i)/513)/peak
      clips.set(name,buffer)
      return buffer
    }
    function hit(name,level,speed,x=0,delay=0,foot=false){
      const src=ac.createBufferSource(),local=ac.createStereoPanner?.()
      src.buffer=sample(name);src.playbackRate.value=speed
      const vol=volume(level)
      src.connect(vol)
      const dest=foot?feet:boat
      if(local){local.pan.value=x;vol.connect(local).connect(dest)}
      else vol.connect(dest)
      sources.add(src)
      src.onended=()=>{sources.delete(src);src.disconnect();local?.disconnect();vol.disconnect()}
      src.start(ac.currentTime+delay)
    }
    const right=new THREE.Vector3()
    let previous=null,lastUpdate=-1,stride=.55,foot=1,lastFoot=-1
    let lastStress=-2,rest=2,travel=0,waiting=0,wasMoving=false
    function update(t,dt,camera,story={}){
      const now=ac.currentTime
      const {x,y,z}=camera.position
      const night=clamp(story.night||0),mast=clamp(story.mast??1)
      const aboard=!!story.aboard,alarm=clamp(story.alarm||0)
      const boatZ=story.boatZ??18
      const dx=-x,dz=boatZ-z,distance=hypot(dx,dz,y-1.7)
      right.set(1,0,0).applyQuaternion(camera.quaternion)
      const horizontal=(a,b)=>clamp((a*right.x+b*right.z)/max(1,hypot(a,b)),-1,1)
      const azimuth=horizontal(dx,dz),bankDirection=horizontal((x<0?-9:9)-x,-z)
      const deck=1.15+4*max(0,1-(x/12.5)**2)
      const arch=clamp((deck-y+.62)/1.58)*clamp((5.4-abs(z))/3.75)
      const timber=aboard||abs(z)<2.48&&abs(x)<12.65&&y>deck
      const proximity=aboard?1:.97/(1+(distance/11)**1.48)
      if(now-lastUpdate>.025||!previous){
        lastUpdate=now
        const toward=aboard?0:azimuth
        const openness=.825+.405*clamp((28-abs(z))/25)
        field.pose(4,openness,bankDirection)
        bank.gain.setTargetAtTime(.116*(1-night*.46)*(1-arch*.33),now,.28)
        reflection.gain.setTargetAtTime(.102+arch*.83,now,.16)
        boat.gain.setTargetAtTime(.176*proximity,now,.068)
        shade.frequency.setTargetAtTime(912+proximity*5520,now,.089)
        pan?.pan.setTargetAtTime(.89*toward,now,.066)
      }
      const seconds=clamp(dt||0,0,.12)
      const moving=!!story.moving&&(story.walking||aboard)
      if(moving&&previous){
        const meters=hypot(x-previous.x,z-previous.z,y-previous.y)
        const advance=meters>1.1?0:meters
        if(!wasMoving)stride=.53
        stride+=max(advance,seconds*.73)
        if(stride>.655&&now-lastFoot>.221){
          const pace=clamp(advance/max(seconds,.001)/3)
          foot*=-1;stride=0;lastFoot=now
          hit(timber?'plank':'stone',(.265+.111*pace)*rand(.86,1.08),rand(.91,1.08),foot*.178,0,true)
        }
      }
      wasMoving=moving
      if(previous){
        const drop=previous.mast-mast
        travel+=abs(drop)
        if(travel>.067&&now-lastStress>.268&&abs(drop)>.0001){
          hit('strain',.29+.22*clamp(travel*4),rand(.79,1.21),-.074)
          travel=0;lastStress=now
        }
        if(previous.mast>.039&&mast<=.039){
          hit('seat',.78,.91,.068);hit('water',.37,.86,-.37,.133)
          travel=0
        }
        if(story.blocked&&!previous.blocked){
          hit('strain',.5,.63);hit('seat',.3,.82,.12,.284)
        }
        if(story.passed&&!previous.passed)hit('water',.39,.84,-.23)
      }
      rest-=seconds;waiting-=seconds
      if(story.blocked&&waiting<=0){
        hit('strain',.13+.13*alarm,rand(.56,.79),.19)
        waiting=rand(1.7,3.12)
      }
      if(rest<=0){
        hit('water',.195+proximity*.154,rand(.74,1.19),rand(-.44,.44))
        rest=rand(2.86,5.93)
      }
      previous={x,y,z,mast,blocked:story.blocked,passed:story.passed}
    }
    master.gain.setTargetAtTime(3.1,ac.currentTime,.105)
    const unlock=()=>{if(ac.state==='suspended')ac.resume().catch(()=>{})}
    window.addEventListener('pointerdown',unlock,{capture:true,once:true})
    window.addEventListener('keydown',unlock,{capture:true,once:true})
    unlock()
    return {update,release(){
      window.removeEventListener('pointerdown',unlock,true)
      window.removeEventListener('keydown',unlock,true)
      field.stop()
      master.gain.setTargetAtTime(0,ac.currentTime,.029)
      for(const src of sources)src.stop(ac.currentTime+.152)
      setTimeout(()=>{master.disconnect();ac.close().catch(()=>{})},213)
    }}
  }
  function stop(){sound?.release();sound=null}
  function toggle(){
    if(sound)stop()
    else if(window.AudioContext||window.webkitAudioContext)sound=start()
    return !!sound
  }
  return {toggle,stop,update(t,dt,camera,story){sound?.update(t,dt,camera,story)}}
}

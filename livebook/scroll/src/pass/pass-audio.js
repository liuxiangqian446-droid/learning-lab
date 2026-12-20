// Seven approaches to a scene. Only the pipa is a recording (contemporary
// performance, Francesc Fort, CC BY-SA 4.0, see sound/SOURCES.md). The rest
// is interpretive Foley, including both kinds of bell, not period recordings.
window.CrossingSound=function CrossingSound(ac,output){
  'use strict'
  const {PI,sin,cos,exp,min,max,abs,floor}=Math,tau=PI*2
  const pick=(a,b)=>a+(b-a)*Math.random()
  const unit=x=>min(1,max(0,x))
  const smooth=(a,b,v)=>{const s=unit((v-a)/(b-a));return s*s*(3-2*s)}
  const rate=24000,library=new Map()
  let current=null,retiring=null,pipa=null,loading=null,offset=0,reflections=null

  // Short sound objects made once per material. Excite a set of damped
  // modes, plus friction packets with independent attack and decay times.
  // Baking these into mono buffers avoids running dozens of oscillators
  // whenever the visitor moves between two eras.
  function object(name){
    if(library.has(name))return library.get(name)
    const seconds={
      bronze:5.9,tinkle:1.3,pottery:1,wood:.42,hoof:.34,snow:.66,
      cloth:.83,creak:1.18,lap:1.86,drop:.32,pour:.98,ember:.33,brush:.67,tip:.211
    }[name]
    const buf=ac.createBuffer(1,Math.ceil(rate*seconds),rate),v=buf.getChannelData(0)
    function mode(t,f,h,decay,attack=.002,drift=0){
      const begin=floor(t*rate),len=min(v.length-begin,Math.ceil(7*decay*rate))
      const k=exp(-1/(rate*decay)),a=1/(rate*attack)
      let phase=pick(0,tau),step=tau*f/rate
      for(let i=0;i<len;i++){
        v[begin+i]+=h*sin(phase)*min(1,i*a)
        phase+=step;step+=drift*tau/(rate*rate);h*=k
      }
    }
    function grain(t,duration,h,lo,hi,rise=.09){
      const begin=floor(t*rate),n=min(v.length-begin,Math.ceil(duration*rate))
      const f=1-exp(-tau*hi/rate),g=1-exp(-tau*lo/rate)
      let a=0,b=0
      for(let j=0;j<n;j++){
        const x=j/n
        a+=f*(Math.random()*2-1-a);b+=g*(a-b)
        v[begin+j]+=(a-b)*h*min(1,x/rise)*(1-x)*(1-x)
      }
    }
    // A small air cavity rings upward as it closes. Larger impacts have
    // a lower initial pitch, followed by smaller, more scattered bubbles.
    function bubbles(t,count,duration,scale){
      for(let j=0;j<count;j++){
        const r=Math.random(),f=scale*(.28+r*r*2.4)
        mode(t+duration*Math.random(),f,pick(.023,.11)/(1+2*r),pick(.005,.016),.0015,f*pick(5,15))
      }
    }
    switch(name){
      case 'bronze':{
        // Twin, slightly split resonances bloom at different rates under
        // the sound of a soft wooden mallet. No historical pitch is implied.
        for(const [hz,amp,time] of [[166,.22,.64],[247,.68,1.19],[250,.23,1.04],
          [374,.17,.88],[525,.22,.8],[632,.26,.59],[866,.31,.34],[869,.11,.36],
          [1190,.16,.33],[1542,.12,.29],[2361,.08,.16],[3504,.046,.083]]){
          mode(.004,hz,amp,time,.002+1.9/hz)
        }
        grain(0,.075,.92,90,3100,.055)
        mode(.001,107,.27,.043,.004)
        break
      }
      case 'tinkle':
        for(const [hz,amp,time] of [[628,.43,.15],[913,.74,.21],[921,.24,.195],
          [1642,.21,.12],[2290,.32,.095],[3241,.14,.073],[4760,.07,.041]]){
          mode(.001,hz,amp,time,.001)
        }
        grain(0,.036,.48,370,4800)
        break
      case 'pottery':
        grain(0,.055,.82,150,3500,.035)
        for(const [hz,h,d] of [[375,.11,.04],[790,.46,.115],[1273,.23,.081],[2144,.29,.056],[3570,.1,.027]]){
          mode(.001,hz,h,d,.001)
        }
        break
      case 'wood':
        grain(0,.078,.67,95,1900,.04)
        for(const [hz,h,d] of [[125,.81,.051],[206,.6,.038],[379,.4,.023],[740,.2,.027],[1893,.11,.014]]){
          mode(.001,hz,h,d,.002,-hz*.42)
        }
        break
      case 'hoof':
        grain(0,.21,1.8,40,510,.10)
        grain(.04,.19,.81,200,1650,.03)
        mode(.003,101,.29,.043,.01,-170)
        for(let i=0;i<60;i++)grain(pick(.01,.18),pick(.004,.035),pick(.015,.12),340,4200)
        break
      case 'snow':
      case 'cloth':
      case 'tip':
      case 'brush':{
        const snow=name==='snow',tip=name==='tip',pen=name==='brush'||tip
        const length=tip ? .11 : pen ? .49 : snow ? .37 : .62
        grain(.008,length,pen ? .34 : .53,pen?640:140,pen?4400:snow?1200:940,tip ? .27 : .46)
        grain(length*.31,length*.69,.29,pen?470:220,pen?2700:2350,.34)
        const count=tip?36:pen?154:snow?280:65
        for(let j=0;j<count;j++){
          const p=Math.random(),env=sin(PI*p)*(1+.49*sin(17*p)+.22*sin(46*p))
          const tone=pen?pick(1100,4500):snow?pick(220,5200):pick(450,2100)
          grain(length*p,pick(.002,.021),env*pick(.05,.24),tone*.21,tone,.15)
        }
        if(snow){grain(.018,.34,1.56,45,280,.31);grain(.14,.27,1.1,55,370,.19)}
        if(pen){
          if(!tip)grain(.392,.116,.32,740,3500,.52)
          mode(.014,235,.057,.029,.005,-353)
          mode(.017,349,.043,.014,.004)
          for(let j=0;j<12;j++)grain(.011+j*.002,.007,.13,180,3100)
        }
        break
      }
      case 'creak':
        // Slip/stick friction under load, then a short release of tension.
        for(let j=0;j<12;j++){
          const p=j/12,t=(j<7 ? .03 : .225)+p*.52+pick(0,.022)
          const f=258+98*sin(p*PI)+28*sin(23*p)
          const force=.2+.8*sin(PI*p)
          mode(t,f,force*pick(.049,.092),.018,.002,-f*1.76)
          mode(t,f*2.36,force*pick(.012,.053),.012,.001,-f*3)
          grain(t,pick(.025,.069),.43*force,190,2300)
        }
        grain(.02,.41,.28,160,740,.44)
        grain(.47,.43,.26,195,930,.24)
        break
      case 'lap':
        grain(.01,1.67,.9,55,290,.28)
        grain(.17,.83,.37,280,980,.25)
        grain(.41,1.12,.13,190,1890,.32)
        bubbles(.21,58,.75,370)
        bubbles(.66,32,.51,820)
        break
      case 'drop':
        grain(.001,.056,.16,420,3200)
        mode(.004,740,.16,.017,.003,8500)
        mode(.015,1430,.047,.014,.002,9200)
        grain(.02,.11,.22,370,1800)
        break
      case 'pour':
        grain(.01,.72,.47,170,780,.28)
        grain(.13,.66,.17,700,1900,.2)
        bubbles(.08,96,.52,810)
        bubbles(.58,9,.27,1060)
        break
      case 'ember':
        grain(0,.036,.58,660,5100,.045)
        grain(.009,.091,.27,200,1400,.03)
        mode(.001,152,.159,.028,.001,-91)
        mode(.001,294,.085,.024,.001,-1410)
        for(let i=0;i<6;i++)grain(pick(.008,.14),.018,pick(.016,.11),910,3700)
        break
    }
    let peak=.00001
    for(let j=0;j<v.length;j++)peak=max(peak,abs(v[j]))
    for(let j=0;j<v.length;j++)v[j]=v[j]/peak*min(1,(v.length-j)/460)
    library.set(name,buf)
    return buf
  }

  // The same broad-band excitation, independently offset on both sides,
  // passes through different resonances for rain, running water, embers, etc.
  function grains(){
    if(library.has('grains'))return library.get('grains')
    const b=ac.createBuffer(1,rate*6,rate),v=b.getChannelData(0)
    for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1
    library.set('grains',b)
    return b
  }
  function room(){
    if(reflections)return reflections
    const hz=ac.sampleRate
    reflections=ac.createBuffer(2,floor(hz*.93),hz)
    for(let channel=0;channel<2;channel++){
      const d=reflections.getChannelData(channel)
      let low=0
      for(let i=floor(hz*.035);i<d.length;i++){
        low+=.38*(Math.random()*2-1-low)
        d[i]=low*.042*exp(-6.9*i/hz)
      }
      for(const [t,h] of [[.014,.31],[.033,.21],[.051,.16],[.082,.105]]){
        d[floor(hz*(t+channel*.0037))]+=h
      }
    }
    return reflections
  }

  function requestPipa(){
    // Same-origin playback only. An unreadable file still has the river,
    // with no replacement tune or secondary HTML audio element.
    if(loading||location.protocol==='file:')return
    loading=fetch('sound/pipa.mp3').then(r=>{
      if(!r.ok)throw Error('pipa')
      return r.arrayBuffer()
    }).then(data=>ac.decodeAudioData(data)).then(b=>{pipa=b}).catch(()=>{})
  }

  // Each acoustic space has three perspectives: wide surroundings, movement
  // in the lane and a close gesture. They have independent directivity and
  // occlusion curves. The diffuse return is wider than the direct sound.
  function scene(index){
    const gate=ac.createGain(),send=ac.createConvolver(),returnLevel=ac.createGain()
    const voices=new Set()
    send.normalize=false
    send.buffer=room()
    gate.gain.value=0
    send.connect(returnLevel).connect(gate)
    gate.connect(output)
    function layer(){
      const inNode=ac.createBiquadFilter(),volume=ac.createGain()
      const pan=ac.createStereoPanner?.()
      inNode.type='lowpass';inNode.Q.value=-2
      volume.gain.value=0
      inNode.connect(volume)
      volume.connect(send)
      if(pan)volume.connect(pan).connect(gate)
      else volume.connect(gate)
      return {
        inNode,
        tune(level,hz,x,t){
          volume.gain.setTargetAtTime(level,t,.098)
          inNode.frequency.setTargetAtTime(min(hz,.46*ac.sampleRate),t,.135)
          if(pan)pan.pan.setTargetAtTime(x,t,.066)
        }
      }
    }
    const field=layer(),street=layer(),person=layer()
    let depth=0,bearing=0,held=false,disposed=false,first=true,clock=null,performer=null
    let nextWater=0,nextStreet=.12,nextGesture=.22,lastGesture=-10,closeBy=false,last=-1
    function trigger(bus,buffer,level,x,delay=0,speed=1,filter=null,loop=false,from=0){
      const source=ac.createBufferSource(),gain=ac.createGain(),pan=ac.createStereoPanner?.()
      source.buffer=buffer;source.playbackRate.value=speed;source.loop=loop
      if(filter)source.connect(filter).connect(gain)
      else source.connect(gain)
      gain.gain.value=level
      if(pan){pan.pan.value=min(.98,max(-.98,x));gain.connect(pan).connect(bus.inNode)}
      else gain.connect(bus.inNode)
      voices.add(source)
      source.onended=()=>{
        voices.delete(source);source.disconnect();filter?.disconnect()
        pan?.disconnect();gain.disconnect()
        if(performer?.source===source)performer=null
      }
      const at=ac.currentTime+delay
      source.start(at,from)
      return {source,gain,at}
    }
    const hit=(bus,type,level,x,delay=0,speed=1)=>trigger(bus,object(type),level,x,delay,speed)
    const water=(level,x,wait=0)=>hit(field,'lap',level,x,wait,pick(.75,1.25))
    // Two offset, differently filtered banks keep the bed moving without a
    // repeating rhythmic loop. Each bank's resonances breathe independently.
    const beds=[]
    function bed(f,q,level,x,drift){
      const filter=ac.createBiquadFilter()
      filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q
      const {gain}=trigger(field,grains(),level,x,0,pick(.82,1.13),filter,true,pick(.1,5.8))
      beds.push({filter,gain,f,level,drift,phase:pick(0,tau)})
    }
    const palette=[
      // Low wash · near detail · relative levels
      [224,1260,.40,.11],  // river market
      [174, 680,.27,.07],  // earth at the gate
      [325,1820,.39,.105],  // running creek
      [166, 735,.48,.115], // open river
      [232,1120,.48,.135],  // beneath the bridge
      [485,2610,.34,.104], // dripping eaves
      [128, 510,.29,.082]  // water under snow
    ][index]
    for(const side of [-1,1]){
      const [lo,hi,a,b]=palette
      bed(lo*(1+.17*side),.78,a,.65*side,pick(.37,.81))
      bed(hi*(1-.14*side),1.13,b,.85*side,pick(.83,1.31))
    }
    function surrounding(){
      const x=pick(-.91,.91)
      switch(index){
        case 0:
          if(Math.random()<.48)hit(field,'drop',pick(.035,.092),x,0,pick(.68,1.33))
          else water(.116,x)
          return pick(.6,2.33)
        case 1:
          hit(field,'cloth',.13,x,0,pick(.41,.65))
          return pick(2.2,5.2)
        case 2:
          water(.18,x)
          hit(field,'pour',.09,-x,.32,pick(.64,1.2))
          return pick(.64,1.58)
        case 3:
          water(pick(.14,.225),x)
          if(Math.random()<.5)water(.115,-x,.87)
          return pick(1.16,2.73)
        case 4:
          water(.23,x);water(.14,-x,.57)
          return pick(.75,1.47)
        case 5:
          for(let j=0;j<4;j++)hit(field,'drop',pick(.022,.095),pick(-.92,.92),j*pick(.12,.28),pick(.63,1.47))
          return pick(.62,1.41)
        case 6:
          water(.082,x)
          return pick(3.35,6.7)
      }
    }
    // Streets: sounds move across the field independently of the main subject.
    function passing(){
      const side=Math.random()<.5?1:-1
      switch(index){
        case 0:
          hit(street,'wood',.235,side*.48,0,.76)
          hit(street,'wood',.142,side*.38,.173,.93)
          hit(street,'cloth',.14,-side*.66,.24,.85)
          return pick(2.57,4.92)
        case 1:{
          const stride=pick(.57,.78)
          for(let j=0;j<3;j++){
            const x=side*(.55-.31*j)
            const t=j*stride
            hit(street,'hoof',pick(.47,.64),x,t,pick(.75,.91))
            hit(street,'hoof',pick(.22,.34),x-.1,t+pick(.15,.23),pick(1,1.29))
            if(j!==1)hit(street,'hoof',.145,-x,t+.43,pick(.56,.78))
          }
          return 3*stride+pick(.25,1.24)
        }
        case 2:
          hit(street,'wood',.18,.52,0,1.38)
          hit(street,'creak',.082,.51,.04,1.15)
          hit(street,'cloth',.16,-.34,.44,1.14)
          return pick(3.97,6.32)
        case 3:
          hit(street,'creak',.117,side*.49,0,.73)
          hit(street,'wood',.126,side*.43,.64,.72)
          hit(street,'lap',.19,side*.57,.84,1.13)
          return pick(4.74,7.6)
        case 4:
          for(let j=0;j<4;j++){
            const x=side*(j*.27-.61)
            hit(street,'wood',j%2 ? .148 : .225,x,j*.358+pick(0,.036),pick(.85,1.19))
            hit(street,'hoof',.138,x,j*.36,.86)
          }
          return pick(2.04,3.68)
        case 5:
          hit(street,'lap',.135,.62)
          hit(street,'wood',.094,-.58,.74,pick(1.39,1.6))
          return pick(3.27,6.48)
        case 6:
          if(depth>2.58&&Math.random()<.83)return pick(3.1,5.2)
          hit(street,'snow',.41,side*.25,0,pick(.78,.92))
          hit(street,'snow',.36,-side*.21,pick(.65,.81),pick(.88,1.06))
          return pick(1.97,4.5)
      }
    }
    function gesture(){
      switch(index){
        case 0:{
          const pitch=[.824,1,1.182][floor(Math.random()*3)]
          hit(person,'bronze',.54,pick(-.16,.21),0,pitch)
          return pick(6.8,11.1)
        }
        case 1:{
          const x=pick(.06,.4)
          hit(person,'cloth',.18,-.18,.13,.79)
          hit(person,'creak',.091,.22,.48,1.45)
          hit(person,'tinkle',.294,x,.078,1)
          hit(person,'tinkle',.131,x+.15,.239,.991)
          if(Math.random()<.55)hit(person,'tinkle',.215,x-.14,.75,.78)
          return pick(2.85,5.48)
        }
        case 2:
          hit(person,'cloth',.157,-.19,0,.825)
          hit(person,'pottery',.36,-.11,.16,.685)
          hit(person,'pour',.28,.02,.302,.84)
          hit(person,'drop',.17,.13,.988,1.09)
          return pick(5.69,9.75)
        case 3:{
          if(!pipa)return .24
          if(performer)return 1
          const from=offset>pipa.duration-.45?0:offset
          offset=0
          performer=trigger(person,pipa,0,.06,0,1,null,false,from)
          performer.from=from
          const length=pipa.duration-from,t=performer.at
          const level=performer.gain.gain
          level.setValueAtTime(0,t)
          level.linearRampToValueAtTime(.94,t+min(.088,length*.28))
          level.setValueAtTime(.94,t+length-.2)
          level.linearRampToValueAtTime(0,t+length-.005)
          return length+pick(10,17)
        }
        case 4:
          hit(person,'creak',.265,-.2,0,pick(.72,.92))
          hit(person,'wood',.53,.15,.57,.63)
          hit(person,'wood',.16,.19,.72,1.126)
          hit(person,'lap',.38,.35,.62,.81)
          hit(person,'pour',.173,.48,1.13,.65)
          return pick(3.84,6.13)
        case 5:{
          hit(person,'pottery',.127,.32,0,.85)
          const n=floor(pick(4,8))
          let t=.19
          for(let i=0;i<n;i++){
            const rate=pick(.82,1.46),dot=i===0||i>1&&Math.random()<.54
            hit(person,dot?'tip':'brush',pick(.205,.343),-.07+.048*i,t,rate)
            t+=(dot ? .14 : .52)/rate+pick(.035,.23)
          }
          hit(person,'cloth',.156,-.21,t,.89)
          return t+pick(1.91,4.14)
        }
        case 6:
          hit(person,'ember',pick(.16,.258),.28,0,pick(.61,1.25))
          if(Math.random()<.78)hit(person,'ember',.139,.32,pick(.077,.336),1.28)
          if(Math.random()<.42)hit(person,'ember',.082,.27,pick(.28,.51),1.51)
          if(Math.random()<.33)hit(person,'cloth',.13,-.3,.14,.67)
          return pick(.36,1.58)
      }
    }

    const born=ac.currentTime
    let nextDrift=0,glimpse=false
    function pulse(){
      if(disposed||ac.state==='closed')return
      const now=ac.currentTime,t=now-born
      if(t>=nextDrift){
        for(const {filter,gain,f,level,drift,phase} of beds){
          const swell=.84+.23*sin(t*drift+phase)+.084*sin(t*drift*3.2)
          filter.frequency.setTargetAtTime(f*(.72+.33*swell),now,.3)
          gain.gain.setTargetAtTime(level*swell,now,.22)
        }
        nextDrift=t+.18
      }
      if(t>=nextWater)nextWater=t+surrounding()
      if(depth>.63&&t>=nextStreet)nextStreet=t+passing()
      // Distant hints identify the metal on the waterside and the pack
      // animals at the pass before the close details become intelligible.
      if(!glimpse&&depth>.82&&t>.47){
        glimpse=true
        if(depth<1.32){
          if(index===0)hit(field,'bronze',.135,.26,0,.824)
          if(index===1)hit(field,'tinkle',.123,.56,0,.78)
        }
      }
      if(!held&&depth>1.35&&t>=nextGesture){
        nextGesture=t+gesture();lastGesture=t
      }
    }
    function invite(){
      if(index===3&&!performer)nextGesture=ac.currentTime-born+.08
    }
    function move(d,x,quiet){
      const t=ac.currentTime
      // Let the last pluck ring away, without switching off the river.
      if(index===3&&held!==quiet){
        held=quiet
        if(held&&performer){
          const gain=performer.gain.gain
          gain.cancelScheduledValues(t)
          gain.setTargetAtTime(0,t,.085)
          performer.source.stop(t+.52)
          performer=null
        }
        if(!held)invite()
      }
      if(!first&&abs(d-depth)<.001&&abs(x-bearing)<.002)return
      if(!first&&t-last<.022&&abs(d-depth)<.02&&abs(x-bearing)<.03)return
      last=t;depth=d;bearing=x
      const travel=smooth(.11,1.24,d),lane=smooth(.57,1.92,d)
      const around=smooth(1.53,2.94,d),close=smooth(1.22,3.16,d)
      const tail=1-.68*smooth(3.23,4,d)
      gate.gain.setTargetAtTime(travel*tail,t,first ? .15 : .085)
      returnLevel.gain.setTargetAtTime((.58-.41*close)*(index===6 ? .56 : 1),t,.173)
      field.tune(.87-.32*around,990+6500*lane,x*.24,t)
      const streetFalloff=index===1 ? .42 : index===6 ? .62 : .72
      street.tune(lane*(1-streetFalloff*around),620+5100*lane,x*.57,t)
      person.tune(.22*lane+.78*close,408+10400*close*close,x*.91,t)
      if(index===3&&d>.75)requestPipa()
      // A slow approach can outlast the first sound. Invite a fresh
      // gesture once close, without doubling a still-ringing strike or lute.
      if(d<2.12)closeBy=false
      if(!closeBy&&d>=2.57){
        closeBy=true
        if(index!==3&&lastGesture>=0&&t-born-lastGesture>3.3){
          nextGesture=min(nextGesture,t-born+.19)
        }
      }
      if(first){
        first=false;pulse()
        clock=setInterval(pulse,95)
      }
    }
    function release(ms){
      if(disposed)return
      disposed=true
      clearInterval(clock)
      const t=ac.currentTime,end=t+ms*.001
      if(performer)offset=performer.from+max(0,t-performer.at)
      gate.gain.setTargetAtTime(0,t,ms/6400)
      for(const src of voices)src.stop(end)
      // Leave a short tail even when switching rapidly. Nothing downstream
      // of the supplied output is touched, and a new visit owns a fresh gate.
      const cleanup=()=>{
        if(retiring===shorten)retiring=null
        gate.disconnect();send.disconnect();returnLevel.disconnect()
        for(const src of voices)src.disconnect()
        voices.clear()
      }
      const timer=setTimeout(cleanup,ms+75)
      function shorten(){
        // Chasing the timeline across many eras must not accumulate many
        // half-second reverberators. Only the last scene keeps its full tail.
        clearTimeout(timer)
        const at=ac.currentTime
        gate.gain.setTargetAtTime(0,at,.009)
        for(const src of voices)src.stop(at+.057)
        setTimeout(cleanup,90)
      }
      return shorten
    }
    return {index,move,release,invite}
  }
  function stop(){
    retiring?.();retiring=null
    current?.release(145)
    current=null
  }
  function pose(index,depth,bearing=0,quiet=false){
    if(!Number.isInteger(index)||index<0||index>6||!Number.isFinite(depth)||depth<=.1||ac.state==='closed'){
      stop();return
    }
    if(current?.index!==index){
      retiring?.();retiring=current?.release(435)
      current=scene(index)
    }
    current.move(min(4,depth),Number.isFinite(bearing)?min(1,max(-1,bearing)):0,quiet)
  }
  return {pose,stop,invite(){current?.invite()}}
}

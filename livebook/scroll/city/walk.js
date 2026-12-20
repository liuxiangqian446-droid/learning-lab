'use strict'
const el=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const icons={
 play:'M7 4L20 12 7 20Z',pause:'M8 5V19M16 5V19',moon:'M19 16a9 9 0 0 1-11-12 9.3 9.3 0 1 0 12 12Z',
 sun:'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0',
 info:'M21.3 12a9.3 9.3 0 1 1-18.6 0 9.3 9.3 0 1 1 18.6 0M12 11v6m0-10v.5',
 scroll:'M3 5h18v14H3zM3 3v18M21 3v18M6 15l5-6 3 3 2-1 3 4M16 8v.3',
 max:'M4 9V4H9M15 4h5v5M20 15v5h-5M9 20H4v-5',
 mute:'M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5',sound:'M3 9h4l5-4v14l-5-4H3ZM15 9q3 3 0 6M18 6q6 6 0 12',
 shoe:'M10.5 12c-1.4-5.3-3-8.6-6.2-7.7C1 5.2 3 12 5.5 14ZM6.8 17q1 4 4 2l-.28-3.5ZM13.4 10Q14 2 18 2q4 0 1 10zM13.5 13l5 .9-1 3-4-.8z',
 reset:'M3 9a9 9 0 1 1 1.1 9M3 4v6h6',eye:'M1.4 12Q12-4 22.6 12 12 28 1.4 12ZM15.4 12a3.4 3.4 0 1 0-6.8 0 3.4 3.4 0 1 0 6.8 0',
 next:'M3 12h17m-7-7 7 7-7 7',wave:'M3 16q4 3 9 0t9 0M3 20q4 3 9 0t9 0M7 13h10L12 3Z'
}
function icon(node,name){
 if(node.dataset.show===name)return
 node.dataset.show=name
 node.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
}
all('[data-icon]').forEach(i=>icon(i,i.dataset.icon))
function urban(){
 const canvas=el('#view'),ctx=forgeCity(THREE,canvas,4)
 const driver=riverWalk(ctx),wake=citySound()
 const {camera}=ctx,{story}=driver
 const body=document.body,ui=el('#ui'),about=el('#about'),folio=el('#folio'),pad=el('#pad')
 const free=el('#free'),go=el('#go'),run=el('#run'),lever=el('#lever'),rope=el('#rope'),hide=el('#hide'),hero=el('#hero')
 const signs=all('#stops button'),emit=(node,s)=>{if(node.textContent!==s)node.textContent=s}
 let stilled=false,real=0,t=0,last=0,lowFPS=0,frames=0,since=0,quality=1,drag=null,action,cut=false,zen=false,capturing=false
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches,phone=matchMedia('(pointer:coarse)').matches
 const names=['汴京 · 河上','汴京 · 河街','虹桥 · 桥上','漕船 · 船头','虹桥 · 船侧']
 const prompt=['桥上的人在看什么？','沿河走，前面就是虹桥。','看，他在向船上招手。','抬头看桥。桅杆能过去吗？','桅杆要放到多低，船才能过桥？']
 let tipTimer
 function tip(msg){
   clearTimeout(tipTimer)
   const b=el('#tip');emit(b,msg);b.style.opacity=1
   tipTimer=setTimeout(()=>b.style.opacity=0,2900)
 }
 function updateUI(){
   const {q,auto,target,free:roaming,walk}=driver.info()
   const i=Math.min(4,Math.floor(q+.16)),event=!roaming&&q>=2.94&&story.launch&&!story.passed
   const playing=auto||target!==null
   const cover=Math.max(0,1-q*1.9)
   hero.style.opacity=cover;el('#wash').style.setProperty('--cover',cover)
   hero.hidden=q>.535||roaming
   el('#fill').style.width=q*25+'%'
   if(ui.dataset.slot!==String(i)){
     signs.forEach((b,k)=>b.setAttribute('aria-current',String(k===i)))
     ui.dataset.slot=i
   }
   let title=i?names[i]:'',words=prompt[i],next=playing?'停下来':q<.07?'随船入画':'继续前行',symbol=playing?'pause':'play'
   action=()=>driver.tour()
   if(roaming){
     title=Math.abs(walk.z)<2.1?'虹桥 · 桥上':walk.x<0?'汴河 · 西岸':'汴河 · 东岸'
     words=phone?'拨摇杆走动，拖动环顾。':'W A S D 行走，拖动环顾。'
     next='回到沿途';symbol='next';action=()=>driver.enter(false)
   }else if(event){
     if(story.blocked)words='桅杆还高，船停在桥前了。'
     if(story.height<=4.01)words='桅杆够低了，听桥下的回声。'
     if(story.boatZ<4.81&&story.height<=4.01)words=q<3.5?'抬头，看看木梁怎样咬合。':'船身从桥下穿过去了。'
     if(story.boatZ<-.5&&story.height<=4.01)words='回头看，船尾还在桥下吗？'
     if(!playing){
       next=q<3.55?'看船侧':'到船头';symbol='wave'
       action=()=>driver.reposition(q<3.55?4:3,reduced)
     }
   }else if(story.passed&&q>2.56){
     title='汴河 · 已过虹桥';words='回到原画，找一找船工手里的长篙。'
     next='对照原卷';symbol='scroll';action=()=>compare(true)
   }else if(i===2&&q>=1.9&&q<2.24&&!playing){next='到船头';symbol='wave';action=()=>driver.reposition(3,reduced)}
   if(story.launch&&i===2&&story.passed)words='船过桥了。转身看一眼。'
   if(stilled)title='时间已暂停　·　T 键继续';emit(el('#chapter'),title);emit(el('#prompt'),words)
   emit(el('#go b'),next);icon(el('#go i'),symbol)
   emit(el('#free span'),roaming?'俯瞰全城':'自己走')
   free.hidden=event||story.passed&&q>2.56&&!roaming
   icon(el('#run i'),stilled?'play':'pause')
   run.title=stilled?'让时间继续':'暂停时间，仍可移动视角';run.setAttribute('aria-label',run.title)
   el('#hint').hidden=event||roaming||q>.08
   el('#hint').textContent=phone?'上滑走近　·　拖动环顾':'拖动环顾　·　滚轮走近'
   lever.hidden=!event;pad.hidden=!roaming
   hide.hidden=event||roaming
   ui.classList.toggle('roaming',roaming)
   ui.classList.toggle('event',event)
   el('#scene').classList.toggle('ropes',event)
   if(event){
      rope.value=String(Math.round(driver.wanted*90))
      emit(el('#angle'),Math.round(story.mast*90)+'°')
      emit(el('#above'),story.height.toFixed(1)+' 米')
      const under=story.boatZ<3.96&&story.boatZ>-6.8
      emit(el('#lower'),driver.wanted>.02?'放倒':under?'已放倒':'升起')
      el('#lower').disabled=under&&driver.wanted<.02
   }
 }
 function show(on){
    zen=!on;ui.classList.toggle('hide',zen);el('#wash').classList.toggle('hide',zen)
    el('#reveal').hidden=on
 }
 function cycle(){
    const night=ctx.toggle();icon(el('#cycle i'),night?'sun':'moon')
    el('#cycle span').textContent=night?'天明':'入夜'
 }
 function compare(on){
   cut=on
   folio.hidden=!on
   ui.hidden=on;el('#wash').hidden=on
   if(on){
     driver.park()
     const a=el('.artleaf'),h=Math.max(innerHeight*.95,Math.min(innerHeight*1.3,innerWidth)),w=h*12000/562
     a.style.backgroundSize=w+'px '+h+'px'
     a.style.backgroundPosition=(innerWidth*.33-w*.51)+'px '+(0)+'px'
     el('#cut').focus({preventScroll:true});paint(0,true)
   }else{canvas.focus({preventScroll:true});paint(0,true)}
 }
 const setCut=()=>folio.style.setProperty('--portion',el('#cut').value+'%')
 el('#cut').oninput=setCut;el('#return').onclick=()=>compare(false)
 el('#cycle').onclick=cycle
 el('#peek').onclick=()=>compare(true)
 el('#help').onclick=()=>about.showModal()
 el('#close').onclick=()=>about.close()
 el('#max').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{tip('此浏览器未开放全屏')}}
 el('#audio').onclick=()=>{
    const on=wake.toggle()
    icon(el('#audio i'),on?'sound':'mute')
    el('#audio').setAttribute('aria-pressed',String(on))
    el('#audio').title=on?'关闭声音':'开启声音'
    el('#audio').setAttribute('aria-label',el('#audio').title)
 }
 el('#hide').onclick=()=>show(false);el('#reveal').onclick=()=>show(true)
 function pauseTime(){stilled=!stilled;tip(stilled?'时间停了。拖动看看这一刻。':'时间继续。')}
 run.onclick=pauseTime
 go.onclick=()=>action()
 free.onclick=()=>driver.info().free?driver.reposition(0,reduced):driver.enter(true,reduced)
 el('#reset').onclick=()=>{stilled=false;driver.reset();show(true)}
 el('#lower').onclick=()=>driver.slack(driver.wanted>.02?0:1)
 rope.oninput=()=>driver.slack(+rope.value/90)
 signs.forEach((b,j)=>b.onclick=()=>{if(j===0&&story.passed)driver.reset();else driver.reposition(j,reduced)})
 function release(){
   driver.keys.clear();driver.pad.fill(0);pad.firstChild.style.transform='';drag=null
 }
 canvas.addEventListener('wheel',e=>{
   e.preventDefault()
   if(driver.info().free){driver.spin(-e.deltaX,-e.deltaY*.29);return}
   driver.step(Math.max(-.32,Math.min(.32,-e.deltaY*(e.deltaMode?.045:.0017))))
 },{passive:false})
 
 canvas.onpointerdown=e=>{
   if(drag||e.button!==0)return
   drag={x:e.clientX,y:e.clientY,id:e.pointerId,dragging:false,which:0}
   canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.dragging&&Math.hypot(dx,dy)<5)return
    if(!drag.dragging){
      drag.dragging=true
      drag.which=e.pointerType!=='mouse'&&!driver.info().free&&Math.abs(dy)>Math.abs(dx)*1.35?1:2
    }
    if(drag.which===1)driver.step(-dy*2.1/innerHeight)
    else driver.spin(dx,dy)
    drag.x=e.clientX;drag.y=e.clientY
 }
 function pick(e){
    if(zen)return show(true)
    const {q,auto,free,target}=driver.info()
    if(auto||target!==null)return driver.park()
    const p=new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
    const ray=new THREE.Raycaster();ray.setFromCamera(p,camera)
    const hero=ctx.people.hero.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,1,0))
    if(ray.ray.distanceToPoint(hero)<.67&&hero.distanceTo(camera.position)<9){
       tip('“落桅！前面就是桥！”')
       return driver.reposition(3,reduced)
    }
    if(ray.intersectObject(ctx.river.boat,true).length){
       if(q>3.52){driver.slack(0);return}
       return driver.reposition(q<1.5?2:4,reduced)
    }
    const water=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3())
    if(water&&Math.abs(water.x)<8.4&&Math.abs(water.z)>2.45&&Math.abs(water.z)<60){
      ctx.uniforms.tap.value.set(water.x,water.z,t);return
    }
    if(free){
      const hit=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-1.15),new THREE.Vector3())
      if(hit&&Math.abs(hit.x)<8.5&&Math.abs(hit.z)>2.6)tip('走上虹桥，或者点漕船登舟。')
      else tip('拖动环顾，按 W A S D 或拨摇杆往前走。')
    }else if(q<3.94)driver.reposition(Math.min(4,Math.floor(q+.075)+1),reduced)
    else compare(true)
 }
 canvas.onpointerup=e=>{if(drag?.id===e.pointerId){if(!drag.dragging)pick(e);drag=null}}
 canvas.onpointercancel=()=>drag=null
 function stick(e){
   const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width*.5,y=e.clientY-b.top-b.height*.5
   const k=1/Math.max(b.width*.3,Math.hypot(x,y))
   driver.pad[0]=x*k;driver.pad[1]=y*k
   pad.firstChild.style.transform='translate('+x*k*b.width*.3+'px,'+y*k*b.height*.3+'px)'
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick(e)}
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stick(e)}
 pad.onlostpointercapture=()=>{driver.pad.fill(0);pad.firstChild.style.transform=''}
 window.addEventListener('keydown',e=>{
   if(e.metaKey||e.altKey||e.ctrlKey||about.open)return
   const k=e.key.toLowerCase(),f=driver.info()
   if(k==='escape'){
     if(cut)compare(false)
     else if(zen)show(true)
     else if(f.free)driver.enter(false)
     else if(f.auto||f.target!==null)driver.park()
     else if(f.q>.03)driver.reposition(Math.ceil(f.q-.015)-1,reduced)
     else location.href='../index.html#scroll'
     return
   }
   if(cut)return
   if(e.target.matches('input')&&k.startsWith('arrow'))return
   if(k==='h')show(zen)
   if(k==='n')cycle()
   if(k==='r'){stilled=false;driver.reset()}
   if(k==='t'&&!e.repeat)pauseTime()
   if(k===' '&&!e.repeat&&!e.target.matches("button,a")){e.preventDefault();if(f.q>3.81&&!f.auto&&!story.passed)driver.slack(0);else action()}
   if('wasd'.split('').includes(k)&&!f.free)driver.enter(true,reduced)
   if(k.startsWith('arrow')&&!f.free){
     e.preventDefault();if(e.repeat)return
     if(['arrowup','arrowdown'].includes(k))driver.reposition(k==='arrowup'?Math.floor(f.q+.044)+1:Math.ceil(f.q-.044)-1,reduced)
     else driver.spin(k==='arrowleft'?100:-100,0)
     return
   }
   driver.keys.add(k)
 })
 window.addEventListener('keyup',e=>driver.keys.delete(e.key.toLowerCase()))
 window.addEventListener('blur',release)
 window.addEventListener('resize',()=>{ctx.resize();if(cut)compare(true)})
 window.addEventListener('pagehide',()=>wake.stop())
 document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)release()})
 function paint(dt,force=false){
   real+=dt;if(!stilled)t+=dt;if(!cut)driver.update(t,dt,stilled)
   if(cut){
     // Compare a fixed re-enactment against the source without changing the
     // visitor's boat or angle. Both banks remain live geometry.
     camera.position.set(12,10,10)
     camera.lookAt(.22,2.54,2.05);camera.fov=camera.aspect<.91?73:49
     camera.updateProjectionMatrix()
     ctx.draw(t,dt,{...story,boatZ:3.78,mast:.17,alarm:.9,speed:0,launch:true},force)
   }else{
     ctx.draw(t,dt,story,force);wake.update(real,dt,camera,story);updateUI()
   }
 }
 function tick(now){
   requestAnimationFrame(tick)
   if(document.hidden||about.open||capturing){last=0;return}
   if(last&&now-last<14)return
   const dt=last?Math.min(.105,(now-last)/1000):.016;last=now
   paint(dt)
   if(!since)since=now
   if(++frames>=40){
      const fps=frames*1000/(now-since)
      if(fps<26&&quality>.67&&++lowFPS>=2){quality-=.18;ctx.detail(quality);lowFPS=0}
      if(fps>51&&quality<.99){quality=Math.min(1,quality+.18);ctx.detail(quality)}
      frames=since=0
   }
 }
 function route(){
   const path=location.hash.slice(1)
   if(path==='walk')driver.enter(true,true)
   else if(path==='tour')driver.tour()
   else if(path==='night')cycle()
   else if(['street','bridge','boat','mast'].includes(path))driver.reposition(['','street','bridge','boat','mast'].indexOf(path),true)
 }
 route()
 if(new URLSearchParams(location.search).get('sound')==='1'){
    // Some browsers allow sound to continue after a same-site navigation.
    // In stricter browsers the next tap below also unlocks it.
    el('#audio').click()
 }
 window.addEventListener('hashchange',()=>{driver.reset();route()})
 // Deterministic playback uses this same scene, event clock and controller.
 window.bian={ctx,driver,compare,freeze(on=true){capturing=on},render:dt=>paint(dt,true)}
 paint(0,true)
 el('#load').classList.add('done')
 setTimeout(()=>el('#load').hidden=true,650)
 requestAnimationFrame(tick)
}
try{urban()}catch(error){
 console.error(error);el('#load p').textContent='此处需要 WebGL 2，请开启浏览器硬件加速。'
}

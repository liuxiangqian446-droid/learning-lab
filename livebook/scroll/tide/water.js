'use strict'
window.JiangWater=function(canvas,atlas){
 const {exp,sin,cos,abs,min,max,PI,round,ceil,hypot}=Math
 const {random,gradient,line,dot}=JiangBrush
 const limit=(x,a=0,b=1)=>min(b,max(a,x))
 const mix=(a,b,t)=>a+(b-a)*t
 const bell=x=>exp(-x*x)
 const sheet=()=>document.createElement('canvas')
 const silk=JiangSilk(canvas),fallback=silk?null:canvas.getContext('2d')
 const scenery=sheet(),live=sheet(),b=scenery.getContext('2d',{alpha:false}),c=live.getContext('2d')
 const boats=[
   [5420,695,111,'raft',1,'jianjia'],[5140,777,188,'skiff',-1,'boya'],
   [3490,739,158,'skiff',1,'jiangnan'],[3070,657,87,'raft',-1,'sea'],
   [2255,693,98,'skiff',-1,'south'],[1720,765,195,'skiff',1,'tao'],[1395,653,76,'raft',-1,'letter'],
   [136,644,53,'tall',-1,'canal'],[-86,662,45,'tall',-1,'tower'],[-164,676,68,'tall',-1,'tower'],
   [-349,738,197,'tall',-1,'tower'],[91,806,188,'cabin',1,'pipa'],[466,692,105,'raft',-1,'bower'],
   [-848,718,146,'skiff',1,'moon'],
   [-1880,713,176,'cabin',-1,'red'],[-1582,656,108,'tall',1,'qingming'],
   [-1475,789,220,'tall',1,'qingming'],[-2258,689,131,'raft',-1,'chibi'],
   [-3140,651,76,'raft',1,'post'],[-3590,720,158,'skiff',1,'fuchun'],[-3902,810,124,'raft',1,'fuchun'],
   [-5044,698,95,'skiff',-1,'nut'],[-5320,799,164,'cabin',-1,'snow']
 ]
 const cache=new Map()
 let pixels=0,rev=0,key='',ratio,alive,points=[]
 function renderPart(g,l,v){
   const {x,y,w,h,s,ox,oy}=v
   const scale=s*(1+(l.z-1)*.29*limit((s-.3)/1.4))
   const X=w*.5+(l.x-x)*scale+(l.z-1)*ox
   const Y=h*.5+(l.y-y)*s+(l.z-1)*oy
   const W=l.w*scale,H=l.h*scale
   if(X+W/2<0||X-W/2>w||Y<0||Y-H>h)return
   let entry=cache.get(l)
   const res=min(l.z<.9?.95:2.7,l.z<.9?max(.48,.74*ratio):s*ratio<.61?.65:s*ratio<1.6?1.55:2.65)
   if(!entry||res>entry.res){
     if(entry)pixels-=entry.cv.width*entry.cv.height
     const cv=sheet();cv.width=ceil(l.w*res);cv.height=ceil(l.h*res)
     const a=cv.getContext('2d');a.scale(res,res);a.translate(l.w*.5,l.h)
     l.paint(a,random(l.seed))
     entry={cv,res};cache.set(l,entry);pixels+=cv.width*cv.height
   }
   entry.seen=rev
   g.drawImage(entry.cv,X-W*.5,Y-H,W,H)
 }
 function landscape(v){
   const {w,h,x,y,s,sea,sun,cold}=v
   const sunY=h/2+(264-y)*s,light=w/2+(sun-x)*s
   b.setTransform(ratio,0,0,ratio,0,0)
   b.fillStyle=gradient(b,sea-s*740,740*s,...(cold>.99?['#7fa4b0','#cedbd8','#f7faf5','#faf9e7']:['#79adb0','#e0dfc9','#ffedcd','#fff4d4']))
   b.fillRect(0,0,w,h)
   const blush=b.createRadialGradient(light,sunY,15*s,light,sunY,s*630)
   blush.addColorStop(0,'#ffac73d4');blush.addColorStop(.31,'#ffd49686');blush.addColorStop(1,'#ffe9b900')
   b.fillStyle=blush;b.fillRect(0,0,w,h)
   b.globalAlpha=cold;b.fillStyle=gradient(b,sea-s*740,740*s,'#184362','#6996a4','#aed0d6','#fafff7')
   b.fillRect(0,0,w,h);b.globalAlpha=1
   dot(b,light,sunY,58*s,58*s,gradient(b,sunY-58*s,116*s,'#da4226','#fa6233','#ffac57'))
   b.globalAlpha=cold;dot(b,light,sunY,58*s,58*s,'#fffcdf');b.globalAlpha=1
   // Glaze each range before painting the next; the washes accumulate.
   for(const [z,alpha] of [[.54,.68],[.72,.58],[.88,.32],[.89,.17],[1,0]]){
     for(const layer of atlas.parts)if(z===layer.z)renderPart(b,layer,v)
     if(!alpha)continue
     b.globalAlpha=alpha
     const haze=b.createLinearGradient(0,sea-506*s,0,sea)
     const fog=a=>'rgba('+[255-49*cold,241-19*cold,207+12*cold].map(round).join(',')+','+a+')'
     haze.addColorStop(0,fog(0));haze.addColorStop(.37,fog(.32));haze.addColorStop(.92,fog(1));haze.addColorStop(1,fog(.75))
     b.fillStyle=haze;b.fillRect(0,0,w,h);b.globalAlpha=1
   }
 }
 const sand=sheet()
 sand.width=2400;sand.height=200
 {
    const g=sand.getContext('2d'),r=random(3457)
    g.scale(2,2)
    g.fillStyle=gradient(g,44,46,'#bb7d4a','#f3c17c','#825134')
    g.beginPath();g.moveTo(0,88)
    for(let i=0;i<=1200;i+=3)g.lineTo(i,88-sin(i/1200*PI)**.47*(58+sin(i*.016)*7+cos(i*.04)*2+r(-.73,.71)))
    g.fill();g.globalCompositeOperation='source-atop'
    for(let j=0;j<3570;j++){
       const x=r(0,1200),y=r(16,98)
       line(g,x,y,x+r(1,19),y+r(-.5,.5),j%2?'#ffe3ac87':'#70482953',r(.1,1))
    }
 }
 function banks(v,t){
    function liveAt(x,y,w,draw,ratio=.6){
       if(abs(x-v.x)>v.w/v.s/2+w/2)return
       c.save();c.translate(x,y)
       c.save();c.scale(1,-ratio);c.globalAlpha=.49;draw();c.restore()
       draw();c.restore()
    }
    liveAt(5340,654,380,()=>window.chimeInk?.(c,t),.47)
    liveAt(-1770,614,593,()=>window.marketInk?.(c,t),.83)
    liveAt(3525,635,1200,()=>{
      c.drawImage(sand,-600,-88,1200,100)
      c.save();c.translate(360-((t*9+355)%720),-11)
      c.globalAlpha*=limit((313-abs(360-((t*9+355)%720)))/98)
      window.caravanInk?.(c,t)
      c.restore()
    },.31)
 }
 function sails(v,t){
   const {s,w,h,x,y}=v
   for(let i=0;i<boats.length;i++){
     const [a,d,L,kind,direction,id]=boats[i]
     const seed=i*4.12,period=kind==='tall'?.038:.046
     const phase=period*t+seed
     const X=a+direction*(L>120?132:67)*(sin(phase)-sin(seed))
     const Y=d+sin(t*1.83+a)*L/260
     if(abs(X-x)>w/s/2+L)continue
     const m=L/200,H=kind==='tall'?L:L*.30
     points.push({x:X,y:Y-H*.45,w:L,h:H+19,id,kind})
     c.save();c.translate(X,Y);c.scale(m*direction,m)
     const g=random(129+i)
     for(let j=0;j<48;j++){
       const pos=((g()*270+t*18)%270)
       const D=pos/270,z=(j%2?1:-1)*(2+D*22)
       const B=113-pos
       c.globalAlpha=limit(.63*(1-D))
       line(c,B,z,B-g(6,43),z+sin(j)*.71,j%4?'#ffefbf':'#0a2435',g(.35,1.5))
     }
     c.globalAlpha=1
     dot(c,0,0,113,2.9,'#081e2aab')
     c.rotate(.008*cos(1.17*t+seed))
     c.save();c.scale(1,-.75);c.globalAlpha=.49
     sailInk(c,kind,t+seed)
     c.restore()
     sailInk(c,kind,t+seed)
     c.restore()
   }
 }
 function flying(v,t){
   const {s,w,h,x,y,cold}=v
   const span=2400
   const group=round(x/span)
   for(let g=group-3;g<=group+3;g++){
     const X=g*span+((1410-g*363-t*64)%span+span)%span-span/2
     const Y=293+sin(g*6.9+.23*t)*58
     if(abs(X-x)>w/s/2+530)continue
     for(let i=0;i<8;i++){
       const u=X+i*43+sin(i*.84+t*.4)*6,v=Y+(i%3===1?18:-17)*i+8*sin(.83*t+i)
       const size=(i===0?.36:.24-.012*i)
       c.save();c.translate(u,v);c.scale(size,size)
       craneInk(c,t,i*1.67,.38+.37*sin(t*.92+i*2))
       c.restore()
     }
   }
   // A higher flock occasionally crosses the near edge of the painting.
   const u=((2700-128*t)%4200+4200)%4200-1580
   for(let i=0;i<3;i++){
     const X=u+i*162+x*.16,Y=191+sin(.52*t+i)*46+i*61
     if(abs(X-x)>w/s/2+187)continue
     c.save();c.translate(X,Y);c.scale(.91-.17*i,.91-.17*i)
     craneInk(c,t,i*2.7,.52+.38*sin(t*1.12+.74*i))
     c.restore()
   }
   const g=random(26)
   const p=limit((x-1100)/550)*limit((2740-x)/470)
   if(max(cold,p)>.01){
     c.save();c.globalAlpha=max(cold,p)*.89
     for(let i=0;i<287;i++){
       const x0=g(-1672,1672),y0=g(0,1260),f=g(.43,2)
       const u=round((x-x0)/3344)*3344+x0+71*sin(t*f*.28+i)
       const a=(y0+t*f*32)%1260-168
       dot(c,u,a,f*1.31,f*(cold>.4?1.12:2.6),cold>.4?'#f8fff8':'#f48b79',t*f)
     }
     c.restore()
   }
 }
 function render(cam,t,touch){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return []
   const {x,y,s,ox,oy}=cam
   ratio=min(devicePixelRatio||1,1.7,2048/w,1800/h)
   for(const cv of [canvas,scenery,live])if(cv.width!==round(w*ratio)||cv.height!==round(h*ratio)){
     cv.width=round(w*ratio);cv.height=round(h*ratio)
   }
   const cold=limit((-x-3995)/1020)
   const sea=(atlas.base-y)*s+h/2
   const v={...cam,w,h,sea,cold,sun:x-145-138*sin(x*.0021)}
   const newKey=[x,y,s,ox,oy,w,h,ratio].join('/')
   const dirty=newKey!==key;key=newKey
   rev++
   if(dirty)landscape(v)
   c.setTransform(ratio,0,0,ratio,0,0)
   c.clearRect(0,0,w,h)
   c.save();c.translate(w/2,h/2);c.scale(s,s);c.translate(-x,-y)
   points=[...atlas.sites]
   banks(v,t);sails(v,t);flying(v,t)
   c.restore()
   c.globalAlpha=limit((s*1000/h-.63)/.28);if(c.globalAlpha>.002)for(const layer of atlas.near)renderPart(c,layer,v);c.globalAlpha=1
   if(silk)silk.paint(v,dirty?scenery:null,live,t,touch)
   else{
     fallback.drawImage(scenery,0,0)
     fallback.save();fallback.translate(0,sea*ratio);fallback.scale(1,-1)
     fallback.globalAlpha=.73;fallback.drawImage(scenery,0,-sea*ratio)
     fallback.restore();fallback.drawImage(live,0,0)
   }
   if(pixels>37e6&&dirty){
     for(const [l,entry] of cache){
       if(entry.seen<rev-1){
         pixels-=entry.cv.width*entry.cv.height
         entry.cv.width=entry.cv.height=1;cache.delete(l)
       }
       if(pixels<29e6)break
     }
   }
   return points
 }
 return {render,silk:!!silk}
}
